import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({});
for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('../integration',import.meta.url)).filter(f=>/^lessons-.+\.js$/.test(f)).sort().map(f=>'integration/'+f),'integration/visual-model.js'])vm.runInContext(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'),ctx);
const course=JSON.parse(fs.readFileSync(new URL('../vendor/data.json',import.meta.url),'utf8'));ctx.QuestLessons.enrich(course);ctx.QuestLessons.install();
const V=ctx.QuestVisual,L=ctx.QuestLessons,plain=x=>JSON.parse(JSON.stringify(x));
const ids=['A-2024S-1','A-2026S-2','A-2025S-1','A-2025S-6','B-2024S-6','B-2024A-9','B-2025A-9','B-2024A-7','B-2024A-15'];
test('visuals reflect exact original and seeded practice data, without consuming RNG or changing tasks',()=>{
 for(const id of ids){const q=course.questions.find(q=>q.id===id);assert(V.fromTask(q,ctx.ChallengeKit.original(q,ctx.ChallengeKit.rng(1))),id+' original model');
  for(let seed=1;seed<=32;seed++)for(const role of ['method','transfer','proof']){
   const task=L.exercise(q,seed,role,'legacy'),before=JSON.stringify(task),m=V.fromTask(q,task);assert(m,id+' '+seed+' '+role);
   assert.equal(JSON.stringify(task),before);assert.equal(JSON.stringify(L.exercise(q,seed,role,'legacy')),before,'visuals must not alter generation');
   const answer=task.choices.find(c=>c.correct).text;
   if(m.kind==='radix')assert.equal(Number(answer.replace(',','.')),m.items.reduce((sum,v)=>sum+v.digit*v.weight,0));
   if(m.kind==='bits')assert.equal(parseInt(answer,2),m.value&m.mask);
   if(m.kind==='popcount')assert.equal(Number(answer),m.value.toString(2).split('1').length-1);
   if(m.kind==='graph')assert.equal(m.frames.at(-1).order.join(id==='A-2025S-6'?' ':' → '),answer);
   if(m.kind==='lcs')assert.equal(m.d.at(-1).at(-1),Number(answer));
   if(m.kind==='markov'){assert(Math.abs(m.frames.at(-1).distribution[m.to]-Number(answer.replace(',','.')))<.0000051);for(const f of m.frames)assert(Math.abs(f.distribution.reduce((a,b)=>a+b,0)-1)<1e-10)}
  }
 }
});
test('DFS stack includes returns; BFS marks queued vertices; original LCS and probabilities are accurate',()=>{
 const edges=[[1,2],[1,4],[2,3],[2,5],[4,5]],dfs=V.graph(edges,1),bfs=V.graph(edges,1,true);
 assert.deepEqual(plain(dfs.frames.at(-1).order),['1','2','3','5','4']);assert.equal(dfs.frames.at(-1).path.length,0);
 assert.deepEqual(plain(bfs.frames.at(-1).order),['1','2','4','3','5']);assert.deepEqual(plain(bfs.frames[3].path),['4','3','5']);
 const lcs=V.lcs('ABXDZ','ABCD');assert.equal(lcs.d[5][4],3);assert.equal(lcs.frames.length,21);
 const markov=V.fromTask({id:'B-2024A-15'},{kind:'original'});assert(Math.abs(markov.frames.at(-1).distribution[0]-.23025)<1e-10);
});
test('unrelated prose gets no gratuitous visualization; traces are only shown alongside authored tables',()=>{
 const q=course.questions.find(q=>q.id==='A-2024S-51'),task=ctx.ChallengeKit.original(q,ctx.ChallengeKit.rng(1));
 for(let i=0;i<task.steps.length;i++)assert.equal(V.model(q,task,task.steps[i],i,task.steps),null);
 const trace={table:{columns:['x','y'],rows:[[1,2],[2,3]]},text:'state'};assert.equal(V.model(q,task,trace,0,[trace]).kind,'trace');
});
