import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {chromium} from '/root/workspace/blob-pop/node_modules/playwright/index.mjs';
import {createQuestServer} from '../server.mjs';

const dir=mkdtempSync('/tmp/quest-theme-'),server=process.env.QUEST_LIVE_URL?null:createQuestServer({dataDir:dir,secure:false,rateLimits:false});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=(process.env.QUEST_LIVE_URL||'http://127.0.0.1:'+server.address().port).replace(/\/$/,''),origin=new URL(base).origin;
const browser=await chromium.launch({headless:true,executablePath:'/root/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',env:{...process.env,TMPDIR:dir,XDG_CONFIG_HOME:dir+'/config',XDG_CACHE_HOME:dir+'/cache'},args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[],cases=[];
const pass=name=>{cases.push(name);console.log('PASS '+name)};
try{
 const context=await browser.newContext({viewport:{width:1440,height:1040},colorScheme:'dark',reducedMotion:'reduce'}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 // Record the root theme at DOMContentLoaded, before account/course boot.
 await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{window.__firstTheme={theme:document.documentElement.dataset.theme,bg:getComputedStyle(document.documentElement).backgroundColor}}));
 await page.goto(base+'/');assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
 assert.equal(await page.evaluate(()=>window.__firstTheme.bg),'rgb(5, 9, 8)');
 await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await page.locator('[data-theme-toggle]').click();assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
 await page.emulateMedia({colorScheme:'dark'});await page.emulateMedia({colorScheme:'light'});assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
 await page.reload();assert.equal(await page.evaluate(()=>window.__firstTheme.theme),'dark');
 await page.screenshot({path:dir+'/entry-dark.png',fullPage:true});pass('system default, explicit override and persisted early dark paint without entrance animation');

 const register=await context.request.post(base+'/api/register',{headers:{Origin:origin},data:{username:'theme_'+Date.now().toString(36),password:randomBytes(24).toString('base64url')}});assert.equal(register.status(),201);
 await page.goto(base+'/play');await page.waitForSelector('#main');await page.waitForSelector('#boot-screen',{state:'hidden'});
 const cloud=async()=>{const r=await context.request.get(base+'/api/progress');assert.equal(r.status(),200);return r.json()};
 const before=await cloud();await page.locator('.account-bar [data-theme-toggle]').click();await page.locator('.account-bar [data-theme-toggle]').click();
 await page.waitForTimeout(1000);const after=await cloud();assert.deepEqual(after,before,'theme switch must not award progress or write a revision');
 const second=await context.newPage();await second.goto(base+'/play');await second.waitForSelector('#main');
 await second.locator('.account-bar [data-theme-toggle]').click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await second.locator('.account-bar [data-theme-toggle]').click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');await second.close();
 await page.screenshot({path:dir+'/map-dark.png',fullPage:true});
 pass('toggle is account-independent, changes no progress, and updates open tabs');

 async function surfaces(selectors){
  const report=await page.evaluate(selectors=>{
   const values=c=>c.match(/[\d.]+/g).map(Number),lum=c=>{const rgb=values(c).slice(0,3).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};
   return selectors.flatMap(selector=>[...document.querySelectorAll(selector)].filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height).map(e=>{
    const style=getComputedStyle(e);let node=e,bg;
    while(node){bg=getComputedStyle(node).backgroundColor;if((values(bg)[3]??1)>0)break;node=node.parentElement}
    const a=lum(style.color),b=lum(bg||'rgb(5,9,8)');return{selector,text:e.textContent.slice(0,50),fg:style.color,bg,contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),light:b};
   }));
  },selectors);
  for(const row of report){assert(row.contrast>=4.5,'text contrast '+JSON.stringify(row));assert(row.light<.15,'unintended bright surface '+JSON.stringify(row))}
  return report;
 }
 await surfaces(['.module-row','.module-row .module-status','.module-counts b','.module-mode-hint','.module-remaining','.mission-card','.world-switch button','.study-mode button']);
 await page.locator('#account-button').click();await surfaces(['.account-summary','.account-dialog p','.account-dialog .quest-secondary']);await page.locator('#account-close').click();
 await page.locator('[data-nav="journal"]').first().click();await surfaces(['.stat','.question-node']);
 await page.locator('[data-nav="library"]').first().click();await surfaces(['.library-item','.library-item small']);
 pass('map, account, journal and library dark surfaces and readable contrast');

 async function question(id){
  await page.waitForFunction(()=>document.querySelector('#sync-status').textContent==='Сохранено в аккаунте');
  const snapshot=await cloud(),q=await page.evaluate(id=>COURSE.questions.find(q=>q.id===id),id);
  snapshot.state.active={qid:id,seed:932891,lessonVersion:2,exerciseFormat:'practice-v2',phase:'original',pick:null,review:false,reviewFailed:false,helped:false,teachFrom:'original',step:0,mistake:false};snapshot.state.chapter=q.chapter;snapshot.state.world=q.world;
  const put=await context.request.put(base+'/api/progress',{headers:{Origin:origin},data:{revision:snapshot.revision,state:snapshot.state}});assert.equal(put.status(),200);
  await page.reload();await page.waitForSelector('.question-card');await page.waitForSelector('#boot-screen',{state:'hidden'});
 }
 const mux=await page.evaluate(()=>COURSE.questions.find(q=>q.title.includes('Мультиплексор')).id);
 await question(mux);await surfaces(['.question-card','.choice','.choice .key','.question-footer','.steps-bar .stage']);
 await page.locator('[data-pick]').first().click();await surfaces(['.choice.selected','.choice.selected .key']);
 await page.locator('[data-action="help"]').click();await page.waitForSelector('.mux-visual');
 await surfaces(['.lab-frame','.visual-readout','.visual-heading','.mux-pairs button','.mux-inputs button','.mux-match']);
 const wire=await page.locator('.mux-visual .mux-wire').first().evaluate(e=>getComputedStyle(e).stroke);assert.notEqual(wire,'rgb(70, 88, 77)');
 await page.screenshot({path:dir+'/mux-dark.png',fullPage:true});
 const step=await page.evaluate(()=>QuestGame.getState().active.step);await page.locator('[data-viz="mux-bit"]').first().click();assert.equal(await page.evaluate(()=>QuestGame.getState().active.step),step);
 await page.locator('.mission-aside [data-book]').click();await surfaces(['.modal-content','.modal-head']);await page.locator('#dialog [data-action="close"]').click();
 pass('selected answers, exact MUX circuits, interactive wires and textbooks remain readable');

 await page.evaluate(()=>{document.activeElement?.blur()});await page.keyboard.press('o');
 const photo=await page.locator('.original-sheets img').first().evaluate(async img=>{await img.decode();return{src:img.src,filter:getComputedStyle(img).filter}});assert.equal(photo.filter,'none');
 await surfaces(['.original-viewer','.original-head','.original-tools button']);
 const popupPromise=context.waitForEvent('page');await page.locator('[data-original-action="detach"]').click();const popup=await popupPromise;await popup.waitForSelector('.original-sheets img');
 assert.equal(await popup.evaluate(()=>document.documentElement.dataset.theme),'dark');await popup.locator('[data-theme-toggle]').click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await popup.locator('[data-theme-toggle]').click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');await popup.reload();await popup.waitForSelector('.original-sheets img');
 assert.equal(await popup.locator('.original-sheets img').first().getAttribute('src'),photo.src);await popup.screenshot({path:dir+'/original-dark.png',fullPage:true});await popup.close();
 pass('original photos are not inverted; detached viewer persists and shares theme');

 await question('B-2024S-1');await surfaces(['.question-card','.question-code','.choice']);await page.locator('[data-action="help"]').click();await surfaces(['.lab-frame','.original-text','.explanation-table th']);
 await page.screenshot({path:dir+'/b-code-dark.png',fullPage:true});
 for(const width of [320,375,768,1440]){await page.setViewportSize({width,height:950});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'overflow '+width)}
 await page.setViewportSize({width:375,height:950});await page.screenshot({path:dir+'/b-dark-mobile.png',fullPage:true});pass('B code/trace dark mode and 320-1440px layouts');
 assert.deepEqual(errors,[]);writeFileSync(dir+'/report.json',JSON.stringify({passed:true,live:!!process.env.QUEST_LIVE_URL,cases,errors},null,2));console.log(JSON.stringify({passed:true,evidence:dir,cases}));
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
