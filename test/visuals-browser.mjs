import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-visuals-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],reports=[];
try{
 const c=await browser.newContext({viewport:{width:1280,height:980},reducedMotion:'reduce'});await c.route('https://fonts.googleapis.com/**',r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 const username='visual_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');assert.equal((await c.request.post(base+'/api/register',{headers:{Origin:base},data:{username,password}})).status(),201);
 await p.goto(base+'/play');await p.waitForSelector('.world-map');
 const click=selector=>p.locator(selector).first().evaluate(e=>e.click()),saved=()=>p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте'),state=()=>p.evaluate(()=>QuestGame.getState());
 async function load(id,phase='original'){
  await saved();const cloud=await(await c.request.get(base+'/api/progress')).json(),q=await p.evaluate(id=>COURSE.questions.find(q=>q.id===id),id);
  Object.assign(cloud.state,{world:q.world,chapter:q.chapter,active:{qid:id,seed:345923,lessonVersion:2,phase,pick:null,review:false,reviewFailed:false,helped:false,teachFrom:'original',step:0,mistake:false}});
  assert.equal((await c.request.put(base+'/api/progress',{headers:{Origin:base},data:{state:cloud.state,revision:cloud.revision}})).status(),200);await p.reload();await p.waitForSelector('.question-card');
 }
 const ids=['A-2024S-1','A-2026S-2','A-2025S-1','A-2025S-6','B-2024S-6','B-2024A-9','B-2025A-9','B-2024A-7','B-2024A-15'];
 for(const id of ids)for(const phase of ['original','transfer']){
  await load(id,phase);assert.equal(await p.locator('[data-visual]').count(),0,'no solution visualization before help');await p.keyboard.press('h');
  let safety=0;while(!await p.locator('[data-visual]').count()){assert(safety++<12);await p.keyboard.press('ArrowRight')}
  await saved();const before=await state(),cloud=await(await c.request.get(base+'/api/progress')).json();
  const visual=p.locator('[data-visual]');
  if(await visual.locator('[data-viz="bit"]').count())await visual.locator('[data-viz="bit"]').first().click();
  else if(await visual.locator('[data-viz="next"]').count())await visual.locator('[data-viz="next"]').click();
  assert.deepEqual(await state(),before,'exploration must not change game progress');
  assert.deepEqual(await(await c.request.get(base+'/api/progress')).json(),cloud,'exploration must not write cloud progress');
  await visual.locator('[data-viz="reset"]').focus();await p.keyboard.press('ArrowRight');assert.deepEqual(await state(),before,'local arrows stay in visual');
  await visual.locator('[data-viz="reset"]').click();
  if(phase==='original')await p.screenshot({path:dir+'/'+id+'.png',fullPage:true});
  for(const width of [320,375,768,1440]){await p.setViewportSize({width,height:980});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,id+' overflow '+width)}
  await p.setViewportSize({width:1280,height:980});reports.push({id,phase});
 }
 // Generic trace visualizations keep each displayed register tied to a table row.
 await load('B-2025A-16');await p.keyboard.press('h');
 while(!await p.locator('.visual-registers').count())await p.keyboard.press('ArrowRight');
 const traceRoot=p.locator('[data-visual]'),traceTable=p.locator('.lab-frame .explanation-table');
 await traceRoot.locator('[data-viz="next"]').click();assert.equal(await traceTable.locator('.visual-current-row').count(),1);
 const row=await traceTable.locator('tbody tr').nth(1).locator('td').allTextContents();assert.deepEqual(await traceRoot.locator('.visual-registers b').allTextContents(),row);
 await p.setViewportSize({width:320,height:950});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'trace panel overflow');await p.setViewportSize({width:1280,height:980});
 // Keyboard-only answer selection, confirmation, explanations and result navigation.
 await load('A-2024S-1');await p.keyboard.press('ArrowDown');let a=(await state()).active;assert(a.pick);assert.equal(a.phase,'original');
 await p.keyboard.press('ArrowDown');assert.notEqual((await state()).active.pick,a.pick);await p.keyboard.press('Home');
 const first=await p.locator('[data-pick]').first().getAttribute('data-pick');assert.equal((await state()).active.pick,first);
 await p.keyboard.press('End');assert.equal((await state()).active.pick,await p.locator('[data-pick]').last().getAttribute('data-pick'));
 await p.keyboard.press('?');assert(await p.locator('#dialog[open]').count());await p.keyboard.press('Escape');
 await p.keyboard.press('h');assert.equal((await state()).active.step,0);await p.keyboard.press('ArrowRight');assert.equal((await state()).active.step,1);
 await p.keyboard.press('Backspace');assert.equal((await state()).active.step,0);await p.keyboard.press('Space');assert.equal((await state()).active.step,1);
 await p.keyboard.press('Home');assert.equal((await state()).active.step,0);await p.keyboard.press('End');assert((await state()).active.step>3);await p.keyboard.press('Enter');assert.equal((await state()).active.phase,'original');
 for(let i=0;i<4;i++){
  const right=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'),task=a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='proof'?t.proof:t;return task.choices.findIndex(c=>c.correct)+1});
  await p.keyboard.press(String(right));const selected=(await state()).active;await p.keyboard.press(i%2?'Space':'Enter');assert.notEqual((await state()).active?.phase,selected.phase);
 }
 assert(await p.locator('.result').count());assert.equal((await state()).records['A-2024S-1'].stage,1);
 await p.keyboard.press('ArrowRight');assert((await state()).active);await p.keyboard.press('Escape');assert(await p.locator('.world-map').count());assert((await state()).active,'Escape retains attempt');
 await p.keyboard.press('Space');assert(await p.locator('.question-card').count());
 const beforeRepeat=await state();await p.evaluate(()=>document.querySelector('#main').dispatchEvent(new KeyboardEvent('keydown',{key:' ',repeat:true,bubbles:true,cancelable:true})));assert.deepEqual(await state(),beforeRepeat);
 // Editable fields, browser shortcuts and photo windows retain native keys.
 await p.evaluate(()=>{const input=document.createElement('input');input.id='keyboard-test-input';document.body.append(input);input.focus()});await p.keyboard.type('1 h o ');assert.equal(await p.locator('#keyboard-test-input').inputValue(),'1 h o ');assert.deepEqual(await state(),beforeRepeat);await p.locator('#keyboard-test-input').evaluate(el=>el.remove());
 await p.locator('#main').focus();await p.keyboard.press('Control+ArrowRight');assert.deepEqual(await state(),beforeRepeat);
 await p.keyboard.press('Tab');assert.notEqual(await p.evaluate(()=>document.activeElement.id),'main','native Tab focus navigation remains available');await p.locator('#main').focus();
 await p.keyboard.press('o');await p.waitForSelector('.original-viewer');const withPhoto=await state();await p.keyboard.press('ArrowRight');assert.deepEqual(await state(),withPhoto);await p.keyboard.press('Escape');
 await saved();const cloud=await(await c.request.get(base+'/api/progress')).json(),second=await browser.newContext();assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:base},data:{username,password}})).status(),200);assert.deepEqual(await(await second.request.get(base+'/api/progress')).json(),cloud);await second.close();
 assert.deepEqual(errors,[]);const report={passed:true,live:!!process.env.QUEST_LIVE_URL,reports,checks:['no answer leakage','exact original and transfer visuals','exploration does not save progress','local keyboard scope','320-1440px','keyboard-only full learning loop','repeats, fields and Ctrl shortcuts protected','Escape preserves attempts','original viewer isolation','second-device save'],errors};writeFileSync(dir+'/visuals-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
