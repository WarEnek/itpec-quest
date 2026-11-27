import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {mkdtempSync} from 'node:fs';
import {createQuestServer,cleanProgress} from '../server.mjs';
const root=new URL('../',import.meta.url),ctx=vm.createContext({});
for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n)])vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx,{filename:file});
const C=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8')),L=ctx.QuestLessons,K=ctx.ChallengeKit;
L.enrich(C);L.install();
test('all400 new routes have distinct method, transfer and proof correct answers and stable tasks',()=>{
 assert.equal([...L.entries.values()].filter(e=>typeof e.practiceGenerate==='function').length,400);
 for(const q of C.questions)for(let i=1;i<=12;i++){
  const seed=Math.imul(i,2654435761)>>>0,method=K.evidence(q,K.rng(seed+37),'practice'),route=K.transfer(q,C,seed,'','practice'),tasks=[method,route,route.proof];
  assert.equal(new Set(tasks.map(L.correct)).size,3,q.id+' reused answer');assert.equal(new Set(tasks.map(t=>t.signature)).size,3,q.id+' reused task');
  for(const t of tasks){assert.equal(t.choices.filter(c=>c.correct).length,1,q.id);assert.equal(new Set(t.choices.map(c=>L.answerKey(c.text))).size,t.choices.length,q.id+' equivalent choices');if(q.world==='B'){assert.equal(t.format,'exam');assert(t.choices.length>=4);}}
  assert.equal(JSON.stringify(route),JSON.stringify(K.transfer(q,C,seed,'','practice')),q.id+' unstable persisted route');
 }
});
test('help yields an ordinary reconstructible route with two answers unlike the worked example',()=>{
 const game=vm.createContext({K,QuestLessons:L,C,byId:Object.fromEntries(C.questions.map(q=>[q.id,q])),s:{active:null},taskCache:null});
 vm.runInContext(`function exerciseFormat(){return 'practice'}function teachingTask(){const a=s.active,q=byId[a.qid],t=K.transfer(q,C,a.seed,'','practice');return a.teachFrom==='method'?K.evidence(q,K.rng(a.seed+37),'practice'):a.teachFrom==='proof'?t.proof:t}`,game);
 vm.runInContext(fs.readFileSync(new URL('integration/lesson-ui.js',root),'utf8'),game);
 for(const q of C.questions)for(const teachFrom of ['method','transfer','proof']){
  game.s.active={qid:q.id,seed:Math.imul(7,2654435761)>>>0,phase:'teach',teachFrom,exerciseFormat:'practice-v2'};
  const worked=vm.runInContext('teachingTask()',game);game.retryLesson();
  const route=K.transfer(q,C,game.s.active.seed,'','practice');assert.equal(game.s.active.phase,'transfer');
  for(const t of [route,route.proof]){assert.notEqual(L.correct(t),L.correct(worked),q.id+' help recycled answer');assert.notEqual(t.signature,worked.signature,q.id+' help recycled task');}
 }
});
test('new practice answers are not consistently the first choice',()=>{
 const groups=new Map();
 for(const q of C.questions)for(let i=1;i<=24;i++){
  const seed=parseInt(K.hash('practice-order|'+i),36)>>>0,method=K.evidence(q,K.rng(seed+37),'practice'),route=K.transfer(q,C,seed,'','practice');
  for(const task of [method,route,route.proof]){
   const key=q.world+':'+task.role+':'+task.choices.length,counts=groups.get(key)||Array(task.choices.length).fill(0);counts[task.choices.findIndex(c=>c.correct)]++;groups.set(key,counts);
  }
 }
 for(const [key,counts]of groups){const total=counts.reduce((a,b)=>a+b,0),mean=total/counts.length;if(total<100)continue;assert(counts.every(n=>n>mean*.5&&n<mean*1.5),key+' skewed positions '+counts);}
});
test('practice marker on A and B preserves picks, cloud records and old-attempt formats',async()=>{
 const dir=mkdtempSync('/tmp/quest-practice-progress-'),server=createQuestServer({dataDir:dir,secure:false,rateLimits:false});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const reg=await fetch(base+'/api/register',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({username:'practice_progress',password:'practice-progress-strong-password'})}),cookie=reg.headers.get('set-cookie').split(';')[0];let saved=await reg.json();
  const put=(state,revision)=>fetch(base+'/api/progress',{method:'PUT',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({state,revision})});
  for(const qid of ['A-2024S-1','B-2024S-3']){
   saved.state.contentVersion=2;saved.state.records['A-2024S-2']={stage:1,after:[]};saved.state.active={qid,seed:345923,lessonVersion:2,phase:'transfer',pick:'o2',exerciseFormat:'practice-v2'};
   const response=await put(saved.state,saved.revision);assert.equal(response.status,200);saved=await fetch(base+'/api/progress',{headers:{Cookie:cookie}}).then(r=>r.json());
   assert.equal(saved.state.xp,40);assert.equal(saved.state.active.exerciseFormat,'practice-v2');assert.equal(saved.state.active.pick,'o2');
   const downgraded=structuredClone(saved.state);downgraded.active.exerciseFormat=qid.startsWith('B')?'exam-v1':undefined;assert.equal((await put(downgraded,saved.revision)).status,426);
   const logged=await fetch(base+'/api/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({username:'practice_progress',password:'practice-progress-strong-password'})}),secondCookie=logged.headers.get('set-cookie').split(';')[0];assert.equal(logged.status,200);
   const second=await fetch(base+'/api/progress',{headers:{Cookie:secondCookie}}).then(r=>r.json());assert.deepEqual(second,saved);
  }
  const raw=structuredClone(saved.state);delete raw.active.exerciseFormat;assert.equal(cleanProgress(raw).active.exerciseFormat,undefined,'no silent migration of old attempts');
 }finally{await new Promise(r=>server.close(r))}
});
