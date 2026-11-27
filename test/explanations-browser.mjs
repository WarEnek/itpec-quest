import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-explanations-browser-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,'');
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],reports=[];
try{
 const context=await browser.newContext({viewport:{width:1280,height:960},reducedMotion:'reduce'});await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const username='explain_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');
 assert.equal((await context.request.post(base+'/api/register',{headers:{Origin:base},data:{username,password}})).status(),201);
 await page.goto(base+'/play');await page.waitForSelector('.world-map');
 const settled=()=>page.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 const click=selector=>page.locator(selector).first().evaluate(e=>e.click());
 async function load(qid){
  await settled();const cloud=await (await context.request.get(base+'/api/progress')).json();
  const q=await page.evaluate(id=>COURSE.questions.find(q=>q.id===id),qid);
  Object.assign(cloud.state,{world:q.world,chapter:q.chapter,active:{qid,seed:345923,lessonVersion:2,phase:'original',pick:null,review:false,reviewFailed:false,helped:false,teachFrom:'original',step:0,mistake:false}});
  assert.equal((await context.request.put(base+'/api/progress',{headers:{Origin:base},data:{state:cloud.state,revision:cloud.revision}})).status(),200);
  await page.reload();await page.waitForSelector('.question-card');
 }
 async function current(){return page.evaluate(()=>{
  const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy');
  return a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='proof'?t.proof:t;
 })}
 async function answer(){const c=await current();await click(`[data-pick="${c.choices.find(c=>c.correct).id}"]`);await click('[data-action="submit"]')}
 const ids=process.env.QUEST_EXPLANATION_IDS?.split(',')||['A-2024S-1','A-2026S-17','A-2024S-35','A-2025S-6','B-2024S-1','B-2024A-15','B-2025A-16','B-2024S-18'];
 for(const id of ids){
  await load(id);const original=await current();assert(original.guide.idea.length>35,id+' original guide');
  assert.equal(await page.locator('.explanation-table').count(),0,'worked steps not exposed before help');
  await click('[data-action="help"]');assert.equal(await page.locator('.lab-frame h3').textContent(),'Идея метода');
  let tables=0;
  for(let i=0;i<original.steps.length;i++){
   const step=original.steps[i];assert.equal(await page.locator('.lab-frame>p').last().textContent(),step.text,id+' step '+i);
   assert.equal(await page.locator('.lab-frame .explanation-table').count(),step.table?1:0);
   if(step.table){tables++;assert.deepEqual(await page.locator('.lab-frame th').allTextContents(),step.table.columns.map(String));assert.deepEqual(await page.locator('.lab-frame tbody tr').evaluateAll(rows=>rows.map(row=>[...row.children].map(c=>c.textContent))),step.table.rows.map(row=>row.map(String)))}
   if(i===Math.min(4,original.steps.length-1))await page.screenshot({path:dir+'/'+id+'-step.png'});
   await click('[data-action="lab-next"]');
  }
  await answer();assert.equal((await current()).kind,'exercise');const exercise=await current();
  await click('[data-action="help"]');
  for(let i=0;i<exercise.steps.length;i++){
   assert.equal(await page.locator('.lab-frame>p').last().textContent(),exercise.steps[i].text,id+' generated step '+i);
   await click('[data-action="lab-next"]');
  }
  assert.notEqual((await current()).signature,exercise.signature,id+' worked exercise cannot be the next test');
  while(await page.evaluate(()=>!!QuestGame.getState().active))await answer();
  assert.equal(await page.locator('.result-explanation h3').count(),original.steps.length);
  assert.equal(await page.locator('.result-explanation .explanation-table').count(),tables);
  assert.equal(await page.evaluate(id=>QuestGame.getState().records[id].stage,id),1,'first pass earns credit');
  reports.push({id,originalSteps:original.steps.length,generatedSteps:exercise.steps.length,tables});
 }
 // Long trace cells must scroll locally, never force the game wider than a phone.
 const trace=await page.evaluate(()=>COURSE.questions.find(q=>q.world==='B'&&q.solution.some(s=>s.table))?.id);assert(trace,'B course should offer worked traces');
 await load(trace);await click('[data-action="help"]');
 while(!await page.locator('.lab-frame .explanation-table').count())await click('[data-action="lab-next"]');
 for(const width of [320,375,768,1440]){
  await page.setViewportSize({width,height:950});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'trace overflow '+width);
  assert.equal(await page.locator('.lab-frame').evaluate(el=>getComputedStyle(el).opacity),'1');
 }
 await page.setViewportSize({width:375,height:950});await page.screenshot({path:dir+'/trace-mobile.png',fullPage:true});await settled();
 const saved=await (await context.request.get(base+'/api/progress')).json();const second=await browser.newContext();
 assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:base},data:{username,password}})).status(),200);
 assert.deepEqual(await (await second.request.get(base+'/api/progress')).json(),saved);await second.close();
 assert.deepEqual(errors,[]);const report={passed:true,live:!!process.env.QUEST_LIVE_URL,reports,checks:['no worked solution before help','all original steps and tables render','generated lab uses its own derivation','fresh task after help','full-course results include patterns and traps','first-pass credit unchanged','mobile trace overflow','same save from second device'],errors};
 writeFileSync(dir+'/explanations-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
