import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url),ctx=vm.createContext({});
const files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n)];
for(const file of files)vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx,{filename:file});
const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));
const {QuestLessons:L,ChallengeKit:K}=ctx;
L.install();
const comparable=value=>String(value).trim().replaceAll('−','-').replaceAll(' ','').replaceAll(',','.');

test('all 400 originals have curated explanations and explicit generators',()=>{
 assert.equal(L.entries.size,400);
 assert.deepEqual([...L.entries.keys()].sort(),course.questions.map(q=>q.id).sort());
 L.enrich(course);
 for(const q of course.questions){
  assert(q.solution.length>=3,q.id+' needs a meaningful stepwise explanation');
  for(const step of q.solution){assert(step.title?.trim());assert(step.text?.trim().length>12,q.id);}
  assert.equal(q.lessonVersion,2);
 }
});

test('400 mechanisms: seeded standalone tasks, grounded solutions, three distinct checks',()=>{
 for(const q of course.questions){
  const variants=new Set();
  for(let i=1;i<=40;i++){
   const seed=(i*2654435761)>>>0||1,method=K.evidence(q,K.rng(seed+37)),transfer=K.transfer(q,course,seed);
   for(const task of [method,transfer,transfer.proof]){
    assert.equal(task.origin,q.id);
    assert.equal(task.kind,'exercise');
    assert(task.prompt.length>20,q.id);
    assert(!task.code?.includes('\\n'),q.id+' code renders literal newline escapes');
    assert(!task.prompt.includes('[ ? ]')&&!task.prompt.includes('Восстанови число'),q.id+' masked explanation');
    assert(task.choices.length>=(task.format==='exam'?4:3)&&task.choices.length<=(task.format==='exam'?9:4),q.id);
    assert.equal(task.choices.filter(c=>c.correct).length,1,q.id);
    assert.equal(new Set(task.choices.map(c=>c.id)).size,task.choices.length,q.id+' repeated option IDs');
    assert.equal(new Set(task.choices.map(c=>comparable(c.text))).size,task.choices.length,q.id+' equivalent displayed choices');
    assert(task.steps.length>=3,q.id+' exercise solution needs at least 3 steps');
    for(const step of task.steps){assert(step.title?.trim(),q.id);assert(step.text?.trim(),q.id);}
    assert(!q.steps.includes(task.prompt),q.id+' copied original explanation');
    assert(!q.steps.includes(task.choices.find(c=>c.correct).text),q.id+' answer is just original explanation');
   }
   assert.equal(new Set([method.signature,transfer.signature,transfer.proof.signature]).size,3,q.id+' repeated check in one attempt');
   const repeat=K.transfer(q,course,seed);
   assert.equal(JSON.stringify(transfer),JSON.stringify(repeat),q.id+' unstable generated task');
   variants.add(transfer.signature);
  }
  assert(variants.size>=3,q.id+' insufficient exercise variation');
 }
});

test('first-chapter arithmetic answers agree with independent calculations',()=>{
 const q=id=>course.questions.find(q=>q.id===id),num=t=>Number(t.choices.find(c=>c.correct).text.replace(',','.'));
 for(let i=1;i<=100;i++){
  const seed=(i*2246822519)>>>0||1;
  for(const [id,base] of [['A-2024S-1',16],['A-2026S-2',8]]){
   const task=L.exercise(q(id),seed),repr=task.prompt.match(/Переведи ([0-9A-F]+\.[0-9A-F]+)/)[1],parts=repr.split('.');
   assert.equal(num(task),parseInt(parts[0],base)+parseInt(parts[1],base)/base);
  }
  const ieee=L.exercise(q('A-2025A-1'),seed),m=ieee.prompt.match(/: ([01]) \| ([01]{8}) \| ([01]{23})/);
  const bits=m[1]+m[2]+m[3],buffer=new ArrayBuffer(4),view=new DataView(buffer);view.setUint32(0,parseInt(bits,2));
  assert.equal(num(ieee),view.getFloat32(0));
  const check=L.exercise(q('A-2026S-18'),seed),data=check.prompt.match(/Данные (\d{4})/)[1],sum=[...data].reduce((v,d,j)=>v+Number(d)*(j+1),0);
  assert.equal(check.choices.find(c=>c.correct).text,data+((11-sum%11)%10));
 }
});

test('source ambiguity is disclosed instead of fabricating a DFS explanation',()=>{
 const q=course.questions.find(q=>q.id==='A-2025S-6');
 assert(q.sourceNote?.includes('такого варианта'));
 assert(q.options.includes('A B C F D E'));
 assert(K.original(q,K.rng(12)).prompt.includes('Учебная поправка'));
 const edges=[['A','B'],['B','C'],['B','D'],['C','F'],['D','F'],['D','E']],visited=new Set(),order=[];
 function dfs(v){visited.add(v);order.push(v);for(const n of edges.flatMap(([a,b])=>a===v?[b]:b===v?[a]:[]).sort())if(!visited.has(n))dfs(n)}
 dfs('A');assert.equal(order.join(' '),'A B C F D E');
 assert(q.steps.join(' ').includes(order.join(' ')));
 assert(/C.*алфавит|алфавит.*C/.test(q.steps.join(' ')));
});

