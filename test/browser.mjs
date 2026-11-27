import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'itpec-quest-browser-'));
const out=process.env.QUEST_TEST_OUTPUT||path.join(dir,'evidence');mkdirSync(out,{recursive:true});
const server=createQuestServer({dataDir:dir,secure:false,rateLimits:false});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];let recovery;
async function device(){const c=await browser.newContext({viewport:{width:1440,height:1040},reducedMotion:'reduce'});await c.route('https://fonts.googleapis.com/**',r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return{c,p};}
async function login(p,name='browser_user',password='Browser-password-42'){await p.goto(base);await p.locator('#username').fill(name);await p.locator('#password').fill(password);await p.locator('#auth-submit').click();await p.waitForSelector('#main');}
async function settled(p){await p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');}
async function cloud(p){return p.evaluate(()=>fetch('/api/progress').then(r=>r.json()))}
async function choose(p,correct=true){const id=await p.evaluate(correct=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),r=ChallengeKit.rng(a.seed+37);const check=a.phase==='original'?ChallengeKit.original(q,r):a.phase==='method'?ChallengeKit.evidence(q,r,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='transfer'?ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy').proof;return check.choices.find(o=>o.correct===correct).id},correct);await p.locator(`[data-pick="${id}"]`).click();await p.locator('[data-action="submit"]').click();}
try{
 const a=await device();await a.p.goto(base);
 for(const width of [320,375,768,1440]){await a.p.setViewportSize({width,height:1000});assert.equal(await a.p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'entry overflow '+width)}
 await a.p.screenshot({path:path.join(out,'entry-desktop.png'),fullPage:true});
 await a.p.locator('#register-tab').click();await a.p.locator('#username').fill('browser_user');await a.p.locator('#password').fill('Browser-password-42');await a.p.locator('#auth-submit').click();await a.p.waitForSelector('#recovery-result:not([hidden])');recovery=await a.p.locator('#new-recovery-code').textContent();assert(recovery.length>40);
 await a.p.locator('#saved-code').check();await a.p.locator('#enter-game').click();await a.p.waitForSelector('.world-map');assert.equal(await a.p.locator('.map-node').count(),15);
 await a.p.locator('.mission-card [data-start]').click();await choose(a.p,false);await settled(a.p);assert(await a.p.locator('.lab-frame').isVisible());assert.equal((await cloud(a.p)).state.active.phase,'teach');
 const b=await device();await login(b.p);assert(await b.p.locator('.lab-frame').isVisible());assert.deepEqual((await cloud(a.p)).state.active,(await b.p.evaluate(()=>QuestGame.getState())).active);
 // Two real browser contexts updating one revision must never silently overwrite each other.
 await b.c.setOffline(true);
 await a.p.locator('[data-action="lab-next"]').click();await settled(a.p);
 await b.p.locator('[data-action="lab-next"]').click();await b.c.setOffline(false);await b.p.waitForSelector('#conflict-server');assert(await b.p.locator('#account-dialog').isVisible());await b.p.locator('#conflict-server').click();await b.p.waitForSelector('.lab-frame');
 // Finish the original learning loop after an error, then confirm persistence from another device.
 while(await b.p.locator('[data-action="lab-next"]').count())await b.p.locator('[data-action="lab-next"]').click();for(let i=0;i<4;i++)await choose(b.p);await settled(b.p);assert.equal(Object.values((await cloud(b.p)).state.records).filter(r=>r.stage===1).length,1);
 await a.p.reload();await a.p.waitForSelector('.world-map');assert.equal(Object.values(await a.p.evaluate(()=>QuestGame.getState().records)).filter(r=>r.stage===1).length,1);
 await a.c.setOffline(true);await a.p.locator('[data-world="B"]').click();await a.p.waitForTimeout(1000);assert((await a.p.locator('#sync-status').textContent()).includes('устройстве'));await a.c.setOffline(false);await settled(a.p);assert.equal((await cloud(a.p)).state.world,'B');
 for(const width of [320,375,768,1440]){await a.p.setViewportSize({width,height:1000});assert.equal(await a.p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'game overflow '+width)}
 await a.p.setViewportSize({width:375,height:900});await a.p.screenshot({path:path.join(out,'game-mobile.png'),fullPage:true});
 const other=await device();await other.p.goto(base);await other.p.locator('#register-tab').click();await other.p.locator('#username').fill('second_user');await other.p.locator('#password').fill('Other-password-42');await other.p.locator('#auth-submit').click();await other.p.waitForSelector('#recovery-result:not([hidden])');await other.p.locator('#saved-code').check();await other.p.locator('#enter-game').click();await other.p.waitForSelector('.world-map');assert.equal((await cloud(other.p)).state.xp,0);
 await a.p.locator('#account-button').click();await a.p.locator('#account-logout').click();await a.p.waitForURL(base+'/');assert.equal(await a.p.locator('#auth-form').count(),1);
 await a.p.locator('#recover-toggle').click();await a.p.locator('#username').fill('browser_user');await a.p.locator('#recovery-code').fill(recovery);await a.p.locator('#password').fill('New-browser-password-42');await a.p.locator('#auth-submit').click();await a.p.waitForSelector('#recovery-result:not([hidden])');assert.notEqual(await a.p.locator('#new-recovery-code').textContent(),recovery);await a.p.locator('#saved-code').check();await a.p.locator('#enter-game').click();await a.p.waitForSelector('.world-map');assert.equal((await cloud(a.p)).state.world,'B');
 await b.p.waitForSelector('#expired-export');assert((await b.p.locator('#account-title').textContent()).includes('Сессия завершилась'));
 assert.deepEqual(errors,[]);const report={passed:true,cases:['registration without email','recovery code','original error and lab','cross-device resume','conflict protects progress','full learning loop','offline replay','account isolation','logout','password recovery and session revocation','320-1440px'],errors};writeFileSync(path.join(out,'browser-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:out}));
}finally{await browser.close();await new Promise(r=>server.close(r));if(!process.env.QUEST_TEST_OUTPUT)console.log('Temporary evidence: '+out);/* evidence retained until handoff */}
