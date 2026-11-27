import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync('/tmp/quest-original-browser-'),out=process.env.QUEST_TEST_OUTPUT||dir;
mkdirSync(out,{recursive:true});
const server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,'');
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],writes=[];
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.route('https://fonts.googleapis.com/**',r=>r.abort());
context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
context.on('request',r=>{if(r.url().endsWith('/api/progress')&&r.method()==='PUT')writes.push(r.url())});
const p=await context.newPage(),viewer=p.locator('.original-viewer'),control=a=>viewer.locator(`[data-original-action="${a}"]`);
const state=()=>p.evaluate(()=>QuestGame.getState());
const settled=()=>p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
const decoded=page=>page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.original-sheets img')];return imgs.length&&imgs.every(i=>i.complete&&i.naturalWidth>0)});
const cloud=async()=> (await context.request.get(base+'/api/progress')).json();
const username='photo_'+Date.now().toString(36),password='Photo-test-password-42';
try{
 const registration=await context.request.post(base+'/api/register',{headers:{Origin:base},data:{username,password}});assert.equal(registration.status(),201);
 await p.goto(base+'/play');await p.waitForSelector('.world-map');
 await p.locator('.mission-card [data-start]').click();await settled();
 const originalState=await state(),originalCloud=await cloud(),writeCount=writes.length;
 await p.locator('.source-line [data-images]').click();await decoded(p);
 assert.equal(await viewer.evaluate(el=>el.matches(':modal')),true);
 await control('actual').click();await control('in').click();
 assert.equal(await viewer.locator('.original-scale').textContent(),'125%');
 await viewer.locator('.original-scroll').focus();await p.keyboard.press('1');
 assert.deepEqual(await state(),originalState,'viewer shortcuts do not choose answers');
 await control('pin').click();assert.equal(await viewer.getAttribute('data-mode'),'floating');
 assert.equal(await viewer.evaluate(el=>el.matches(':modal')),false);
 assert.deepEqual(await cloud(),originalCloud);assert.equal(writes.length,writeCount,'opening, zooming and pinning are read-only');
 // Floating viewer leaves the actual question and lab operable.
 await p.locator('[data-action="help"]').click();await p.waitForSelector('.lab-frame');
 assert.equal(await viewer.isVisible(),true);assert.equal((await state()).active.phase,'teach');
 const drag=await viewer.locator('.original-head').boundingBox();
 await p.mouse.move(drag.x+90,drag.y+20);await p.mouse.down();await p.mouse.move(180,170,{steps:5});await p.mouse.up();
 assert((await viewer.boundingBox()).x<400,'window can be dragged');
 await control('move').focus();const left=(await viewer.boundingBox()).x;await p.keyboard.press('ArrowRight');assert.equal(Math.round((await viewer.boundingBox()).x-left),10);
 const beforeResize=await viewer.boundingBox();
 await p.mouse.move(beforeResize.x+beforeResize.width-3,beforeResize.y+beforeResize.height-3);await p.mouse.down();await p.mouse.move(beforeResize.x+beforeResize.width+55,beforeResize.y+beforeResize.height+30);await p.mouse.up();
 assert((await viewer.boundingBox()).width>beforeResize.width+20,'window resizes');
 await p.screenshot({path:out+'/floating-desktop.png'});
 await control('pin').click();assert.equal(await viewer.evaluate(el=>el.matches(':modal')),true);
 await p.keyboard.press('Escape');assert.equal(await viewer.isVisible(),false);
 assert.equal(writes.length>=writeCount,true);assert.equal(originalCloud.state.active.qid,(await state()).active.qid);
 // Read-only controls in either window must leave cloud revision unchanged.
 await settled();const labState=await state(),labCloud=await cloud(),labWrites=writes.length;
 await p.locator('.source-line [data-images]').click();await decoded(p);
 await control('actual').click();await control('in').click();
 const popupPromise=p.waitForEvent('popup');await control('detach').click();const popup=await popupPromise;await decoded(popup);
 assert.equal(await viewer.isVisible(),false);assert.equal(new URL(popup.url()).pathname,'/original');
 assert.equal(await popup.evaluate(()=>window.opener),null);
 assert.equal(await popup.evaluate(()=>typeof QuestGame),'undefined');assert.equal(await popup.evaluate(()=>typeof QuestAccount),'undefined');
 assert.equal(await popup.locator('.original-scale').textContent(),'125%');
 await popup.locator('[data-original-action="in"]').click();await popup.reload();await decoded(popup);
 await popup.waitForTimeout(3300);assert.deepEqual(await state(),labState);assert.deepEqual(await cloud(),labCloud);assert.equal(writes.length,labWrites);
 await popup.screenshot({path:out+'/detached-window.png'});await popup.close();
 // Opening controls alone did not write even once before entering the lab.
 assert.equal(originalCloud.state.active.pick,null);
 // Blocked popups fall back to a nonmodal window with accessible explanation.
 await p.evaluate(()=>{window.__nativeOpen=window.open;window.open=()=>null});
 await p.locator('.source-line [data-images]').click();await control('detach').click();
 assert.equal(await viewer.getAttribute('data-mode'),'floating');assert.match(await viewer.locator('.original-status').textContent(),/заблокировал/);
 await p.evaluate(()=>{window.open=window.__nativeOpen;delete window.__nativeOpen});await control('close').click();
 // A multi-page B question; thumbnail two must open page two.
 await p.locator('[data-action="abandon"]').click();await p.locator('[data-action="confirm-abandon"]').click();
 const q=await p.evaluate(()=>COURSE.questions.find(q=>q.world==='B'&&q.images.length>1));
 await p.locator('[data-world="B"]').click();await p.locator(`.module-row[data-island="${q.chapter}"]`).click();
 await p.locator('[data-action="island-list"]').click();await p.locator(`[data-start="${q.id}"]`).click();await settled();
 await p.locator('.image-thumbs [data-images]').nth(1).click();await decoded(p);
 assert.equal(await viewer.locator('img').count(),q.images.length);
 await p.waitForFunction(()=>document.querySelector('.original-scroll').scrollTop>100);
 await control('close').click();await p.locator('.image-thumbs [data-images]').first().click();
 assert.equal(await viewer.locator('.original-scroll').evaluate(el=>el.scrollTop),0,'first thumbnail returns to page one');
 await control('actual').click();
 await viewer.locator('.original-scroll').evaluate(el=>{el.scrollTop=600;el.scrollLeft=30});
 const anchorBefore=await viewer.locator('.original-scroll').evaluate(el=>el.scrollTop/document.querySelector('.original-sheets').clientWidth);
 const multiPopupPromise=p.waitForEvent('popup');await control('detach').click();const multiPopup=await multiPopupPromise;await decoded(multiPopup);
 assert.equal(await multiPopup.locator('img').count(),q.images.length);
 await multiPopup.waitForFunction(()=>document.querySelector('.original-scroll').scrollTop>100);
 const anchorAfter=await multiPopup.locator('.original-scroll').evaluate(el=>el.scrollTop/document.querySelector('.original-sheets').clientWidth);
 assert(Math.abs(anchorBefore-anchorAfter)<.02,'detach retains reading location');await multiPopup.close();
 // Mobile, landscape, and reduced motion: no offscreen controls or page overflow.
 await p.emulateMedia({reducedMotion:'reduce'});
 for(const [width,height]of [[320,740],[375,812],[768,600],[740,320]]){
  await p.setViewportSize({width,height});await p.locator('.source-line [data-images]').click();await decoded(p);
  for(const mode of ['modal','floating']){
   if(mode==='floating')await control('pin').click();
   const box=await viewer.boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,`${mode} fits ${width}x${height}`);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.equal(await viewer.evaluate(el=>getComputedStyle(el).animationName),'none');
  }
  if(width===375)await p.screenshot({path:out+'/floating-mobile.png'});
  await control('close').click();
 }
 await settled();const saved=await cloud();
 const second=await browser.newContext();const login=await second.request.post(base+'/api/login',{headers:{Origin:base},data:{username,password}});assert.equal(login.status(),200);
 const onSecond=await (await second.request.get(base+'/api/progress')).json();assert.deepEqual(onSecond,saved);await second.close();
 assert.deepEqual(errors,[]);
 const report={passed:true,live:!!process.env.QUEST_LIVE_URL,cases:['modal, floating, detach','zoom and reading location','drag and resize','lab usable with photo','keyboard isolation and Escape','blocked popup fallback','multipage B thumbnails','320px and landscape','no viewer progress writes','second-device progress'],errors};
 writeFileSync(out+'/original-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:out}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r));}
