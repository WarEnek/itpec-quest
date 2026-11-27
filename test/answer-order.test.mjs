import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
function load(){
 const ctx=vm.createContext({});
 for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(f=>/^lessons-.+\.js$/.test(f)).sort().map(f=>'integration/'+f)])vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx);
 const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));
 ctx.QuestLessons.enrich(course);const original=ctx.ChallengeKit.original;ctx.QuestLessons.install();return{ctx,course,original};
}
const {ctx,course,original}=load(),plain=x=>JSON.parse(JSON.stringify(x));
test('answers are a stable ID-preserving permutation independent of input order and correctness',()=>{
 const options=[{id:'o0',text:'17',correct:true},{id:'o1',text:'19',correct:false},{id:'o2',text:'21',correct:false},{id:'o3',text:'23',correct:false}],before=structuredClone(options);
 for(const seed of [1,2,37,817623,4294967295]){
  const ordered=plain(ctx.QuestChoiceOrder.shuffle(options,seed,'q','method'));
  assert.deepEqual(options,before,'must not mutate source');
  assert.deepEqual(ordered,plain(ctx.QuestChoiceOrder.shuffle([...options].reverse(),seed,'q','method')));
  const differentKey=options.map(o=>({...o,correct:!o.correct}));
  assert.deepEqual(ordered.map(o=>o.id),plain(ctx.QuestChoiceOrder.shuffle(differentKey,seed,'q','method')).map(o=>o.id));
  assert.deepEqual([...ordered].sort((a,b)=>a.id.localeCompare(b.id)),before);
 }
});
test('original answer identity, text, correctness and RNG consumption remain unchanged',()=>{
 for(const q of course.questions){
  const r=ctx.ChallengeKit.rng(817623),oldR=ctx.ChallengeKit.rng(817623),current=ctx.ChallengeKit.original(q,r),old=original(q,oldR);
  assert.deepEqual(plain([...current.choices].sort((a,b)=>a.id.localeCompare(b.id))),plain([...old.choices].sort((a,b)=>a.id.localeCompare(b.id))),q.id);
  assert.equal(r(),oldR(),q.id+' shuffle must not alter generation stream');
 }
});
test('every A+B phase has broadly uniform answer positions across realistic seeds',()=>{
 const groups=new Map();
 for(const q of course.questions)for(let i=1;i<=64;i++){
  const seed=i<=32?i:Math.imul(i,2654435761)>>>0;
  for(const role of ['original','method','transfer','proof']){
   const task=role==='original'?ctx.ChallengeKit.original(q,ctx.ChallengeKit.rng(seed+37)):ctx.QuestLessons.exercise(q,seed,role),n=task.choices.length,key=q.world+':'+role+':'+n;
   const bins=groups.get(key)||Array(n).fill(0);bins[task.choices.findIndex(o=>o.correct)]++;groups.set(key,bins);
  }
 }
 // Some originals have ten choices and only three questions. Allow sampling
 // noise in those small groups, but keep a tight relative bound in large ones.
 for(const [key,bins] of groups){const expected=bins.reduce((a,b)=>a+b,0)/bins.length,limit=Math.max(expected*.12,5*Math.sqrt(expected));for(const bin of bins)assert(Math.abs(bin-expected)<limit,key+' '+bins)}
 console.log('Correct answer positions:',Object.fromEntries(groups));
});
test('same-seed problems and proof checks do not share a predictable answer position',()=>{
 for(const q of course.questions){
  const bins=Array(9).fill(0),orders=new Set();
  for(let i=1;i<=128;i++){const task=ctx.QuestLessons.exercise(q,i,'method');bins[task.choices.findIndex(o=>o.correct)]++;orders.add(task.choices.map(o=>o.id).join(','))}
  assert(bins[0]<64,q.id+' first-option majority');assert(orders.size>=6,q.id+' ordering variation');
 }
});
test('all 113 chapter checks shuffle while retaining their authored answer indices',()=>{
 let count=0;const groups=new Map();
 for(const chapter of course.chapters)for(const [index,q] of (chapter.quizzes||[]).entries()){
  count++;const before=JSON.stringify(q),seen=new Set();
  for(let seed=1;seed<=128;seed++){
   const choices=ctx.QuestChoiceOrder.book(q,chapter.id,index,seed),right=choices.find(o=>o.correct);
   assert.equal(right.id,String(q.answer));assert.equal(right.text,q.options[q.answer]);seen.add(choices.findIndex(o=>o.correct));
   const bins=groups.get(q.options.length)||Array(q.options.length).fill(0);bins[choices.findIndex(o=>o.correct)]++;groups.set(q.options.length,bins);
  }
  assert.equal(seen.size,q.options.length);assert.equal(JSON.stringify(q),before);
 }
 assert.equal(count,113);
 for(const bins of groups.values()){const expected=bins.reduce((a,b)=>a+b,0)/bins.length;for(const n of bins)assert(Math.abs(n-expected)<Math.max(expected*.12,5*Math.sqrt(expected)),'chapter distribution '+bins)}
});
test('new device reconstructs the exact option order and a saved selected ID',()=>{
 const second=load();
 for(const q of course.questions)for(const role of ['method','transfer','proof']){
  const a=ctx.QuestLessons.exercise(q,345923,role),b=second.ctx.QuestLessons.exercise(second.course.questions.find(x=>x.id===q.id),345923,role);
  assert.deepEqual(plain(a.choices),plain(b.choices));
  for(const selected of a.choices)assert.deepEqual(plain(b.choices.find(o=>o.id===selected.id)),plain(selected));
 }
});
