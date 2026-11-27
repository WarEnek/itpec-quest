// Start before deployment. Credentials stay in this process; only a synthetic account is touched.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
const base=process.env.QUEST_LIVE_URL;if(!base?.startsWith('https://'))throw Error('Use the actual HTTPS URL from Ardor.');
const targetVersion=process.env.QUEST_TARGET_VERSION||'1.1.0';
const before=await fetch(new URL('/healthz',base)).then(r=>r.json());assert.notEqual(before.version,targetVersion,'start before the update');
const dir=mkdtempSync('/tmp/itpec-quest-live-motion-'),username='motion_'+Date.now().toString(36),password=randomBytes(24).toString('base64url');
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage']});const errors=[];
try{
 const c=await browser.newContext({viewport:{width:1280,height:960},reducedMotion:'no-preference'}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 const registered=await c.request.post(new URL('/api/register',base).href,{headers:{Origin:new URL(base).origin},data:{username,password}});assert.equal(registered.status(),201);
 await p.goto(new URL('/play',base).href);await p.waitForSelector('.world-map');await p.locator('[data-world="B"]').click();await p.locator('.mission-card [data-start]').click();
 const passedId=await p.evaluate(()=>QuestGame.getState().active.qid);
 for(const phase of ['original','method','transfer','proof']){
  const choice=await p.evaluate(()=>{const a=QuestGame.getState().active,q=COURSE.questions.find(q=>q.id===a.qid),rng=ChallengeKit.rng(a.seed+37),t=ChallengeKit.transfer(q,COURSE,a.seed,'',a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'),check=a.phase==='original'?ChallengeKit.original(q,rng):a.phase==='method'?ChallengeKit.evidence(q,rng,a.exerciseFormat==='practice-v2'?'practice':a.exerciseFormat==='exam-v1'?'exam':'legacy'):a.phase==='proof'?t.proof:t;return check.choices.find(c=>c.correct).id});
  assert.equal(await p.evaluate(()=>QuestGame.getState().active.phase),phase);await p.locator(`[data-pick="${choice}"]`).click();await p.locator('[data-action="submit"]').click();
 }
 await p.locator('.result [data-action="next"]').click();await p.locator('[data-action="help"]').click();
 await p.locator('[data-action="lab-next"]').click();await p.locator('[data-action="lab-next"]').click();
 await p.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
 const saved=await p.evaluate(()=>fetch('/api/progress').then(r=>r.json()));assert.equal(saved.state.active.phase,'teach');assert.equal(saved.state.active.step,2);assert.equal(saved.state.records[passedId].stage,1);assert.equal(saved.state.xp,40);console.log(JSON.stringify({phase:'prepared-before-deploy',version:before.version,revision:saved.revision,testAccount:username,passed:passedId,xp:saved.state.xp}));
 let ready=false;for(let i=0;i<Number(process.env.QUEST_DEPLOY_WAIT_ATTEMPTS||120);i++){try{const h=await fetch(new URL('/healthz',base),{signal:AbortSignal.timeout(5000)}).then(r=>r.json());if(h.version===targetVersion){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,5000))}assert(ready,'deployment did not become ready within the configured wait');
 // Existing cookie remains valid after the release, and no progress revision was reset.
 await p.reload();await p.waitForSelector('.lab-frame');assert.equal(await p.evaluate(()=>QuestGame.getState().active.qid),saved.state.active.qid);assert.equal(await p.evaluate(()=>gsap.version),'3.14.2');assert.equal(await p.locator('.companion p,.kbd-tip,.aside-log').count(),0);
 const resumed=await p.evaluate(()=>fetch('/api/progress').then(r=>r.json()));assert.equal(resumed.revision,saved.revision);assert.deepEqual(resumed.state.active,saved.state.active);assert.deepEqual(resumed.state.records,saved.state.records);assert.equal(resumed.state.xp,saved.state.xp);
 await p.evaluate(()=>{window.hiddenSurfaces=[];const render=QuestMotion.render;QuestMotion.render=s=>{render(s);for(const el of document.querySelectorAll('.map-heading,.map-panel,.mission-card,.lesson-heading,.steps-bar,.question-body,.lab-frame,.lab-frame>*'))if(Number(getComputedStyle(el).opacity)<.999)hiddenSurfaces.push(el.className||el.tagName)}});
 await p.locator('[data-action="lab-next"]').click();
 await p.locator('[data-nav="map"]').first().click();await p.waitForTimeout(700);assert.equal(await p.locator('.map-heading h1').textContent(),'Твой архипелаг');assert.equal(await p.locator('.principle-strip,.mentor-card').count(),0);assert.equal(await p.locator('html').getAttribute('data-quest-motion'),'on');await p.screenshot({path:dir+'/live-desktop.png',fullPage:true});
 const second=await browser.newContext({viewport:{width:375,height:850},reducedMotion:'reduce'}),mobile=await second.newPage();mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(base);await mobile.locator('#username').fill(username);await mobile.locator('#password').fill(password);await mobile.locator('#auth-submit').click();await mobile.waitForSelector('.lab-frame');assert.equal(await mobile.evaluate(()=>QuestGame.getState().active.qid),saved.state.active.qid);assert.equal(await mobile.locator('html').getAttribute('data-quest-motion'),'off');assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await mobile.screenshot({path:dir+'/live-mobile.png',fullPage:true});
 assert.deepEqual(await p.evaluate(()=>hiddenSurfaces),[]);assert.deepEqual(errors,[]);const report={passed:true,before:before.version,after:targetVersion,testAccount:username,persistedRevision:saved.revision,checks:['same account and active task survive deployment','existing session remains valid','GSAP served locally','no page or laboratory entrance fade','cleaner map and lab','second device login','reduced motion','mobile layout'],errors};writeFileSync(dir+'/live-motion-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,evidence:dir}));
}finally{await browser.close()}
