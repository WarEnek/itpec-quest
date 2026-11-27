import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {cleanProgress} from '../server.mjs';
import '../integration/route.js';
const C=JSON.parse(fs.readFileSync(new URL('../vendor/data.json',import.meta.url))),E=globalThis.GameEngine,R=globalThis.QuestRoute;
test('island statuses distinguish new, in-progress, passed and mastered; visiting does not earn progress',()=>{
 const s=E.fresh(),qs=C.questions.filter(q=>q.chapter==='A-basis'),before=JSON.stringify(s);
 assert.equal(R.status(s,C.questions,'A-basis').state,'new');assert.equal(JSON.stringify(s),before);
 E.credit(s,qs[0].id,'first');assert.equal(R.status(s,C.questions,'A-basis').state,'started');
 for(const q of qs.slice(1))E.credit(s,q.id,'rest');let st=R.status(s,C.questions,'A-basis');
 assert.equal(st.state,'passed');assert.equal(st.label,'Пройден');assert.equal(st.remaining,0);assert.equal(st.mastered,0);
 for(const q of qs){s.records[q.id].stage=2;}st=R.status(s,C.questions,'A-basis');assert.equal(st.state,'mastered');assert.equal(st.label,'Закреплён');assert.equal(st.mastered,qs.length);
});
test('free mode stays in any chosen A or B module; route mode retains existing order',()=>{
 for(const world of ['A','B'])for(const c of C.chapters.filter(c=>c.world===world&&c.count)){
  const s=E.fresh();s.world=world;s.chapter=c.id;s.settings.studyMode='free';
  const qs=C.questions.filter(q=>q.chapter===c.id),seen=new Set();
  for(const q of qs){const next=R.learn(s,C.questions,C.chapters);assert.equal(next.id,q.id);assert.equal(next.chapter,c.id);seen.add(next.id);E.credit(s,next.id,'one');}
  assert.equal(seen.size,qs.length);assert.equal(R.learn(s,C.questions,C.chapters),null,'free mode must not advance to another module');
  s.settings.studyMode='route';assert(R.learn(s,C.questions,C.chapters));assert.notEqual(R.learn(s,C.questions,C.chapters).chapter,c.id);
 }
});
test('mode is safely account-backed without changing active answers, XP or progress rules',()=>{
 const raw={...E.fresh(),contentVersion:2,settings:{studyMode:'free',sound:true,motion:false},active:{qid:'B-2024S-1',seed:45,lessonVersion:2,exerciseFormat:'exam-v1',phase:'transfer',pick:'o2'},records:{'A-2024S-1':{stage:1,after:[]}}};
 const s=cleanProgress(raw);assert.equal(s.settings.studyMode,'free');assert.equal(s.settings.sound,true);assert.equal(s.settings.motion,false);assert.equal(s.xp,40);assert.equal(s.active.pick,'o2');assert.equal(s.active.exerciseFormat,'exam-v1');
 assert.equal(cleanProgress({...raw,settings:{studyMode:'garbage'}}).settings.studyMode,'route');assert.equal(cleanProgress({...raw,settings:{}}).settings.studyMode,'route');
});
test('free repeat suggestions also stay in selected module and never fake spacing',()=>{
 const s=E.fresh();s.settings.studyMode='free';s.chapter='A-law';
 const other=C.questions.filter(q=>q.chapter==='A-basis');for(const q of other.slice(0,4))E.credit(s,q.id,'other');
 assert.equal(R.review(s,C.questions),null);
 const q=C.questions.find(q=>q.chapter==='A-law');E.credit(s,q.id,'law');assert.equal(R.review(s,C.questions),null);
 for(const x of other.slice(4,7))E.credit(s,x.id,'after');assert.equal(R.review(s,C.questions).id,q.id);
});
test('map labels, module picker and every module show true passed/mastered counts',()=>{
 const ctx=vm.createContext({window:{},document:{addEventListener(){}},C,QuestRoute:R,GameEngine:E});
 vm.runInContext(fs.readFileSync(new URL('../vendor/art.js',import.meta.url),'utf8'),ctx);
 vm.runInContext(`const R=QuestRoute,E=GameEngine,A=GameArt,icon=A.icon,byId=Object.fromEntries(C.questions.map(q=>[q.id,q])),byChapter=Object.fromEntries(C.chapters.map(c=>[c.id,c])),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let s=E.fresh(),view='map';function chapterList(){return C.chapters.filter(c=>c.world===s.world&&c.count>0)}function selected(){return byChapter[s.chapter]}function stats(c){const p=R.progress(s,C.questions,c.id);return{total:p.total,pending:p.pending,mastered:p.mastered}}`,ctx);
 vm.runInContext(fs.readFileSync(new URL('../integration/progression-ui.js',import.meta.url),'utf8'),ctx);vm.runInContext(fs.readFileSync(new URL('../integration/map-ui.js',import.meta.url),'utf8'),ctx);
 vm.runInContext(`s.settings.studyMode='free';for(const q of C.questions.filter(q=>q.chapter==='A-basis'))E.credit(s,q.id,'x');`,ctx);
 const html=ctx.mapView();assert(html.includes('Пройден'));assert(html.includes('Пройдено <b>15/15</b>'));assert(html.includes('Закреплено <b>0/15</b>'));assert(html.includes('✓ Пройден</text>'));assert(html.includes('data-module-status="passed"'));assert(html.includes('id="module-picker"'));assert(!html.includes('Следующая глава'));assert(html.includes('Повторить вопрос этого модуля'));
});
