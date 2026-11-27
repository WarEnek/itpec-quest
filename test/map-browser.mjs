import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-map-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin,browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
 const c=await browser.newContext({viewport:{width:1440,height:980},reducedMotion:'reduce'});await c.route('https://fonts.googleapis.com/**',r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 const username='map_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');assert.equal((await c.request.post(base+'/api/register',{headers:{Origin:origin},data:{username,password}})).status(),201);
 await p.goto(base+'/play');await p.waitForSelector('#module-picker');const saved=()=>p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте'),cloud=async()=>await(await c.request.get(base+'/api/progress')).json();
 assert.equal(await p.locator('.module-list .module-row').count(),15);assert.equal(await p.locator('.world-map [data-module-status="new"]').count(),15);
 await p.locator('[data-study-mode="free"]').click();await p.selectOption('#module-picker','A-network');await saved();let state=await cloud();assert.equal(state.state.settings.studyMode,'free');assert.equal(state.state.chapter,'A-network');
 await p.locator('.mission-card [data-start]').click();let a=await p.evaluate(()=>QuestGame.getState().active);assert.equal(await p.evaluate(id=>COURSE.questions.find(q=>q.id===id).chapter,a.qid),'A-network');
 await p.keyboard.press('2');await saved();const attempt=(await cloud()).state.active;
 await p.keyboard.press('Escape');await p.selectOption('#module-picker','A-db');await p.locator('.mission-card [data-start]').click();assert(await p.locator('#dialog[open]').count());assert.deepEqual((await cloud()).state.active,attempt,'module selection must not erase existing attempt');
 await p.locator('#dialog [data-replace]').click();assert.equal(await p.evaluate(()=>COURSE.questions.find(q=>q.id===QuestGame.getState().active.qid).chapter),'A-db');
 await p.keyboard.press('Escape');await p.locator('[data-world="B"]').click();await p.selectOption('#module-picker','B-recursion');await saved();
 // Synthetic account only: initialize all but the last question passed to test completion.
 let data=await cloud();data.state.active=null;data.state.chapter='B-pseudo';const qs=await p.evaluate(()=>COURSE.questions.filter(q=>q.chapter==='B-pseudo').map(q=>q.id));
 for(const id of qs.slice(0,-1))data.state.records[id]={stage:1,after:[],errors:0,attempts:1};
 const aq=await p.evaluate(()=>COURSE.questions.filter(q=>q.chapter==='A-basis').map(q=>q.id));for(const id of aq)data.state.records[id]={stage:1,after:[],errors:0,attempts:1};
 const law=await p.evaluate(()=>COURSE.questions.filter(q=>q.chapter==='A-law').map(q=>q.id));for(const id of law)data.state.records[id]={stage:2,after:[],errors:0,attempts:1};
 assert.equal((await c.request.put(base+'/api/progress',{headers:{Origin:origin},data})).status(),200);await p.reload();await p.waitForSelector('#module-picker');
 await p.locator('.mission-card [data-start]').click();assert.equal(await p.evaluate(()=>QuestGame.getState().active.qid),qs.at(-1));
 for(const phase of ['original','method','transfer','proof']){
  const n=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'),check=a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='proof'?t.proof:t;return check.choices.findIndex(c=>c.correct)+1});
  assert.equal(await p.evaluate(()=>QuestGame.getState().active.phase),phase);await p.keyboard.press(String(n));await p.keyboard.press('Enter');
 }
 assert((await p.locator('.quest-result-progress').textContent()).includes('Глава пройдена'));assert((await p.locator('.result-actions .primary').textContent()).includes('Модуль пройден'));assert.equal(await p.locator('.result-actions [data-action="next"]').count(),0,'no automatic move to another module');
 await p.locator('.result-actions .primary').click();await p.waitForSelector('#module-picker');assert.equal(await p.inputValue('#module-picker'),'B-pseudo');assert((await p.locator('.mission-card .module-status').textContent()).includes('Пройден'));assert((await p.locator('.mission-card .module-counts').textContent()).includes('5/5'));
 await p.locator('[data-world="A"]').click();assert.equal(await p.locator('.world-map [data-module-status="passed"]').count(),1);assert.equal(await p.locator('.world-map [data-module-status="mastered"]').count(),1);
 await p.selectOption('#module-picker','A-basis');assert((await p.locator('.mission-card .module-status').textContent()).includes('Пройден'));assert((await p.locator('.mission-card .module-counts').textContent()).includes('0/15'));await saved();
 await p.screenshot({path:dir+'/map-desktop.jpg',fullPage:true,type:'jpeg',quality:65});for(const width of [320,375,768,1440]){await p.setViewportSize({width,height:980});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'map overflow '+width)}
 await p.setViewportSize({width:375,height:980});await p.screenshot({path:dir+'/map-mobile.jpg',fullPage:true,type:'jpeg',quality:65});await saved();data=await cloud();
 const second=await browser.newContext({viewport:{width:375,height:850},reducedMotion:'reduce'});await second.route('https://fonts.googleapis.com/**',r=>r.abort());assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:origin},data:{username,password}})).status(),200);const other=await second.newPage();await other.goto(base+'/play');await other.waitForSelector('#module-picker');assert.equal(await other.inputValue('#module-picker'),'A-basis');assert.equal(await other.locator('[data-study-mode="free"]').getAttribute('aria-pressed'),'true');assert.deepEqual((await(await second.request.get(base+'/api/progress')).json()).state,data.state);
 await p.setViewportSize({width:1440,height:980});await p.locator('[data-study-mode="route"]').click();await saved();assert(await p.locator('.mission-card [data-start]').count(),'route proceeds after completed selected module');
 assert.deepEqual(errors,[]);const report={passed:true,live:!!process.env.QUEST_LIVE_URL,checks:['all modules directly selectable','passed vs mastered island labels and counts','free module completion never leaves module','route remains available','existing attempt protected before replacement','mode and selected module persist to second device','real four-stage cycle credits module','320-1440 layouts'],errors};writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
