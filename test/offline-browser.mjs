import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';

// A real service worker, disk-backed browser profile and network failure. No
// request routing mocks: routing can mask SW behavior in browser tests.
const dir=mkdtempSync('/tmp/quest-offline-'),live=!!process.env.QUEST_LIVE_URL;
const server=live?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
let fault=null;
const proxy=live?null:http.createServer((req,res)=>{
 if(req.url===fault){res.writeHead(503);res.end('Interrupted download');return}
 if(req.url==='/offline-manifest'&&fault==='mixed-release'){
  fetch('http://127.0.0.1:'+server.address().port+'/offline-manifest').then(r=>r.json()).then(data=>{data.version='a'.repeat(64);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(data))});return;
 }
 const forward=http.request({host:'127.0.0.1',port:server.address().port,path:req.url,method:req.method,headers:req.headers},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res)});
 forward.on('error',()=>{res.writeHead(503);res.end()});req.pipe(forward);
});
if(proxy)await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+proxy.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const options={headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',env:{...process.env,TMPDIR:dir,XDG_CONFIG_HOME:dir+'/config',XDG_CACHE_HOME:dir+'/cache'},args:['--no-sandbox','--disable-dev-shm-usage'],viewport:{width:1280,height:960},reducedMotion:'reduce'};
const username='flight_'+Date.now().toString(36),password=randomBytes(24).toString('base64url'),errors=[],cases=[];
let context,other,browser,page;
const pass=name=>{cases.push(name);console.log('PASS '+name)};
async function launch(offline=false){context=await chromium.launchPersistentContext(dir+'/profile',{...options,offline});context.setDefaultTimeout(15000);await context.setOffline(offline);page=context.pages()[0]||await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/play');await page.waitForSelector('#main');await page.waitForSelector('#boot-screen',{state:'hidden'});}
async function auth(c,action='login',name=username){const response=await c.request.post(base+'/api/'+action,{headers:{Origin:origin},data:{username:name,password}});assert.equal(response.status(),action==='register'?201:200);return response.json()}
async function saved(p=page){await p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте')}
async function cloud(c=context){const r=await c.request.get(base+'/api/progress');assert.equal(r.status(),200);return r.json()}
async function state(){return page.evaluate(()=>QuestGame.getState())}
async function blur(){await page.evaluate(()=>document.activeElement?.blur())}
async function answer(){
 const key=await page.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'','practice'),check=a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,'practice'):a.phase==='proof'?t.proof:t,id=check.choices.find(o=>o.correct).id;return [...document.querySelectorAll('[data-pick]')].findIndex(el=>el.dataset.pick===id)+1});
 await blur();if(key<10)await page.keyboard.press(String(key));else{await page.keyboard.press('Home');for(let i=1;i<key;i++)await page.keyboard.press('ArrowDown')}
 await page.keyboard.press('Enter');
}
try{
 context=await chromium.launchPersistentContext(dir+'/profile',options);await auth(context,'register');page=context.pages()[0];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/play');await page.waitForSelector('#main');await saved();
 await page.locator('#offline-button').click();await page.waitForSelector('#offline-download:not(:disabled)');
 if(!live){
  fault='/fonts/manrope.ttf';await page.locator('#offline-download').click();await page.waitForFunction(()=>document.querySelector('#offline-error').textContent.includes('прервалась'));
  assert.equal(await page.evaluate(async()=>(await QuestOffline.status()).ready),false);
  assert.equal(await page.evaluate(()=>QuestOffline.profile()),null);
  assert.equal(await page.evaluate(async()=>(await caches.keys()).some(k=>k.startsWith('quest-offline-bundle-'))),false);
  fault=null;pass('interrupted download never marks ready, staging cache removed');
 }
 await page.locator('#offline-download').click();await page.waitForFunction(()=>document.querySelector('#offline-details').textContent.startsWith('Готово к полёту'),null,{timeout:120000});
 const info=await page.evaluate(async()=>({status:await QuestOffline.status(),profile:QuestOffline.profile(),snapshot:QuestOffline.snapshot(QuestOffline.profile().id)}));
 assert(info.status.ready);assert.equal(info.profile.username,username);assert(info.snapshot.state);
 const cached=await page.evaluate(async()=>{const s=await QuestOffline.status(),c=await caches.open(s.cache);return Promise.all((await c.keys()).map(async r=>({path:new URL(r.url).pathname,cookie:(await c.match(r)).headers.has('Set-Cookie')})))});
 assert(!cached.some(r=>r.path.startsWith('/api/')||r.cookie));
 assert.equal(cached.length,info.status.assets.length);
 await page.screenshot({path:dir+'/ready-desktop.png',fullPage:true});
 await page.setViewportSize({width:375,height:850});await page.screenshot({path:dir+'/ready-mobile.png',fullPage:true});
 for(const width of [320,375,768,1280]){await page.setViewportSize({width,height:960});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'overflow '+width)}
 await page.locator('#account-close').click();
 await page.locator('.account-bar [data-theme-toggle]').click();
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
 pass('all verified assets, photos, fonts and offline account ready; no API/cookie caching');
 if(!live){
  fault='mixed-release';await page.locator('#offline-button').click();await page.locator('#offline-download:not(:disabled)').click();await page.waitForFunction(()=>document.querySelector('#offline-error').textContent.includes('обновилась'));
  const retained=await page.evaluate(()=>QuestOffline.status());assert(retained.ready);assert.equal(retained.version,info.status.version);
  fault=null;await page.locator('#account-close').click();pass('mixed-release update rejected; previous complete offline bundle retained');
 }

 await context.close();await launch(true);await page.waitForFunction(()=>document.querySelector('#sync-status').textContent.includes('Офлайн'));
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark','offline restart preserves theme');
 await page.goto(base+'/');await page.locator('#offline-entry:not([hidden])').click();await page.waitForSelector('#main');
 assert.equal(await page.evaluate(()=>COURSE.questions.length),400);
 // Decode EVERY original, including ones never opened online.
 const decoded=await page.evaluate(async()=>{let count=0;for(const src of Object.values(COURSE.images)){const image=new Image();image.src=src;await image.decode();count++}return count});assert.equal(decoded,456);
 await page.evaluate(()=>Promise.all([document.fonts.load('500 14px "Golos Text"'),document.fonts.load('700 14px Manrope')]));assert(await page.evaluate(()=>document.fonts.check('500 14px "Golos Text"')));
 pass('browser closed and restarted offline: 400 questions and all 456 original images decode');

 await page.locator('[data-study-mode="free"]').click();
 await page.locator('.mission-card [data-start]').click();const first=(await state()).active.qid;
 await blur();await page.keyboard.press('h');assert(await page.locator('.lab-frame').isVisible());
 await page.keyboard.press('ArrowRight');assert.equal((await state()).active.step,1);
 await page.keyboard.press('o');await page.waitForSelector('.original-viewer[data-mode="modal"]');
 const popupPromise=context.waitForEvent('page');await page.locator('[data-original-action="detach"]').click();const popup=await popupPromise;
 await popup.waitForFunction(()=>document.querySelector('.original-sheets img')?.naturalWidth>0);
 assert.equal(await popup.evaluate(()=>document.documentElement.dataset.theme),'dark');
 await popup.reload();await popup.waitForFunction(()=>document.querySelector('.original-sheets img')?.naturalWidth>0);await popup.close();
 for(let i=0;i<20&&await page.locator('[data-action="lab-next"]').count();i++){await blur();await page.keyboard.press('ArrowRight')}
 for(let i=0;i<4&&((await state()).active);i++)await answer();
 assert.equal((await state()).records[first].stage,1);assert.equal((await state()).xp,40);
 pass('offline A: keyboard, walkthrough, detached photo reload and earned completion/XP');

 await page.keyboard.press('Escape');
 // Result -> map, then a previously unvisited B module through normal UI.
 const map=page.locator('[data-nav="map"]').first();await map.click();await page.locator('[data-world="B"]').click();
 const module=await page.locator('#module-picker option').last().getAttribute('value');await page.locator('#module-picker').selectOption(module);
 await page.locator('.mission-card [data-start]').click();assert((await state()).active.qid.startsWith('B-'));
 await blur();await page.keyboard.press('h');assert(await page.locator('.task-recap').isVisible());await page.keyboard.press('ArrowRight');
 const pending=await state();assert.equal(pending.active.step,1);
 assert(await page.evaluate(()=>!!localStorage.getItem(QuestAccount.storageKey+':pending')));
 await page.screenshot({path:dir+'/offline-b.png',fullPage:true});
 await context.close();await launch(true);assert.deepEqual((await state()).active,pending.active);assert.deepEqual((await state()).records,pending.records);
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
 pass('unvisited B module, code explanation, pending progress survives a second browser restart');

 browser=await chromium.launch(options);other=await browser.newContext(options);await auth(other);const otherPage=await other.newPage();await otherPage.goto(base+'/play');await otherPage.waitForSelector('#main');
 const before=(await cloud(other)).revision;
 await context.setOffline(false);await saved();const uploaded=await cloud();assert(uploaded.revision>before);assert.deepEqual(uploaded.state.active,pending.active);assert.deepEqual(uploaded.state.records,pending.records);
 await otherPage.waitForFunction(a=>Object.entries(a).every(([k,v])=>QuestGame.getState().active?.[k]===v),pending.active,{timeout:15000});
 pass('reconnect auto-upload and second device receives progress without reload');

 await context.setOffline(true);await blur();await page.keyboard.press('ArrowRight');const local=(await state()).active;
 const remote=await cloud(other);remote.state.settings.sound=!remote.state.settings.sound;
 assert.equal((await other.request.put(base+'/api/progress',{headers:{Origin:origin},data:{revision:remote.revision,state:remote.state}})).status(),200);
 await context.setOffline(false);await page.waitForSelector('#conflict-local');assert.deepEqual((await state()).active,local);assert.deepEqual((await cloud(other)).state.active,remote.state.active);
 await page.locator('#conflict-local').click();await saved();assert.deepEqual((await cloud()).state.active,local);
 pass('concurrent cloud edits prompt choice; neither version silently overwritten');

 // Session-cookie switch in the same profile must not upload the offline copy
 // into the newly signed-in account. The pending key remains owned by old ID.
 await context.setOffline(true);await blur();await page.keyboard.press('ArrowLeft');const oldKey=await page.evaluate(()=>QuestAccount.storageKey);
 await auth(context,'register',username+'_other');await context.setOffline(false);await page.waitForSelector('#expired-export');
 assert.equal((await cloud()).state.xp,0);assert(await page.evaluate(k=>!!localStorage.getItem(k+':pending'),oldKey));assert.equal(await page.evaluate(()=>QuestOffline.profile()),null);
 pass('cookie/account switch blocks cross-account uploads and keeps original pending copy');
 await page.reload();await page.waitForSelector('#main');assert.equal((await state()).xp,0);assert.equal(await page.evaluate(()=>QuestOffline.profile()),null);
 await page.locator('#offline-button').click();await page.locator('#offline-download:not(:disabled)').click();await page.waitForFunction(()=>document.querySelector('#offline-details').textContent.startsWith('Готово к полёту'));
 await page.locator('#account-close').click();await page.locator('#account-button').click();await page.locator('#account-logout').click();await page.waitForURL(base+'/');
 assert.equal(await page.evaluate(()=>QuestOffline.profile()),null);await context.setOffline(true);await page.goto(base+'/play');await page.waitForSelector('#boot-retry:not([hidden])');assert.equal(await page.locator('#main').count(),0);
 pass('explicit logout disables offline account reopening');
 assert.deepEqual(errors,[]);writeFileSync(dir+'/report.json',JSON.stringify({passed:true,live,url:base,cases,bytes:info.status.bytes,errors},null,2));console.log(JSON.stringify({passed:true,evidence:dir,cases}));
}catch(error){
 console.error('Offline test state',await page?.evaluate(()=>({online:navigator.onLine,status:document.querySelector('#sync-status')?.textContent,boot:document.querySelector('#boot-message')?.textContent,url:location.href,profile:!!QuestOffline.profile()})).catch(()=>null));throw error;
}finally{
 await context?.close();await other?.close();await browser?.close();if(proxy)await new Promise(r=>proxy.close(r));if(server)await new Promise(r=>server.close(r));
}
