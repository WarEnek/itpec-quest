import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:mkdtempSync('/tmp/quest-shuffle-'),secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
 const username='shuffle_'+Date.now().toString(36),password=randomBytes(24).toString('base64url'),c=await browser.newContext({reducedMotion:'reduce'}),p=await c.newPage();
 p.on('pageerror',e=>errors.push(e.message));await c.route('https://fonts.googleapis.com/**',r=>r.abort());
 assert.equal((await c.request.post(base+'/api/register',{headers:{Origin:origin},data:{username,password}})).status(),201);
 await p.goto(base+'/play');await p.waitForSelector('.world-map');
 const saved=()=>p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 const order=page=>page.locator('[data-pick]').evaluateAll(bs=>bs.map(b=>({id:b.dataset.pick,text:b.textContent})));
 async function attempt(id,phase){
  await saved();const cloud=await(await c.request.get(base+'/api/progress')).json(),q=await p.evaluate(id=>COURSE.questions.find(q=>q.id===id),id);
  Object.assign(cloud.state,{world:q.world,chapter:q.chapter,active:{qid:id,seed:345923,lessonVersion:2,phase,pick:null,review:false,reviewFailed:false,helped:false,teachFrom:'original',step:0,mistake:false}});
  if(q.world==='B')cloud.state.active.exerciseFormat='exam-v1';
  assert.equal((await c.request.put(base+'/api/progress',{headers:{Origin:origin},data:cloud})).status(),200);
  await p.reload();await p.waitForSelector('[data-pick]');
 }
 const second=await browser.newContext({viewport:{width:375,height:850},reducedMotion:'reduce'}),other=await second.newPage();
 other.on('pageerror',e=>errors.push(e.message));await second.route('https://fonts.googleapis.com/**',r=>r.abort());
 assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:origin},data:{username,password}})).status(),200);
 for(const id of ['A-2024S-1','B-2024A-7'])for(const phase of ['original','method','transfer','proof']){
  await attempt(id,phase);const initial=await order(p),position=initial.length>3?3:2,selected=initial[position-1];
  await p.keyboard.press(String(position));assert.equal(await p.evaluate(()=>QuestGame.getState().active.pick),selected.id);assert.deepEqual(await order(p),initial);
  await saved();const cloud=await(await c.request.get(base+'/api/progress')).json();
  await p.reload();await p.waitForSelector('[data-pick]');assert.deepEqual(await order(p),initial);assert.equal(await p.locator(`[data-pick="${selected.id}"]`).getAttribute('aria-pressed'),'true');
  await other.goto(base+'/play');await other.waitForSelector('[data-pick]');assert.deepEqual(await order(other),initial);assert.deepEqual(await other.evaluate(()=>QuestGame.getState().active),cloud.state.active);
  assert.equal(await other.locator(`[data-pick="${selected.id}"]`).getAttribute('aria-pressed'),'true');
  const right=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'),check=a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='proof'?t.proof:t;return check.choices.findIndex(o=>o.correct)+1});
  await p.keyboard.press(String(right));await p.keyboard.press('Enter');assert.notEqual(await p.evaluate(()=>QuestGame.getState().active?.phase),phase,'display position maps to the correct ID');
 }
 await attempt('B-2024A-7','method');
 await p.locator('.mission-aside [data-book]').click();await p.waitForSelector('.book-quiz');
 const quizzes=await p.locator('[data-bookpick]').evaluateAll(bs=>bs.map(b=>({id:b.dataset.bookpick,text:b.textContent})));
 assert(quizzes.some((o,i)=>Number(o.id.split(':')[2])!==Number(o.text.match(/^\d+/)[0])-1),'chapter options really reordered');
 const rightBook=await p.evaluate(()=>{const section=document.querySelector('[data-bookquiz]'),[cid,i]=section.dataset.bookquiz.split(':');return cid+':'+i+':'+COURSE.chapters.find(c=>c.id===cid).quizzes[Number(i)].answer});
 await p.locator(`[data-bookpick="${rightBook}"]`).click();assert(await p.locator('.book-feedback').first().textContent().then(t=>t.startsWith('Верно.')));
 await p.keyboard.press('Escape');await p.locator('.mission-aside [data-book]').click();assert.deepEqual(await p.locator('[data-bookpick]').evaluateAll(bs=>bs.map(b=>({id:b.dataset.bookpick,text:b.textContent}))),quizzes);
 await saved();assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:true,live:!!process.env.QUEST_LIVE_URL,checks:['A+B all four phases','numeric keys match shuffled display','stable rerender and reload','selected ID preserved','same order and selected answer on second device','correct submission after shuffle','chapter checks reordered with correct original index','stable chapter reopening'],errors}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
