// Real answer -> reasoning -> transfer -> proof cycles. Fresh synthetic users only.
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-progression-');
const server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,'');
const username='progress_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],trace=[];
async function device(register=false){const c=await browser.newContext({reducedMotion:'no-preference',viewport:{width:1440,height:1000}});await c.route('https://fonts.googleapis.com/**',r=>r.abort());const r=await c.request.post(base+'/api/'+(register?'register':'login'),{headers:{Origin:base},data:{username,password}});assert.equal(r.status(),register?201:200);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/play');await p.waitForSelector('#main');return{c,p}}
async function click(p,selector){await p.locator(selector).first().evaluate(el=>el.click())}
async function saved(p){await p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте')}
async function state(p){return p.evaluate(()=>QuestGame.getState())}
async function choose(p,correct=true){
 const choice=await p.evaluate(correct=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),rng=ChallengeKit.rng(a.seed+37),task=ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy');const check=a.phase==='original'?ChallengeKit.original(q,rng):a.phase==='method'?ChallengeKit.evidence(q,rng,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='transfer'?task:task.proof;return check.choices.find(x=>x.correct===correct).id},correct);
 await click(p,'[data-pick="'+choice+'"]');await click(p,'[data-action="submit"]');
}
try{
 const a=await device(true),b=await device();
 await click(a.p,'.mission-card [data-start]');const first=(await state(a.p)).active.qid,chapter=(await state(a.p)).chapter;
 await choose(a.p,false);assert.equal((await state(a.p)).xp,0,'an error or lab visit does not earn completion');
 while(await a.p.locator('[data-action="lab-next"]').count())await click(a.p,'[data-action="lab-next"]');
 const count=await a.p.evaluate(ch=>COURSE.questions.filter(q=>q.chapter===ch).length,chapter);
 let enteredNext=false;
 for(let cycle=0;cycle<count*3;cycle++){
  const current=(await state(a.p)).active;assert(current);
  assert.equal(current.review,false,'new-question route must not insert reviews');
  for(const phase of ['original','method','transfer','proof']){assert.equal((await state(a.p)).active.phase,phase);await choose(a.p)}
  const s=await state(a.p);assert.equal(s.active,null);assert(await a.p.locator('.result').isVisible());
  const completed=Object.values(s.records).filter(r=>r.stage>0).length,mastered=Object.values(s.records).filter(r=>r.stage===2).length;
  assert.equal(s.xp,(completed-mastered)*40+mastered*160);
  trace.push({cycle:cycle+1,qid:current.qid,review:current.review,completed,mastered,xp:s.xp});
  if(cycle===0){
   assert.equal(s.records[first].stage,1);assert.equal(s.xp,40);await saved(a.p);
   await b.p.waitForFunction(id=>QuestGame.getState().records[id]?.stage===1,first);
   const cloud=await a.c.request.get(base+'/api/progress');assert.equal((await cloud.json()).state.records[first].stage,1);
   await a.p.reload();await a.p.waitForSelector('.world-map');assert.equal((await state(a.p)).records[first].stage,1);
   await click(a.p,'.mission-card [data-start]');
  }else await click(a.p,'.result [data-action="next"]');
  if((await state(a.p)).chapter!==chapter){enteredNext=true;break}
 }
 assert(enteredNext,'route must leave the first chapter');assert.equal(trace.length,count,'one first pass per question before the next chapter');await saved(a.p);
 const final=await state(a.p),cloud=await (await a.c.request.get(base+'/api/progress')).json();
 assert.equal(cloud.state.xp,final.xp);assert.deepEqual(cloud.state.records,final.records);
 assert.equal(await a.p.evaluate(ch=>COURSE.questions.filter(q=>q.chapter===ch).every(q=>QuestGame.getState().records[q.id]?.stage>=1),chapter),true);
 await b.p.waitForFunction(xp=>QuestGame.getState().xp===xp,final.xp);assert.equal((await state(b.p)).records[first].stage,final.records[first].stage);
 await a.p.reload();await a.p.waitForSelector('.question-card');assert.equal((await state(a.p)).active.qid,final.active.qid);assert.equal((await state(a.p)).xp,final.xp);
 await click(a.p,'[data-nav="map"]');await saved(a.p);
 assert((await a.p.locator('.quest-overview').textContent()).includes('15из 400 пройдено'));
 // A chapter selected by the learner must win over eligible older reviews.
 await click(a.p,'.island-row[data-island="A-security"]');await click(a.p,'.mission-card [data-start]');await click(a.p,'[data-replace]');
 assert.equal((await state(a.p)).chapter,'A-security');assert.equal((await state(a.p)).active.review,false);
 for(let i=0;i<4;i++)await choose(a.p);await saved(a.p);
 await click(a.p,'.result [data-nav="journal"]');await click(a.p,'[data-action="review-next"]');
 const reviewing=(await state(a.p)).active.qid;assert.equal((await state(a.p)).active.review,true);
 const beforeReview=(await state(a.p)).xp;
 for(let i=0;i<4;i++)await choose(a.p);await saved(a.p);
 const mastered=await state(a.p);assert.equal(mastered.records[reviewing].stage,2);assert.equal(mastered.xp,beforeReview+120);
 await b.p.waitForFunction(id=>QuestGame.getState().records[id]?.stage===2,reviewing);
 await click(a.p,'.result [data-nav="map"]');await saved(a.p);
 const totals=await a.p.locator('.quest-overview').textContent();assert(totals.includes('16из 400 пройдено'));assert(totals.includes('1закреплено'));
 for(const width of [320,375,768,1440]){await a.p.setViewportSize({width,height:950});assert.equal(await a.p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'progress labels overflow '+width)}
 await a.p.screenshot({path:dir+'/progress-map.png',fullPage:true});
 assert.deepEqual(errors,[]);
 const report={passed:true,url:base,firstChapter:chapter,questionsInFirstChapter:count,cyclesBeforeNextChapter:trace.length,nextChapter:final.chapter,progress:trace.at(-1),afterExplicitReview:{passed:16,mastered:1,xp:mastered.xp},trace,checks:['error earns no completion','four checks earn first-pass credit','automatic cloud save','second already-open device receives earned credit','reload retains progress','next chapter after exactly 15 new questions','chosen chapter wins over due reviews','explicit review earns mastery on both devices','separate visible passed/mastered counters','XP matches records','unfinished next-chapter question survives reload','320-1440px'],errors};writeFileSync(dir+'/progression-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
