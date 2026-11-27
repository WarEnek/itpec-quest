import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-react-bits-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
 const c=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});await c.route('https://fonts.googleapis.com/**',r=>r.abort());
 const username='bits_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');
 assert.equal((await c.request.post(base+'/api/register',{headers:{Origin:origin},data:{username,password}})).status(),201);
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  window.hidden=[];let motion;
  Object.defineProperty(window,'QuestMotion',{configurable:true,get:()=>motion,set(value){
   motion=value;const render=value.render;
   value.render=s=>{render(s);for(const el of document.querySelectorAll('.map-heading,.map-panel,.mission-card,.question-body,.lab-frame,.lab-frame>*,.choice,.result-explanation'))if(Number(getComputedStyle(el).opacity)<.999)hidden.push(el.className)};
  }});
 });
 await p.goto(base+'/play');await p.waitForSelector('.rb-spotlight');
 const diagnostic=()=>p.evaluate(()=>QuestBits.diagnostics());
 const cloud=async()=>await(await c.request.get(base+'/api/progress')).json();
 const saved=()=>p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 assert.equal((await c.request.get(base+'/react-bits.LICENSE.txt')).status(),200);
 assert.equal((await diagnostic()).cards,16);assert.equal((await diagnostic()).spotlightFrames,0,'no idle RAF');
 await p.locator('[data-study-mode="free"]').click();await saved();
 const before=await cloud();
 await p.locator('.mission-card h2').hover();await p.waitForFunction(()=>Number(document.querySelector('.mission-card .rb-spotlight-light').style.opacity)>.1);
 assert((await p.locator('.mission-card .rb-spotlight-light').evaluate(el=>el.style.background)).includes('radial-gradient'));
 await p.screenshot({path:dir+'/spotlight-desktop.jpg',fullPage:true,type:'jpeg',quality:65});
 await p.mouse.move(0,0);await p.waitForFunction(()=>QuestBits.diagnostics().spotlightFrames===0);
 assert.deepEqual((await cloud()).state,before.state,'hover is presentation only');
 // Native keyboard focus gets the same spotlight without intercepting keys.
 await p.locator('#module-picker').focus();await p.keyboard.press('Tab');
 await p.locator('.module-row').first().focus();await p.waitForFunction(()=>Number(document.querySelector('.module-row .rb-spotlight-light').style.opacity)>.1);
 await p.keyboard.press('Enter');await p.waitForFunction(()=>QuestBits.diagnostics().bursts===1);
 await p.waitForFunction(()=>QuestBits.diagnostics().bursts===0);
 // Repeated DOM replacement must release old layers, frames and local listeners.
 const old=await p.locator('.module-row').first().elementHandle();
 for(let i=0;i<24;i++)await p.evaluate(i=>document.querySelectorAll('.module-row')[i%15].click(),i);
 await p.waitForFunction(()=>QuestBits.diagnostics().bursts===0&&QuestBits.diagnostics().spotlightFrames===0);
 assert.equal(await old.evaluate(el=>el.querySelectorAll('.rb-spotlight-light,.rb-spotlight-edge').length),0);
 assert.equal((await diagnostic()).cards,16);assert.equal(await p.locator('.rb-spotlight-light').count(),16);
 await saved();const mapped=await cloud();assert.deepEqual(mapped.state.records,before.state.records);assert.equal(mapped.state.xp,before.state.xp);
 // Actual A/B answer and keyboard flows, with no effects on reading surfaces.
 for(const world of ['A','B']){
  await p.locator(`[data-world="${world}"]`).click();await p.locator('.mission-card [data-start]').click();
  const qid=await p.evaluate(()=>QuestGame.getState().active.qid);assert.equal((await diagnostic()).cards,0);assert.equal(await p.locator('.rb-spotlight').count(),0);
  const chosen=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid);return ChallengeKit.original(q,ChallengeKit.rng(a.seed+37)).choices.findIndex(x=>x.correct)+1});
  await p.keyboard.press(String(chosen));await saved();const attempt=(await cloud()).state.active;await p.reload();await p.waitForSelector('.choice.selected');assert.deepEqual((await cloud()).state.active,attempt);
  await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>QuestGame.getState().active.phase),'method');
  await p.locator('[data-action="help"]').click();await p.waitForSelector('.lab-frame');await p.keyboard.press('Space');
  assert.equal(await p.evaluate(()=>QuestGame.getState().active.step),1);await p.keyboard.press('Escape');
  if(world==='B'){
   await p.locator('.mission-card [data-action="resume"]').click();
   while(await p.locator('[data-action="lab-next"]').count())await p.locator('[data-action="lab-next"]').click();
   while(await p.locator('.choice').count()){
    const n=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'','exam'),check=a.phase==='method'?ChallengeKit.evidence(q,r,'exam'):a.phase==='proof'?t.proof:t;return check.choices.findIndex(x=>x.correct)+1});
    await p.keyboard.press(String(n));await p.keyboard.press('Enter');
   }
   await p.waitForSelector('.result');assert.equal((await diagnostic()).bursts,1,'earned reward uses ClickSpark');await p.waitForFunction(()=>QuestBits.diagnostics().bursts===0);
   await p.locator('.result [data-action="next"]').click();if(await p.locator('.mission-card').count())await p.locator('.mission-card [data-start]').click();await p.locator('[data-action="help"]').click();await p.keyboard.press('Space');await p.keyboard.press('Escape');
  }else{
   // Explicit replacement is still protected when moving from A to B.
   await p.locator('[data-world="B"]').click();await p.locator('.mission-card [data-start]').click();await p.locator('#dialog [data-replace]').click();await p.keyboard.press('Escape');
  }
 }
 await saved();const stable=await cloud();
 for(const width of [320,375,768,1440]){await p.setViewportSize({width,height:950});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)}
 await p.locator('[data-action="settings"]:visible').first().click();await p.locator('#dialog [data-action="motion"]').click();await p.locator('#dialog [data-action="close"]').click();
 assert.equal(await p.locator('html').getAttribute('data-quest-motion'),'off');assert.equal((await diagnostic()).cards,0);
 await p.locator('.module-row').first().click();await p.waitForTimeout(100);assert.equal((await diagnostic()).bursts,0);await saved();
 const off=await cloud();assert.deepEqual(off.state.records,stable.state.records);assert.equal(off.state.xp,stable.state.xp);
 // Saved motion preference and active attempt still restore on another device.
 const second=await browser.newContext({viewport:{width:375,height:850},hasTouch:true,isMobile:true});await second.route('https://fonts.googleapis.com/**',r=>r.abort());
 assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:origin},data:{username,password}})).status(),200);
 const mobile=await second.newPage();mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(base+'/play');await mobile.waitForSelector('.lab-frame');assert.deepEqual(await mobile.evaluate(()=>QuestGame.getState().active),off.state.active);assert.equal(await mobile.locator('html').getAttribute('data-quest-motion'),'off');
 await p.locator('[data-action="settings"]:visible').first().click();await p.locator('#dialog [data-action="motion"]').click();await p.locator('#dialog [data-action="close"]').click();assert.equal((await diagnostic()).cards,22);
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>QuestBits.diagnostics().cards===0);await p.locator('.module-row').first().click();await p.waitForTimeout(100);assert.equal((await diagnostic()).bursts,0);
 await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForFunction(()=>QuestBits.diagnostics().cards===22);
 await p.setViewportSize({width:375,height:850});await p.screenshot({path:dir+'/map-mobile.jpg',fullPage:true,type:'jpeg',quality:65});
 // A real touch selection has one burst and no sticky mouse-following light.
 await saved();await mobile.reload();await mobile.waitForSelector('.lab-frame');await mobile.keyboard.press('Escape');
 await mobile.locator('.module-row').first().tap();await mobile.waitForFunction(()=>QuestBits.diagnostics().bursts===1);await mobile.waitForFunction(()=>QuestBits.diagnostics().bursts===0);assert.equal(await mobile.evaluate(()=>QuestBits.diagnostics().spotlightFrames),0);
 assert.deepEqual(await p.evaluate(()=>hidden),[]);assert.deepEqual(errors,[]);
 const report={passed:true,live:!!process.env.QUEST_LIVE_URL,checks:['upstream license served','pointer and keyboard spotlight','single mouse/keyboard/touch burst','no idle loops or detached-card leaks','no reading/page fades','A+B keyboard and answer identity','progress and second-device continuity','saved and live OS reduced motion','320-1440 layouts'],errors};
 writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
