import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),ctx=vm.createContext({});
for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n)])vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx,{filename:file});
const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));ctx.QuestLessons.enrich(course);ctx.QuestLessons.install();
const L=ctx.QuestLessons,K=ctx.ChallengeKit,B=course.questions.filter(q=>q.world==='B');
test('all100 B origins have exam-faithful practice, preserving program-completion versus output type',()=>{
 assert.equal(B.length,100);
 for(const q of B){
  assert.equal(typeof L.entries.get(q.id).examGenerate,'function',q.id+' missing exam generator');
  const instruction=q.text.slice(0,300).replace(/\s+/g,' '),codeCompletion=/in the program/.test(instruction);
  for(const role of ['method','transfer','proof'])for(const seed of [1,2,3,37,817623,4294967295]){
   const task=L.exercise(q,seed,role);
   assert.equal(task.format,'exam',q.id);assert.equal(task.origin,q.id);assert.equal(task.role,role);assert.equal(task.seed,seed);
   assert(task.choices.length>=4&&task.choices.length<=9,q.id+' exam-sized group');
   assert.equal(task.choices.filter(c=>c.correct).length,1);assert.equal(new Set(task.choices.map(c=>c.id)).size,task.choices.length);
   assert.equal(new Set(task.choices.map(c=>c.text.replace(/\s+/g,' ').trim())).size,task.choices.length,q.id+' duplicated answer');
   assert(task.steps.length>=8,q.id+' concrete worked steps plus existing guide');
   assert(task.steps.some(s=>s.table&&s.table.rows.length>=2),q.id+' needs concrete trace or comparison table');
   if(q.number<=16){assert(task.code?.trim().length>=80,q.id+' missing substantive code');assert(!task.code.includes('\\n'),q.id+' escaped instead of actual newlines')}
   if(codeCompletion)assert(/___/.test(task.code||''),q.id+' simplified into an output question');
   assert.notEqual(task.prompt,q.text,q.id+' copied original rather than parallel task');
   for(const step of task.steps)if(step.table){assert(step.table.rows.length<=16,q.id+' table too large');for(const row of step.table.rows)assert.equal(row.length,step.table.columns.length,q.id+' table width')}
  }
 }
});
test('B exam practice varies inputs and every attempt has three independent seeded checks',()=>{
 for(const q of B){
  const signatures=new Set();
  for(let i=1;i<=40;i++){
   const seed=Math.imul(i,2654435761)>>>0||1,method=K.evidence(q,K.rng(seed+37)),transfer=K.transfer(q,course,seed);
   assert.equal(new Set([method.signature,transfer.signature,transfer.proof.signature]).size,3,q.id+' repeated lesson check');
   assert.equal(JSON.stringify(transfer),JSON.stringify(K.transfer(q,course,seed)),q.id+' rerender unstable');
   signatures.add(transfer.signature);
  }
  assert(signatures.size>=3,q.id+' no independent variation');
 }
});
