import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-comfort-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
 const c=await browser.newContext({viewport:{width:1440,height:1000},hasTouch:true,reducedMotion:'no-preference'});await c.route('https://fonts.googleapis.com/**',r=>r.abort());
 const username='comfort_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');
 assert.equal((await c.request.post(base+'/api/register',{headers:{Origin:origin},data:{username,password}})).status(),201);
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  let motion;window.hiddenReading=[];window.barAnimations=[];
  Object.defineProperty(window,'QuestMotion',{configurable:true,get:()=>motion,set(v){motion=v;const render=v.render;v.render=s=>{render(s);for(const el of document.querySelectorAll('.map-heading,.mission-card,.question-body,.choice,.lab-frame,.lab-frame>*,.result-explanation'))if(Number(getComputedStyle(el).opacity)<.999)hiddenReading.push(el.className);for(const el of document.querySelectorAll('.mission-card .module-progress i'))barAnimations.push(...el.getAnimations().map(a=>a.effect.getKeyframes()))}}});
 });
 await p.goto(base+'/play');await p.waitForSelector('#module-picker');
 assert.equal(await p.locator('.rb-island-ripple').count(),0,'no initial map entrance');
 await p.locator('.map-node').nth(1).click();assert.equal(await p.locator('.rb-island-ripple').count(),1,'short selection locator');
 await p.waitForFunction(()=>QuestBits.diagnostics().feedback===0);assert.equal(await p.locator('.rb-island-ripple').count(),0);
 await p.selectOption('#module-picker','A-basis');await p.locator('#module-picker').blur();await p.waitForFunction(()=>QuestBits.diagnostics().feedback===0);
 await p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 let snapshot=await(await c.request.get(base+'/api/progress')).json();
 const first=await p.evaluate(()=>COURSE.questions.find(q=>q.chapter==='A-basis').id);snapshot.state.records[first]={stage:1,after:[],errors:0,attempts:1};
 assert.equal((await c.request.put(base+'/api/progress',{headers:{Origin:origin},data:snapshot})).status(),200);
 await p.waitForFunction(id=>QuestGame.getState().records[id]?.stage===1,first);
 const animations=await p.evaluate(()=>barAnimations);
 assert(animations.some(k=>k[0].width==='0%'&&Math.abs(parseFloat(k.at(-1).width)-100/15)<.01),'progress animates only real change');
 await p.waitForFunction(()=>QuestBits.diagnostics().feedback===0);assert(Math.abs(await p.locator('.mission-card .module-progress i').evaluate(el=>parseFloat(el.style.width))-100/15)<.001);
 await p.screenshot({path:dir+'/comfort-map.jpg',fullPage:true,type:'jpeg',quality:70});
 await p.locator('[data-world="B"]').click();await p.locator('.mission-card [data-start]').click();await p.waitForSelector('.choice');
 const correct=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid);return ChallengeKit.original(q,ChallengeKit.rng(a.seed+37)).choices.findIndex(x=>x.correct)+1});
 await p.keyboard.press(String(correct));await p.locator('.choice.selected').hover();await p.waitForTimeout(300);assert.equal(await p.locator('.choice.selected').evaluate(el=>gsap.getProperty(el,'y')),0,'answers never lift under pointer');
 await p.setViewportSize({width:390,height:720});await p.evaluate(()=>scrollTo(0,0));await p.waitForSelector('.quest-action-dock:not([hidden])');
 assert.equal(await p.locator('.quest-action-dock').count(),1);assert.equal(await p.locator('.quest-action-dock [data-quest-dock="submit"]').isEnabled(),true);
 const originals=await p.locator('[data-action="submit"]').count();assert.equal(originals,1,'no duplicate assessment handlers');
 await p.screenshot({path:dir+'/comfort-mobile.jpg',type:'jpeg',quality:80});
 await p.locator('.quest-action-dock [data-quest-dock="submit"]').tap();assert.equal(await p.evaluate(()=>QuestGame.getState().active.phase),'method');
 // Compact task-first lessons can now fit the normal footer on a tall phone.
 // Use a short viewport to test the proxy, rather than require needless scrolling.
 await p.setViewportSize({width:390,height:375});await p.evaluate(()=>scrollTo(0,0));await p.waitForSelector('.quest-action-dock:not([hidden])');assert.equal(await p.locator('.quest-action-dock [data-quest-dock="submit"]').isDisabled(),true);
 await p.locator('.quest-action-dock [data-quest-dock="help"]').tap();await p.waitForSelector('.lab-frame');
 await p.locator('[data-action="lab-next"]').scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('.quest-action-dock').hidden);
 await p.evaluate(()=>scrollTo(0,0));await p.waitForSelector('.quest-action-dock:not([hidden])');await p.locator('.quest-action-dock [data-quest-dock="lab-next"]').tap();assert.equal(await p.evaluate(()=>QuestGame.getState().active.step),1);
 // Standard Enter activates the proxy once and moves exactly one lesson step.
 await p.waitForSelector('.quest-action-dock:not([hidden])');await p.locator('.quest-action-dock [data-quest-dock="lab-next"]').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>QuestGame.getState().active.step),2);
 await p.keyboard.press('Escape');assert.equal(await p.locator('.quest-action-dock').count(),0,'dock released off mission');
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('.map-node').nth(1).click();assert.equal(await p.locator('.rb-island-ripple').count(),0);assert.equal(await p.evaluate(()=>QuestBits.diagnostics().feedback),0);
 for(const width of [320,375,720,1440]){await p.setViewportSize({width,height:850});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)}
 const second=await browser.newContext({viewport:{width:375,height:375},hasTouch:true,isMobile:true,reducedMotion:'reduce'});await second.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');const saved=await(await c.request.get(base+'/api/progress')).json();
 assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:origin},data:{username,password}})).status(),200);
 const mobile=await second.newPage();mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(base+'/play');await mobile.waitForSelector('.lab-frame');await mobile.waitForSelector('.quest-action-dock:not([hidden])');
 assert.deepEqual(await mobile.evaluate(()=>QuestGame.getState().active),saved.state.active);await mobile.locator('.quest-action-dock [data-quest-dock="lab-next"]').tap();assert.equal(await mobile.evaluate(()=>QuestGame.getState().active.step),3);
 assert.deepEqual(await p.evaluate(()=>hiddenReading),[]);assert.deepEqual(errors,[]);
 const report={passed:true,live:!!process.env.QUEST_LIVE_URL,checks:['finite island locator, no page entrance','real passed/mastered progress change','stationary answer hover','mobile dock only when original offscreen','same native handlers and disabled states','touch and keyboard single-step actions','dock works with reduced motion','no duplicate dock after rerenders','second-device active attempt continuity','320-1440 layouts'],errors};writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
