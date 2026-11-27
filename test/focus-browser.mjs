import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-focus-'),live=!!process.env.QUEST_LIVE_URL;
const server=live?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const options={headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',env:{...process.env,TMPDIR:dir,XDG_CONFIG_HOME:dir+'/config',XDG_CACHE_HOME:dir+'/cache'},args:['--no-sandbox','--disable-dev-shm-usage'],viewport:{width:375,height:700},hasTouch:true,isMobile:true,reducedMotion:'reduce'};
let context=await chromium.launchPersistentContext(dir+'/profile',options),page=context.pages()[0];
const username='focus_'+Date.now().toString(36),password=randomBytes(24).toString('base64url'),cases=[],errors=[];
const pass=x=>{cases.push(x);console.log('PASS '+x)},saved=()=>page.waitForFunction(()=>document.querySelector('#sync-status')?.textContent==='Сохранено в аккаунте');
const cloud=async()=>{const r=await context.request.get(base+'/api/progress');assert.equal(r.status(),200);return r.json()};
async function atTop(){await page.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await page.waitForTimeout(80)}
async function swipe(x,y,endX,endY){
 const cdp=await context.newCDPSession(page);
 try{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(endX-x)*i/6,y:y+(endY-y)*i/6}]});await page.waitForTimeout(16)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(350); // Let Chromium finish touch compatibility events.
 }finally{await cdp.detach()}
}
async function load(id,phase='original'){
 await saved();const snapshot=await cloud(),q=await page.evaluate(id=>COURSE.questions.find(q=>q.id===id),id);
 snapshot.state.active={qid:id,seed:932891,lessonVersion:2,exerciseFormat:'practice-v2',phase,pick:null,review:false,reviewFailed:false,helped:false,teachFrom:'original',step:0,mistake:false};snapshot.state.chapter=q.chapter;snapshot.state.world=q.world;
 assert.equal((await context.request.put(base+'/api/progress',{headers:{Origin:origin},data:snapshot})).status(),200);
 await page.reload();await page.waitForSelector('.question-card');await page.waitForSelector('#boot-screen',{state:'hidden'});await atTop();
}
async function layout(){
 const result=await page.evaluate(()=>{
  const card=document.querySelector('.question-card'),tools=document.querySelector('.lesson-tools'),prompt=card.querySelector('.original-text,.question-prompt,.lab-frame');
  const bar=document.querySelector('.account-bar'),sidebar=document.querySelector('#quest-sidebar'),r=sidebar.getBoundingClientRect();
  return{top:card.getBoundingClientRect().top,promptTop:prompt.getBoundingClientRect().top,accountAtHome:sidebar.contains(bar),toolsAfter:!!(card.compareDocumentPosition(tools)&Node.DOCUMENT_POSITION_FOLLOWING),accountInTools:tools.contains(bar),railGap:r.top,railBottom:r.bottom,overflow:document.documentElement.scrollWidth>innerWidth+1,nav:getComputedStyle(document.querySelector('.mobile-nav')).display};
 });
 assert(result.top<=20,'task card at page top '+JSON.stringify(result));assert(result.promptTop<=86,'stem starts without extra header stack '+JSON.stringify(result));assert(result.toolsAfter&&!result.accountInTools&&result.accountAtHome);assert(Math.abs(result.railGap)<=1,'sidebar begins at top '+JSON.stringify(result));assert(Math.abs(result.railBottom-page.viewportSize().height)<=1);assert(!result.overflow);assert.equal(result.nav,'none');
 for(const sel of ['.question-top button','.choice','.question-footer button'])for(const b of await page.locator(sel).all()){if(!await b.isVisible())continue;const box=await b.boundingBox();assert(box.height>=44&&box.width>=44,'touch target '+sel+' '+JSON.stringify(box))}
 return result;
}
async function correct(){return page.evaluate(()=>{
 const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'','practice');
 const check=a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,'practice'):a.phase==='proof'?t.proof:t;
 return check.choices.find(c=>c.correct).id;
})}
try{
 page.on('pageerror',e=>errors.push(e.message));assert.equal((await context.request.post(base+'/api/register',{headers:{Origin:origin},data:{username,password}})).status(),201);
 await page.goto(base+'/play');await page.waitForSelector('.mission-card [data-start]');await saved();
 await load('A-2024S-1');const initial=await cloud();
 assert(await page.locator('#quest-sidebar').evaluate(e=>e.inert));assert(!await page.locator('#quest-sidebar').isVisible());
 await page.evaluate(()=>{window.__touchLog=[];for(const type of ['pointerdown','pointerup','pointercancel'])document.addEventListener(type,e=>__touchLog.push({type,x:e.clientX,y:e.clientY,pointer:e.pointerType,target:e.target.className,touch:getComputedStyle(e.target).touchAction}),true)});
 await swipe(5,240,125,242);assert.equal(await page.locator('#quest-sidebar').getAttribute('data-open'),'true',JSON.stringify(await page.evaluate(()=>__touchLog)));
 assert(await page.locator('#app').evaluate(e=>e.inert));await page.screenshot({path:dir+'/phone-menu.png'});
 await page.keyboard.press('1');await page.keyboard.press('ArrowDown');await page.keyboard.press('h');assert.equal(await page.evaluate(()=>QuestGame.getState().active.pick),null);assert.equal(await page.evaluate(()=>QuestGame.getState().active.phase),'original');
 await page.keyboard.press('Shift+Tab');assert(await page.locator('#quest-sidebar').evaluate(e=>e.contains(document.activeElement)));await page.keyboard.press('Escape');assert.equal(await page.locator('.sidebar-trigger').evaluate(e=>e===document.activeElement),true);
 await swipe(5,240,7,340);assert.equal(await page.locator('#quest-sidebar').getAttribute('data-open'),'false');await atTop();
 await page.locator('.sidebar-trigger').tap();await swipe(230,180,80,181);await page.waitForFunction(()=>document.querySelector('#quest-sidebar').dataset.open==='false');
 await page.locator('.sidebar-trigger').tap();assert.equal(await page.locator('#quest-sidebar').getAttribute('data-open'),'true',JSON.stringify(await page.evaluate(()=>__touchLog)));await page.locator('.sidebar-backdrop').tap({position:{x:360,y:150}});assert(await page.locator('#quest-sidebar').evaluate(e=>e.inert));
 assert.deepEqual(await cloud(),initial);pass('real touch swipes open/close drawer, vertical scrolling does not open it, keyboard focus is trapped without editing answers');
 for(const viewport of [{width:320,height:568},{width:375,height:700},{width:390,height:844},{width:430,height:700},{width:720,height:850},{width:768,height:850},{width:812,height:375},{width:1440,height:1000}]){
  await page.setViewportSize(viewport);await atTop();await layout();
  const last=await page.locator('[data-pick]').last().boundingBox();assert(last.y+last.height<=viewport.height-60,'short answer list visible '+JSON.stringify({viewport,last}));
 }
 await page.screenshot({path:dir+'/desktop-header-sidebar.png'});
 assert(await page.locator('#quest-sidebar .quest-brand img').isVisible());assert(await page.locator('#quest-sidebar .nav-icon').first().isVisible());
 const bodyLeft=await page.locator('#app').evaluate(e=>e.getBoundingClientRect().left);
 await page.locator('.sidebar-collapse').click();assert.equal(await page.locator('.sidebar-collapse').getAttribute('aria-expanded'),'false');await layout();
 assert.equal((await page.locator('#quest-sidebar').boundingBox()).width,76);assert.equal(await page.locator('#app').evaluate(e=>e.getBoundingClientRect().left),76);assert(bodyLeft>76);
 for(const el of await page.locator('#quest-sidebar .nav-icon,#quest-sidebar .account-bar button,.sidebar-collapse').all()){const b=await el.boundingBox();assert(b.width>=44&&b.height>=44);assert(await el.getAttribute('title')||await el.getAttribute('aria-label'))}
 await page.screenshot({path:dir+'/desktop-compact.png'});
 await page.locator('#account-button').click();await page.waitForSelector('#account-summary,.account-summary');await page.locator('#account-close').click();
 await page.reload();await page.waitForSelector('.question-card');await atTop();assert.equal((await page.locator('#quest-sidebar').boundingBox()).width,76);assert.deepEqual(await cloud(),initial);
 const tab=await context.newPage();await tab.setViewportSize({width:1440,height:1000});await tab.goto(base+'/play');await tab.waitForSelector('.question-card');await tab.locator('.sidebar-collapse').click();await page.waitForFunction(()=>!document.body.classList.contains('sidebar-compact'));await tab.close();
 await page.locator('.sidebar-collapse').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>document.body.classList.contains('sidebar-compact'));assert.deepEqual(await cloud(),initial);
 for(const viewport of [{width:375,height:700},{width:812,height:375}]){
  await page.setViewportSize(viewport);await atTop();await page.locator('.sidebar-trigger').tap();assert.equal((await page.locator('#quest-sidebar').boundingBox()).width,Math.min(300,viewport.width-44));assert(!await page.locator('.sidebar-collapse').isVisible());assert(await page.locator('#quest-sidebar .nav-icon>span').first().isVisible());await page.keyboard.press('Escape');
 }
 await page.setViewportSize({width:1440,height:1000});await atTop();assert.equal((await page.locator('#quest-sidebar').boundingBox()).width,76);
 pass('compact desktop keeps controls accessible, expands reading space, persists on reload and across tabs, changes no progress and leaves mobile drawer full-size');
 await page.setViewportSize({width:375,height:700});await atTop();await page.screenshot({path:dir+'/a-question-light.png'});
 // Opening sources, switching theme and jumping to tools have no progress writes.
 await page.locator('.focus-original').tap();await page.waitForSelector('.original-sheets img');await page.keyboard.press('Escape');await page.locator('.focus-tools-link').tap();assert.equal(new URL(page.url()).hash,'');
 await page.locator('.sidebar-trigger').tap();await page.locator('.account-bar [data-theme-toggle]').tap();await page.keyboard.press('Escape');await atTop();await layout();await page.screenshot({path:dir+'/a-question-dark.png'});assert.deepEqual(await cloud(),initial);
 await page.locator('.focus-tools-link').tap();await page.locator('.mission-aside [data-book]').tap();await page.waitForSelector('.modal-content');await page.keyboard.press('Escape');
 assert.equal(await page.locator('#sync-status').count(),1);assert.equal(await page.locator('#account-button').count(),1);
 pass('question/answers on first phone screen, secondary panels below, source/theme/tools keep exact progress');

 // Exercise the actual route, not just a screenshot. Every phase still requires an answer.
 await atTop();for(const phase of ['original','method','transfer','proof']){
  assert.equal(await page.evaluate(()=>QuestGame.getState().active.phase),phase);await layout();
  const id=await correct();await page.locator('[data-pick="'+id+'"]').tap();await saved();
  const active=await page.evaluate(()=>QuestGame.getState().active);await page.reload();await page.waitForSelector('.choices');assert.deepEqual(await page.evaluate(()=>QuestGame.getState().active),active);await atTop();
  await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('Enter');
 }
 await page.waitForSelector('.result');await saved();const finished=await cloud();assert.equal(finished.state.records['A-2024S-1'].stage,1);assert.equal(finished.state.xp,40);
 assert(await page.locator('.account-bar').evaluate(e=>e.closest('#quest-sidebar')!==null),'account controls stay in sidebar off mission');assert.equal(await page.locator('#account-button').count(),1);
 pass('all four real assessment phases, saved selected IDs, native keyboard submission, passed progress and restored account controls');

 await load('B-2024S-4');await layout();const text=await page.locator('.original-text').textContent();assert(text.includes('sumDigits')&&text.includes('Answer group')&&text.includes('integer part of'));
 assert.equal(await page.locator('.choice-letters').count(),1);await page.locator('[data-pick]').last().tap();await saved();const chosen=await page.evaluate(()=>QuestGame.getState().active);await atTop();
 await page.waitForSelector('.quest-action-dock:not([hidden])');const dock=await page.locator('.quest-action-dock').boundingBox();assert(dock.y+dock.height<=700);assert(dock.y>=610);assert(await page.locator('[data-quest-dock="submit"]').isEnabled());
 await page.screenshot({path:dir+'/b-code-dark.png'});
 await page.evaluate(()=>{const footer=document.querySelector('.question-footer');scrollBy(0,footer.getBoundingClientRect().top-innerHeight+12)});
 await page.waitForSelector('.quest-action-dock:not([hidden])');
 await page.locator('.question-footer').evaluate(e=>{e.scrollIntoView({block:'end',behavior:'instant'});scrollBy(0,12)});await page.waitForFunction(()=>document.querySelector('.quest-action-dock').hidden);
 await page.locator('.lesson-tools').evaluate(e=>e.style.minHeight='1000px');await page.locator('.question-footer').evaluate(e=>scrollBy(0,e.getBoundingClientRect().top+10));await page.waitForSelector('.quest-action-dock:not([hidden])');await page.locator('.lesson-tools').evaluate(e=>e.style.minHeight='');
 await atTop();await page.setViewportSize({width:812,height:375});await atTop();await page.waitForSelector('.quest-action-dock:not([hidden])');
 const landscapeDock=await page.locator('.quest-action-dock').boundingBox();assert(landscapeDock.y+landscapeDock.height<=375);await page.setViewportSize({width:375,height:700});await atTop();
 const second=await chromium.launch({...options,viewport:undefined,hasTouch:undefined,isMobile:undefined,reducedMotion:undefined}),device=await second.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 try{assert.equal((await device.request.post(base+'/api/login',{headers:{Origin:origin},data:{username,password}})).status(),200);const other=await device.newPage();await other.goto(base+'/play');await other.waitForSelector('.choices');assert.deepEqual(await other.evaluate(()=>QuestGame.getState().active),chosen);assert.equal(await other.locator('[data-pick="'+chosen.pick+'"]').getAttribute('aria-pressed'),'true')}finally{await second.close()}
 // Tools and source shortcuts remain usable repeatedly through full DOM replacement.
 await page.locator('.sidebar-trigger').tap();await page.locator('#quest-sidebar [data-nav="map"]').tap();await page.waitForSelector('.mission-card [data-start]');assert.equal(await page.locator('#account-button').count(),1);await page.locator('.mission-card [data-start]').tap();await page.waitForSelector('.choices');assert.deepEqual(await page.evaluate(()=>QuestGame.getState().active),chosen);await atTop();await layout();
 pass('long B code and answer tables intact, compact letter grid, bottom submit at screen edge, second-device attempt and back/resume');

 // Geometry/DOM smoke across the complete archive; presentation never changes keys.
 const audit=await page.evaluate(()=>{
  const failures=[],before=QuestGame.getState();document.activeElement?.blur();scrollTo(0,0);
  for(const q of COURSE.questions){
   const raw={...before,world:q.world,chapter:q.chapter,active:{...before.active,qid:q.id,phase:'original',pick:null}};
   if(!QuestGame.applyRemote(raw)){failures.push(q.id+' render refused');continue}
   const prompt=document.querySelector('.original-text'),choices=[...document.querySelectorAll('[data-pick]')],tools=document.querySelector('.lesson-tools'),card=document.querySelector('.question-card');
   const task=ChallengeKit.original(q,ChallengeKit.rng(raw.active.seed+37));
   if(JSON.stringify([...prompt.children].map(e=>e.textContent))!==JSON.stringify(QuestFocus.blocks(task.prompt,q).map(p=>p.text)))failures.push(q.id+' prompt');
   if(JSON.stringify(choices.map(e=>e.dataset.pick))!==JSON.stringify(task.choices.map(c=>c.id)))failures.push(q.id+' choices');
   if(card.getBoundingClientRect().top>20||!(card.compareDocumentPosition(tools)&Node.DOCUMENT_POSITION_FOLLOWING))failures.push(q.id+' reading order');
   if(!document.querySelector('#quest-sidebar').contains(document.querySelector('.account-bar')))failures.push(q.id+' sidebar controls');
   if(document.documentElement.scrollWidth>innerWidth+1)failures.push(q.id+' overflow');
   if(document.querySelectorAll('#sync-status').length!==1)failures.push(q.id+' account duplication');
  }
  QuestGame.applyRemote(before);scrollTo(0,0);return{questions:COURSE.questions.length,failures};
 });assert.equal(audit.questions,400);assert.deepEqual(audit.failures,[]);assert.deepEqual(await page.evaluate(()=>QuestGame.getState().active),chosen);
 pass('all 400 originals: preserved answer IDs/content, single account panel, task-first reading order and no horizontal overflow');

 await load('A-2024S-2');assert.equal(await page.locator('.original-text .focus-prose').first().textContent(),'Q2. Five people are sitting at a table in a restaurant. Two of them ordered coffee, and the other three ordered tea. The waiter forgets who ordered what and puts the drinks in a random order for the five persons. What is the probability that every person gets the correct drink?');await page.screenshot({path:dir+'/prose-reflow.png'});
 await load('B-2024S-4');await page.locator('[data-pick="'+chosen.pick+'"]').tap();await saved();

 await page.locator('.sidebar-trigger').tap();await page.locator('#offline-button').tap();await page.waitForSelector('#offline-download:not(:disabled)');await page.locator('#offline-download').tap();await page.waitForFunction(()=>document.querySelector('#offline-details').textContent.startsWith('Готово к полёту'),null,{timeout:120000});
 const offline=await page.evaluate(()=>QuestOffline.status());for(const url of ['/focus.css','/focus.js'])assert(offline.assets.some(a=>a.url===url));await page.locator('#account-close').tap();await saved();
 await context.close();context=await chromium.launchPersistentContext(dir+'/profile',{...options,offline:true});await context.setOffline(true);page=context.pages()[0];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/play');await page.waitForSelector('.choices');await page.waitForSelector('#boot-screen',{state:'hidden'});await atTop();await layout();assert.deepEqual(await page.evaluate(()=>QuestGame.getState().active),chosen);assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
 await page.locator('.focus-original').tap();await page.locator('.original-sheets img').first().evaluate(img=>img.decode());await page.keyboard.press('Escape');await atTop();await page.screenshot({path:dir+'/b-offline-dark.png'});
 await page.setViewportSize({width:1440,height:1000});await atTop();assert.equal((await page.locator('#quest-sidebar').boundingBox()).width,76);await page.locator('.sidebar-collapse').click();assert.equal((await page.locator('#quest-sidebar').boundingBox()).width,244);await page.locator('.sidebar-collapse').click();assert.deepEqual(await page.evaluate(()=>QuestGame.getState().active),chosen);await page.screenshot({path:dir+'/desktop-compact-offline.png'});
 assert.deepEqual(errors,[]);pass('disk-backed cold offline restart retains new layout, dark theme, source photos and exact selected answer');
 writeFileSync(dir+'/report.json',JSON.stringify({passed:true,live,cases,audit,errors},null,2));console.log(JSON.stringify({passed:true,live,evidence:dir,cases}));
}finally{await context.close();if(server)await new Promise(r=>server.close(r))}
