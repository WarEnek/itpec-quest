import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {cleanProgress} from '../server.mjs';
const root=new URL('../',import.meta.url),files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(f=>/^lessons-.+\.js$/.test(f)).sort().map(f=>'integration/'+f)];
function load(old=false){
 const ctx=vm.createContext({});
 for(const file of files){if(old&&(file.includes('/lessons-z-')||file.includes('/lessons-zz-')))continue;vm.runInContext(fs.readFileSync(new URL(old?'test/baselines/118c65b/'+file:file,root),'utf8'),ctx)}
 const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));ctx.QuestLessons.enrich(course);ctx.QuestLessons.install();return{ctx,course};
}
const {ctx,course}=load(),plain=x=>JSON.parse(JSON.stringify(x));
const assessed=t=>plain({title:t.title,prompt:t.prompt,code:t.code,choices:t.choices,signature:t.signature,origin:t.origin,role:t.role,family:t.family});
test('all legacy B generated conditions, option IDs, ordering and keys match the live 1.6.1 baseline',()=>{
 const previous=load(true);
 for(const q of course.questions.filter(q=>q.world==='B'))for(const seed of [1,345923,817623,4294967295])for(const role of ['method','transfer','proof']){
  const before=previous.ctx.QuestLessons.exercise(previous.course.questions.find(v=>v.id===q.id),seed,role),now=ctx.QuestLessons.exercise(q,seed,role,'legacy');
  assert.deepEqual(assessed(now),assessed(before),q.id+' '+role+' saved selection changed');
 }
});
test('all100 B originals and all A generated tasks remain unchanged',()=>{
 const previous=load(true);
 for(const q of course.questions){
  const old=previous.course.questions.find(v=>v.id===q.id);assert.equal(q.text,old.text);assert.equal(q.answer,old.answer);assert.equal(JSON.stringify(q.options),JSON.stringify(old.options));
  if(q.world==='A')for(const role of ['method','transfer','proof'])assert.deepEqual(assessed(ctx.QuestLessons.exercise(q,345923,role)),assessed(previous.ctx.QuestLessons.exercise(old,345923,role)));
 }
});
test('backend preserves exam-v1 flag, selected ID, seed and mastery without promoting a legacy attempt',()=>{
 const raw={version:1,contentVersion:2,world:'B',chapter:'B-pseudo',records:{'B-2024S-2':{stage:1}},settings:{},history:[],active:{qid:'B-2024S-3',seed:345923,phase:'proof',lessonVersion:2,pick:'o3',exerciseFormat:'exam-v1'}};
 const modern=cleanProgress(raw);assert.equal(modern.active.exerciseFormat,'exam-v1');assert.equal(modern.active.pick,'o3');assert.equal(modern.active.seed,345923);assert.equal(modern.contentVersion,2);assert.equal(modern.xp,40);
 const legacy=structuredClone(raw);delete legacy.active.exerciseFormat;
 assert.equal(cleanProgress(legacy).active.exerciseFormat,undefined);assert.equal(cleanProgress(legacy).active.pick,'o3');
 const a=structuredClone(raw);a.active.qid='A-2024S-3';assert.equal(cleanProgress(a).active.exerciseFormat,undefined);
});
