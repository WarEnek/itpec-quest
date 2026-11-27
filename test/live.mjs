import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {writeFileSync,mkdtempSync} from 'node:fs';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
const base=process.env.QUEST_LIVE_URL;
if(!base?.startsWith('https://'))throw Error('Set QUEST_LIVE_URL to the actual HTTPS address returned by Ardor.');
const dir=mkdtempSync('/tmp/itpec-quest-live-');
const response=await fetch(new URL('/healthz',base));assert.equal(response.status,200);assert.equal((await response.json()).app,'itpec-quest');
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const name='smoke_'+Date.now().toString(36),password=randomBytes(24).toString('base64url'),errors=[];
try{
 const first=await browser.newContext({viewport:{width:1280,height:960},reducedMotion:'reduce'}),page=await first.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.locator('#register-tab').click();await page.locator('#username').fill(name);await page.locator('#password').fill(password);await page.locator('#auth-submit').click();await page.waitForSelector('#recovery-result:not([hidden])');assert((await page.locator('#new-recovery-code').textContent()).length>40);await page.locator('#saved-code').check();await page.locator('#enter-game').click();await page.waitForSelector('.world-map');
 assert.equal(await page.evaluate(()=>COURSE.questions.length),400);
 const cookie=(await first.cookies()).find(c=>c.name==='__Host-itpec_quest_session');assert(cookie?.secure);assert(cookie?.httpOnly);assert.equal(cookie.sameSite,'Lax');
 await page.locator('[data-world="B"]').click();await page.locator('.mission-card [data-start]').click();await page.locator('[data-action="help"]').click();await page.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 const saved=await page.evaluate(()=>fetch('/api/progress').then(r=>r.json()));assert.equal(saved.state.world,'B');assert.equal(saved.state.active.phase,'teach');assert(saved.revision>0);
 const second=await browser.newContext({viewport:{width:375,height:844},reducedMotion:'reduce'}),mobile=await second.newPage();mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(base);await mobile.locator('#username').fill(name);await mobile.locator('#password').fill(password);await mobile.locator('#auth-submit').click();await mobile.waitForSelector('.lab-frame');assert.equal(await mobile.evaluate(()=>QuestGame.getState().active.qid),saved.state.active.qid);
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 await mobile.screenshot({path:dir+'/live-mobile.png',fullPage:true});
 const anonymous=await browser.newContext();const denial=await anonymous.request.get(new URL('/api/progress',base).href);assert.equal(denial.status(),401);
 await page.locator('#account-button').click();await page.locator('#account-logout').click();await page.waitForSelector('#auth-form');assert.deepEqual(errors,[]);
 const report={passed:true,url:base,testAccount:name,checks:['HTTPS health','registration without verification','secure HttpOnly host-only cookie','400 questions','cloud save of Subject B laboratory','separate-device login and task resume','unauthenticated denial','logout','mobile layout'],errors};writeFileSync(dir+'/live-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close()}
