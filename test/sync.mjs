import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';

// Run the same two-open-device acceptance locally and against the Ardor URL.
// All writes use newly created synthetic accounts, never real learner data.
const dir=mkdtempSync('/tmp/itpec-quest-sync-');
const server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,'');
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const username='sync_'+Date.now().toString(36),password=randomBytes(24).toString('base64url'),errors=[],cases=[];
function passed(name){cases.push(name);console.log('PASS '+name)}
async function auth(c,route,name=username){const res=await c.request.post(base+'/api/'+route,{headers:{Origin:new URL(base).origin},data:{username:name,password}});assert.equal(res.status(),route==='register'?201:200);return res.json()}
async function device(route='login',name=username,mobile=false){
 const c=await browser.newContext({viewport:mobile?{width:375,height:844}:{width:1440,height:1040},reducedMotion:'reduce'});
 await c.route('https://fonts.googleapis.com/**',r=>r.abort());
 const registered=await auth(c,route,name),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/play');await p.waitForSelector('#main');
 await p.evaluate(()=>window.__syncProbe='no-navigation');
 return{c,p,registered};
}
async function saved(p){await p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте')}
async function cloud(c){const r=await c.request.get(base+'/api/progress');assert.equal(r.status(),200);return r.json()}
async function sameAttempt(p,expected){await p.waitForFunction(a=>a?Object.entries(a).every(([k,v])=>QuestGame.getState().active?.[k]===v):QuestGame.getState().active===null,expected,{timeout:12000})}
async function tick(p){await p.evaluate(()=>window.dispatchEvent(new Event('focus')))}
function gateReads(p,holdFetch=false){
 let unblock,arrived,fetchNow,fulfilled;
 const ready=new Promise(r=>fetchNow=r);if(!holdFetch)fetchNow();
 const hit=new Promise((r,reject)=>{const timeout=setTimeout(()=>reject(Error('Read gate was not reached')),12000);arrived=()=>{clearTimeout(timeout);r()}}),held=new Promise(r=>unblock=r),done=new Promise(r=>fulfilled=r);
 const handler=async route=>{
  await ready;const response=await route.fetch();arrived();await held;
  await route.fulfill({response});fulfilled();
 };
 return{hit,release:async()=>{unblock();await done},fetchNow,handler,install:()=>p.route('**/api/progress?since=*',handler),remove:()=>p.unroute('**/api/progress?since=*',handler)};
}
try{
 assert.equal((await (await fetch(base+'/healthz')).json()).version,'1.16.1');
 const a=await device('register'),b=await device('login',username,true),other=await device('register',username+'_other');
 const bWrites=[];b.p.on('request',r=>{if(r.url().includes('/api/progress')&&r.method()==='PUT')bWrites.push(r)});
 await a.p.locator('[data-world="B"]').click();await a.p.locator('.mission-card [data-start]').click();await a.p.locator('[data-action="help"]').click();await saved(a.p);
 const first=await cloud(a.c);await sameAttempt(b.p,first.state.active);assert(await b.p.locator('.lab-frame').isVisible());
 assert.equal(await b.p.evaluate(()=>window.__syncProbe),'no-navigation');assert.equal(bWrites.length,0);
 await b.p.waitForTimeout(3500);assert.equal((await cloud(a.c)).revision,first.revision,'remote application must not echo a PUT');
 passed('automatic upload and already-open mobile receive without reload or echo');

 await b.p.locator('[data-action="lab-next"]').click();await saved(b.p);await sameAttempt(a.p,(await cloud(b.c)).state.active);
 assert.equal(await a.p.evaluate(()=>window.__syncProbe),'no-navigation');
 passed('bidirectional current question and laboratory step');

 // Reading a textbook must not be interrupted; defer state and revision together.
 await a.p.locator('.mission-aside [data-book]').click();
 await saved(a.p);
 // Opening theory records help usage in the learning rules. Let that revision
 // reach the other device before creating the next independent action.
 const referenceRevision=(await cloud(a.c)).revision;
 await b.p.waitForRequest(r=>r.url().endsWith('/api/progress?since='+referenceRevision),{timeout:12000});
 const beforeBook=await a.p.evaluate(()=>QuestGame.getState().active);
 await b.p.locator('[data-action="lab-next"]').click();await saved(b.p);
 await a.p.waitForFunction(()=>document.querySelector('#sync-status').textContent.includes('Доступен прогресс'));
 assert.deepEqual(await a.p.evaluate(()=>QuestGame.getState().active),beforeBook);assert(await a.p.locator('#dialog').isVisible());
 await a.p.locator('#dialog [data-action="close"]').click();await sameAttempt(a.p,(await cloud(b.c)).state.active);
 passed('textbook remains open; remote update applies on close');

 // Offline changes from the same revision on both devices must conflict.
 await b.c.setOffline(true);await b.p.locator('[data-action="lab-prev"]').click();
 await a.p.locator('[data-action="lab-prev"]').click();await saved(a.p);
 await b.p.waitForTimeout(900);assert(await b.p.evaluate(()=>!!localStorage.getItem(QuestAccount.storageKey+':pending')));
 await b.c.setOffline(false);await b.p.waitForSelector('#conflict-server');
 assert.equal(await b.p.evaluate(()=>QuestGame.getState().active.step),beforeBook.step);
 await b.p.locator('#conflict-server').click();await b.p.waitForSelector('#main');await sameAttempt(b.p,(await cloud(a.c)).state.active);
 passed('offline local copy and explicit concurrent-edit conflict');

 // A delayed read from before a local edit must not replace that edit, even
 // if the subsequent PUT already succeeded by the time the GET returns.
 const gate=gateReads(b.p);await gate.install();await tick(b.p);await gate.hit;
 await b.p.locator('[data-action="lab-prev"]').click();await saved(b.p);
 const afterEdit=await cloud(b.c);await gate.release();await gate.remove();await b.p.waitForTimeout(300);
 assert.deepEqual(await b.p.evaluate(()=>QuestGame.getState().active),afterEdit.state.active);
 await sameAttempt(a.p,afterEdit.state.active);passed('late GET cannot roll back a successful local write');

 // Receive after reconnect with no local writes; no reload needed.
 await b.c.setOffline(true);await a.p.locator('[data-action="lab-next"]').click();await saved(a.p);
 await b.c.setOffline(false);await sameAttempt(b.p,(await cloud(a.c)).state.active);
 passed('automatic reconnect receive');

 // Receive while a local edit is still debounced: keep its old revision so
 // CAS catches the conflict instead of silently writing stale state on top.
 const gate2=gateReads(b.p,true);await gate2.install();
 await a.p.locator('[data-action="lab-next"]').click();await saved(a.p);
 gate2.fetchNow();await tick(b.p);await gate2.hit;
 const localBefore=await b.p.evaluate(()=>QuestGame.getState().active);
 await b.p.locator('[data-action="lab-prev"]').click();await gate2.release();await gate2.remove();
 await b.p.waitForSelector('#conflict-server');assert.equal(await b.p.evaluate(()=>QuestGame.getState().active.step),Math.max(0,localBefore.step-1));
 await b.p.locator('#conflict-server').click();await b.p.waitForSelector('#main');await sameAttempt(b.p,(await cloud(a.c)).state.active);
 passed('remote read racing pending edits preserves both copies');

 // A failed manual read must never claim successful cloud synchronization.
 await b.p.route('**/api/progress?since=*',r=>r.abort());await b.p.locator('.sidebar-trigger').click();await b.p.locator('#account-button').click();await b.p.locator('#sync-now').click();
 await b.p.waitForFunction(()=>document.querySelector('#account-error').textContent.includes('пока не завершена'));
 assert.equal(await b.p.locator('#sync-status').getAttribute('data-state'),'error');
 await b.p.unroute('**/api/progress?since=*');await b.p.locator('#account-close').click();await tick(b.p);await saved(b.p);
 passed('failed read is not reported as synced');

 assert.equal((await cloud(other.c)).revision,0);assert.equal(await other.p.evaluate(()=>QuestGame.getState().active),null);
 // The browser context has a shared cookie, just like two tabs on one device.
 await auth(b.c,'login',username+'_other');
 await b.p.locator('[data-action="lab-prev"]').click();await b.p.waitForSelector('#expired-export');
 assert.equal((await cloud(other.c)).revision,0);assert(await b.p.evaluate(()=>!!localStorage.getItem(QuestAccount.storageKey+':pending')));
 passed('account switch cannot contaminate another user; pending copy retained');

 const recover=await a.c.request.post(base+'/api/recover',{headers:{Origin:new URL(base).origin},data:{username,password,recoveryCode:a.registered.recoveryCode}});assert.equal(recover.status(),200);
 // This new context is revoked without making any local edit.
 const revoked=await device();
 const logout=await revoked.c.request.post(base+'/api/logout',{headers:{Origin:new URL(base).origin},data:{}});assert.equal(logout.status(),200);
 await revoked.p.waitForSelector('#expired-export');passed('background poll detects revoked sessions without a click');
 assert.equal(await a.p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 await a.p.screenshot({path:dir+'/sync-desktop.png',fullPage:true});
 assert.deepEqual(errors,[]);
 const report={passed:true,url:base,testAccount:username,cases,errors};writeFileSync(dir+'/sync-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}catch(err){
 for(const c of browser.contexts())for(const p of c.pages())console.error(await p.evaluate(()=>({status:document.querySelector('#sync-status')?.textContent,active:window.QuestGame?.getState().active,dialog:document.querySelector('#dialog')?.open,visibility:document.visibilityState})).catch(()=>({closed:true})));
 throw err;
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
