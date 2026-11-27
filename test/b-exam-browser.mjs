import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-b-exam-browser-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],reports=[];
try{
 const username='exam_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');let c=await browser.newContext({reducedMotion:'reduce',viewport:{width:1280,height:980}});
 await c.route('https://fonts.googleapis.com/**',r=>r.abort());assert.equal((await c.request.post(base+'/api/register',{headers:{Origin:origin},data:{username,password}})).status(),201);
 let p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/play');await p.waitForSelector('.world-map');
 async function recycle(){
  const cookies=await c.cookies();await c.close();
  c=await browser.newContext({storageState:{cookies,origins:[]},reducedMotion:'reduce',viewport:{width:1280,height:980}});await c.route('https://fonts.googleapis.com/**',r=>r.abort());
  p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/play');await p.waitForSelector('#main');
 }
 const saved=()=>p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 const state=()=>p.evaluate(()=>QuestGame.getState());
 async function task(){return p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),format=a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy',r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'',format);return a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,format):a.phase==='proof'?t.proof:t})}
 async function load(qid,phase='transfer',format='practice-v2'){
  await saved();const cloud=await(await c.request.get(base+'/api/progress')).json(),q=await p.evaluate(id=>COURSE.questions.find(q=>q.id===id),qid);
  cloud.state.world=q.world;cloud.state.chapter=q.chapter;cloud.state.active={qid,seed:345923,lessonVersion:2,phase,pick:null,review:false,reviewFailed:false,helped:false,teachFrom:'original',step:0,mistake:false,...(format?{exerciseFormat:format}:{})};
  assert.equal((await c.request.put(base+'/api/progress',{headers:{Origin:origin},data:cloud})).status(),200);await p.reload();await p.waitForSelector('[data-pick]');
 }
 // Legacy state is not changed merely by loading the update.
 await load('B-2024S-3','proof',null);const legacy=await task();assert.equal(legacy.format,undefined);assert(/Что будет в sum/.test(legacy.prompt));
 await p.keyboard.press('2');await saved();const oldState=await state(),oldTask=await task();await p.reload();await p.waitForSelector('[data-pick]');assert.deepEqual(await task(),oldTask);assert.deepEqual((await state()).active,oldState.active);
 const ids=await p.evaluate(()=>COURSE.questions.filter(q=>q.world==='B').map(q=>q.id));
 // All100 new tasks must render code and shuffled answers, with no worked trace before help.
 for(const [i,id] of ids.entries()){
  await load(id);const current=await task();assert.equal(current.format,'exam',id);assert.equal(await p.locator('[data-pick]').count(),current.choices.length,id);
  assert.deepEqual(await p.locator('[data-pick]>span:last-child').allTextContents(),current.choices.map(c=>c.text));
  if(current.code)assert.equal(await p.locator('.question-code').textContent(),current.code,id+' code mismatch');
  assert.equal(await p.locator('[data-visual],.explanation-table').count(),0,'worked solution not shown before help');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,id+' desktop overflow');
  reports.push({id,options:current.choices.length,code:!!current.code});if(i%10===9){console.log('PASS rendered '+(i+1)+' /100 B exam tasks');await recycle()}
 }
 for(const id of ['B-2024S-3','B-2024S-8','B-2024A-7','B-2025A-13','B-2026S-8','B-2026S-14','B-2024S-18','B-2026S-20']){
  await recycle();
  await load(id,'proof');const current=await task();await p.keyboard.press('h');
  for(let step=0;step<current.steps.length;step++){
   assert.equal(await p.locator('.lab-frame>p').last().textContent(),current.steps[step].text,id+' help step');
   for(const width of [320,375,768,1440]){await p.setViewportSize({width,height:980});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,id+' mobile help '+width)}
   await p.keyboard.press('ArrowRight');
  }
  assert.equal((await state()).active.exerciseFormat,'practice-v2');assert.equal((await state()).active.phase,'transfer');assert.notEqual((await task()).signature,current.signature,'help followed by fresh task');
  assert.notEqual((await task()).choices.find(c=>c.correct).text,current.choices.find(c=>c.correct).text,'help followed by different correct answer');
  if(id==='B-2024S-3'||id==='B-2024A-7'){await p.setViewportSize({width:1280,height:980});await p.screenshot({path:dir+'/'+id+'.png',fullPage:true})}
 }
 // Starting through actual UI automatically opts into new format; credit is still earned.
 await saved();let cloud=await(await c.request.get(base+'/api/progress')).json();cloud.state.active=null;cloud.state.world='B';cloud.state.chapter='B-pseudo';
 assert.equal((await c.request.put(base+'/api/progress',{headers:{Origin:origin},data:cloud})).status(),200);await p.reload();await p.waitForSelector('.world-map');
 await p.locator('.mission-card [data-start]').click();assert.equal((await state()).active.exerciseFormat,'practice-v2');const id=(await state()).active.qid,beforeXP=(await state()).xp;
 for(const phase of ['original','method','transfer','proof']){assert.equal((await state()).active.phase,phase);const current=await task(),position=current.choices.findIndex(c=>c.correct)+1;await p.keyboard.press(String(position));await p.keyboard.press('Enter')}
 assert(await p.locator('.result').count());assert.equal((await state()).records[id].stage,1);assert.equal((await state()).xp,beforeXP+40);
 await p.keyboard.press('ArrowRight');await saved();const current=await task(),right=current.choices.findIndex(c=>c.correct)+1;
 await p.keyboard.press(String(right));await saved();cloud=await(await c.request.get(base+'/api/progress')).json();assert.equal(cloud.state.active.exerciseFormat,'practice-v2');
 const second=await browser.newContext({viewport:{width:375,height:850},reducedMotion:'reduce'});await second.route('https://fonts.googleapis.com/**',r=>r.abort());assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:origin},data:{username,password}})).status(),200);
 const other=await second.newPage();other.on('pageerror',e=>errors.push(e.message));await other.goto(base+'/play');await other.waitForSelector('[data-pick]');assert.deepEqual(await other.evaluate(()=>QuestGame.getState().active),cloud.state.active);
 assert.deepEqual(await other.locator('[data-pick]>span:last-child').allTextContents(),current.choices.map(c=>c.text));assert.equal(await other.locator('[aria-pressed="true"][data-pick]').getAttribute('data-pick'),cloud.state.active.pick);
 assert.deepEqual(errors,[]);const report={passed:true,live:!!process.env.QUEST_LIVE_URL,rendered:reports.length,checks:['legacy attempt and selected answer survive reload','all100 new B tasks render','no pre-answer solution leak','full proof explanations with mobile trace','help yields independent new problem','real UI start creates exam flag','keyboard-only full cycle earns40XP','new exam attempt, selection and ordering sync to second device'],reports,errors};
 writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
