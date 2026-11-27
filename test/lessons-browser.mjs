// Actual UI checks: each lab must explain its own task, not a prior phase.
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-lessons-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,'');
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],report=[];
try{
 const context=await browser.newContext({viewport:{width:1280,height:960}}),page=await context.newPage();
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());page.on('pageerror',e=>errors.push(e.message));
 const registered=await context.request.post(base+'/api/register',{headers:{Origin:base},data:{username:'lesson_'+Date.now().toString(36),password:randomBytes(24).toString('base64url')}});
 assert.equal(registered.status(),201);await page.goto(base+'/play');await page.waitForSelector('.world-map');
 async function click(selector){await page.locator(selector).first().evaluate(e=>e.click())}
 async function check(){return page.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy');return a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='proof'?t.proof:t})}
 async function answer(){const c=await check();await click('[data-pick="'+c.choices.find(c=>c.correct).id+'"]');await click('[data-action="submit"]')}
 async function loadQuestion(id){
  await page.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
  const cloud=await (await context.request.get(base+'/api/progress')).json();
  const q=await page.evaluate(id=>COURSE.questions.find(q=>q.id===id),id);
  cloud.state.active={qid:id,seed:932891,lessonVersion:2,exerciseFormat:'practice-v2',phase:'original',pick:null,review:false,reviewFailed:false,helped:false,teachFrom:'original',step:0,mistake:false};
  cloud.state.world=q.world;cloud.state.chapter=q.chapter;
  const put=await context.request.put(base+'/api/progress',{headers:{Origin:base},data:{state:cloud.state,revision:cloud.revision}});assert.equal(put.status(),200);
  await page.reload();await page.waitForSelector('.question-card');
 }
 for(const id of ['A-2025A-1','A-2024S-2','A-2026S-18','A-2025S-24','A-2025A-24','A-2024A-18','A-2025S-18','A-2025A-21','A-2025A-33','A-2024A-39','B-2024S-1','B-2026S-20']){
  for(const phase of ['original','method','transfer','proof']){
   await loadQuestion(id);
   for(let i=0;i<['original','method','transfer','proof'].indexOf(phase);i++)await answer();
   const current=await check(),actualPhase=await page.evaluate(()=>QuestGame.getState().active.phase);assert.equal(actualPhase,phase);
   if(phase!=='original')assert.equal(await page.locator('.question-prompt').textContent(),current.prompt);
   await click('[data-action="help"]');
   assert.equal(await page.locator('.task-recap .original-text').textContent(),current.prompt,id+' lab condition mismatch '+phase);
   for(let i=0;i<current.steps.length;i++){
    assert.equal(await page.locator('.lab-frame>p').last().textContent(),current.steps[i].text,id+' lab explanation mismatch '+phase);
    if(id==='A-2025A-1'&&phase==='original'&&i===2)await page.screenshot({path:dir+'/ieee-step.png',fullPage:true});
    await click('[data-action="lab-next"]');
   }
   const fresh=await check();
   if(phase!=='original'){assert.notEqual(fresh.signature,current.signature,id+' repeated worked example');assert.notEqual(fresh.choices.find(c=>c.correct).text,current.choices.find(c=>c.correct).text,id+' repeated worked answer');}
   if(phase!=='original')assert.equal(await page.evaluate(()=>QuestGame.getState().active.phase),'transfer');
   for(let i=0;i<4&&await page.evaluate(()=>!!QuestGame.getState().active);i++)await answer();
  }
  assert(await page.locator('.result').isVisible());assert.equal(await page.evaluate(id=>QuestGame.getState().records[id].stage,id),1);
  report.push({qid:id,checks:['original lab','method lab','transfer lab','proof lab','fresh task after help','earned first-pass credit']});
 }
 await loadQuestion('A-2025A-1');await answer();
 for(const width of [320,375,768,1440]){
  await page.setViewportSize({width,height:950});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'overflow '+width);
 }
 await page.setViewportSize({width:375,height:950});await page.screenshot({path:dir+'/new-task-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);writeFileSync(dir+'/lesson-browser-report.json',JSON.stringify({passed:true,url:base,report,errors},null,2));console.log(JSON.stringify({passed:true,evidence:dir,questions:report.length,checks:report}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