test('consecutive seeds vary problems and structural exercises vary more than labels',()=>{
 for(const q of course.questions){
  const signatures=new Set(Array.from({length:30},(_,i)=>L.exercise(q,i+1).signature));
  assert(signatures.size>=3,q.id+' weak consecutive seeds');
 }
 for(const [id,canonical] of [
  ['A-2024S-5',t=>t.prompt.replace(/\d+/g,'N')],
  ['A-2026S-6',t=>t.steps.slice(1,-2).map(s=>s.text).join(' ').replace(/\d+/g,'N')],
  ['A-2025A-5',t=>t.choices.find(c=>c.correct).text.replace(/\d+/g,'N')]
 ]){
  const q=course.questions.find(q=>q.id===id),variants=new Set(Array.from({length:100},(_,i)=>canonical(L.exercise(q,i+1))));
  assert(variants.size>=3,id+' only labels changed');
 }
});

test('notation distractors are not algebraically equivalent answers',()=>{
 function evaluate(tokens,values,prefix){
  let index=0;
  const op=(a,b,k)=>({'+':()=>a+b,'−':()=>a-b,'×':()=>a*b,'/':()=>a/b,'^':()=>a**b})[k]();
  if(prefix){const parse=()=>{const x=tokens[index++];return x in values?values[x]:op(parse(),parse(),x)};const result=parse();assert.equal(index,tokens.length);return result}
  const stack=[];for(const token of tokens){if(token in values)stack.push(values[token]);else{const b=stack.pop(),a=stack.pop();stack.push(op(a,b,token))}}
  assert.equal(stack.length,1);return stack[0];
 }
 for(const [id,prefix] of [['A-2026S-1',true],['A-2026S-5',false]]){
  const q=course.questions.find(q=>q.id===id);
  for(let seed=1;seed<=100;seed++){
   const task=L.exercise(q,seed),right=task.choices.find(c=>c.correct).text.split(' '),names=[...new Set(right.filter(x=>/^[a-z]$/.test(x)))];
   for(const wrong of task.choices.filter(c=>!c.correct)){
    const same=[[2,3,5,7,11],[11,7,3,2,5],[3,13,7,11,2],[7,2,11,5,3]].every(nums=>{
     const values=Object.fromEntries(names.map((name,i)=>[name,nums[i]]));
     return evaluate(right,values,prefix)===evaluate(wrong.text.split(' '),values,prefix);
    });
    assert(!same,id+' equivalent distractor: '+wrong.text);
   }
  }
 }
});

test('help cannot recycle the worked example as the next task or final proof',()=>{
 const context=vm.createContext({K,C:course,byId:Object.fromEntries(course.questions.map(q=>[q.id,q])),s:{active:null},taskCache:null});
 vm.runInContext('function teachingTask(){const a=s.active,q=byId[a.qid],t=K.transfer(q,C,a.seed);return a.teachFrom==="method"?K.evidence(q,K.rng(a.seed+37)):a.teachFrom==="proof"?t.proof:t}',context);
 vm.runInContext(fs.readFileSync(new URL('integration/lesson-ui.js',root),'utf8'),context);
 for(const q of course.questions)for(const teachFrom of ['method','transfer','proof']){
  const a={qid:q.id,seed:1,phase:'teach',teachFrom};context.s.active=a;
  const previous=vm.runInContext('teachingTask().signature',context);context.retryLesson();
  const route=K.transfer(q,course,a.seed),next=a.phase==='method'?K.evidence(q,K.rng(a.seed+37)):route;
  assert.equal(a.phase,'transfer','worked method is followed by two independent tasks');
  assert.notEqual(route.signature,previous,q.id+' transfer repeats help');
  assert.notEqual(next.signature,previous,q.id+' repeats help');
  assert.notEqual(route.proof.signature,previous,q.id+' proof repeats help');
 }
});

test('degenerate bit patterns, equal scores and Markov columns retain valid choices',()=>{
 for(const id of ['A-2025S-1','A-2026S-17','B-2024A-15','B-2026S-14']){
  const q=course.questions.find(q=>q.id===id);
  for(let i=1;i<=2000;i++)for(const role of ['method','transfer','proof']){
   const task=L.exercise(q,Math.imul(i,2654435761)>>>0||1,role,'legacy');
   assert(task.choices.length>=3,id);
   if(id==='B-2024A-15')for(const option of task.choices){const p=Number(option.text.replace(',','.'));assert(p>=0&&p<=1,'impossible probability option')}
  }
 }
 const jaccard=course.questions.find(q=>q.id==='B-2025A-16');
 const trace=jaccard.solution.find(s=>s.table)?.table;
 assert(trace,'Jaccard needs an explicit count trace');
 assert.deepEqual(JSON.parse(JSON.stringify(trace.rows.map(row=>row.slice(-2)))),[[0,4],[1,4],[1,5],[1,6]]);
 assert(jaccard.steps.some(s=>s.includes('4+3−1=6')),'union count must subtract the intersection');
});
