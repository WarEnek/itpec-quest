import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-mux-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
 const c=await browser.newContext({viewport:{width:1280,height:980},reducedMotion:'reduce'});await c.route('https://fonts.googleapis.com/**',r=>r.abort());
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 const username='mux_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');
 assert.equal((await c.request.post(base+'/api/register',{headers:{Origin:origin},data:{username,password}})).status(),201);
 await p.goto(base+'/play');await p.waitForSelector('.world-map');
 const saved=()=>p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 const cloud=async()=>await(await c.request.get(base+'/api/progress')).json();
 async function load(phase,seed=345923){
  await saved();const data=await cloud();Object.assign(data.state,{world:'A',chapter:'A-basis',active:{qid:'A-2024A-16',seed,lessonVersion:2,phase,pick:null,review:false,helped:false,reviewFailed:false,teachFrom:'original',step:0,mistake:false}});
  assert.equal((await c.request.put(base+'/api/progress',{headers:{Origin:origin},data})).status(),200);await p.reload();await p.waitForSelector('[data-pick]');
 }
 const seeds=await p.evaluate(()=>{const q=COURSE.questions.find(q=>q.id==='A-2024A-16'),found={};for(let seed=1;seed<=120;seed++){const t=ChallengeKit.transfer(q,COURSE,seed,'','legacy'),gate=t.choices.find(c=>c.correct).text;found[gate]??=seed;}return Object.values(found)});
 assert.equal(seeds.length,6);
 for(const phase of ['original','transfer'])for(const seed of phase==='original'?[345923]:seeds){
  await load(phase,seed);
  if(phase==='transfer'){assert.equal(await p.locator('.mux-static .mux-circuit').count(),1);assert.equal(await p.locator('.mux-static .mux-candidates figure').count(),await p.locator('[data-pick]').count());}
  assert.equal(await p.locator('[data-visual]').count(),0,'no pre-answer solved circuit');
  await p.keyboard.press('h');await p.waitForSelector('.mux-visual');await saved();
  const before=await p.evaluate(()=>QuestGame.getState()),snapshot=await cloud();
  const m=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),t=a.teachFrom==='original'?ChallengeKit.original(q,ChallengeKit.rng(a.seed+37)):ChallengeKit.transfer(q,COURSE,a.seed,'','legacy');return QuestVisual.fromTask(q,t)});
  assert.equal(await p.locator('.mux-visual').count(),1);assert.deepEqual(await p.locator('.mux-visual figcaption').allTextContents(),m.candidates.map(c=>c.label+' '+c.gate));
  for(let i=0;i<4;i++){
   await p.locator(`[data-viz="mux-pair"][data-position="${i}"]`).click();
   assert((await p.locator('.mux-readout').textContent()).includes(`Y=${m.frames[i].output}`));
   assert((await p.locator('.mux-circuit').last().getAttribute('aria-label')).includes(`выбран I${i>>1}`));
   assert.equal(await p.locator(`[data-viz="mux-pair"][data-position="${i}"]`).getAttribute('aria-pressed'),'true');
  }
  await p.locator('[data-viz="mux-bit"][data-input="b"]').click();assert.equal(await p.locator('[data-viz="mux-pair"][data-position="2"]').getAttribute('aria-pressed'),'true');
  await p.keyboard.press('Home');assert.equal(await p.locator('[data-viz="mux-pair"][data-position="0"]').getAttribute('aria-pressed'),'true');await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('[data-viz="mux-pair"][data-position="1"]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await p.evaluate(()=>QuestGame.getState()),before);assert.deepEqual(await cloud(),snapshot,'exploration never writes learner progress');
  await p.locator('.mux-table summary').click();
  await p.locator('[data-viz="mux-pair"][data-position="1"]').click();assert(await p.locator('.mux-table').evaluate(el=>el.open),'table stays open while changing signals');
  assert.deepEqual(await p.locator('.mux-comparison tbody tr').evaluateAll(rows=>rows.map(r=>Number(r.cells[1].textContent))),m.frames.map(f=>f.output));
  for(const width of [320,375,768,1440]){await p.setViewportSize({width,height:980});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'mux overflow '+width)}
  if(phase==='original'){await p.setViewportSize({width:1280,height:980});await p.locator('.mux-visual').screenshot({path:dir+'/mux-desktop.png'});await p.setViewportSize({width:375,height:980});await p.locator('.mux-visual').screenshot({path:dir+'/mux-mobile.png'});}
  await p.locator('[data-action="lab-next"]').click();assert.equal(await p.locator('[data-viz="mux-pair"][data-position="1"]').getAttribute('aria-pressed'),'true','same circuit state while advancing explanation');
  await p.setViewportSize({width:1280,height:980});
 }
 await saved();const snapshot=await cloud(),second=await browser.newContext();
 assert.equal((await second.request.post(base+'/api/login',{headers:{Origin:origin},data:{username,password}})).status(),200);assert.deepEqual(await(await second.request.get(base+'/api/progress')).json(),snapshot);
 assert.deepEqual(errors,[]);const report={passed:true,live:!!process.env.QUEST_LIVE_URL,checks:['original MUX and all four original gates','six practice circuits match exact wiring and shuffled options','all inputs, NOT and selected path','all-row comparison','no solution before help','local mouse and keyboard do not save progress','same circuit across explanation steps','320-1440px layouts','second-device progress'],errors};
 writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
