import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const files=['vendor/concepts.js','vendor/challenges.js','integration/lessons.js',...fs.readdirSync(new URL('../integration/',import.meta.url)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n)];
const root=new URL('../',import.meta.url);
function load(baseline=false){
 const ctx=vm.createContext({});
 if(!baseline)vm.runInContext(fs.readFileSync(new URL('integration/answer-order.js',root),'utf8'),ctx);
 for(const file of files){if(baseline&&(file.includes('/lessons-z-')||file.includes('/lessons-zz-')))continue;const source=fs.readFileSync(new URL(baseline?'test/baselines/a33d266/'+file:file,root),'utf8');vm.runInContext(source,ctx,{filename:file})}
 const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));ctx.QuestLessons.enrich(course);ctx.QuestLessons.install();return{ctx,course};
}
const {ctx,course}=load(),L=ctx.QuestLessons,K=ctx.ChallengeKit;
function table(t,id){
 if(!t)return;
 assert(Array.isArray(t.columns)&&t.columns.length>=2&&t.columns.length<=6,id+' table columns');
 assert(Array.isArray(t.rows)&&t.rows.length>0&&t.rows.length<=16,id+' readable table');
 for(const row of t.rows){assert(Array.isArray(row)&&row.length===t.columns.length,id+' table width');for(const cell of row)assert(['string','number'].includes(typeof cell),id+' cell type')}
}
test('all A+B questions have an accessible method, recognition pattern, trap and granular derivation',()=>{
 assert.equal(L.entries.size,400);
 for(const q of course.questions){
  const entry=L.entries.get(q.id);assert(entry.solution.length>=5,q.id+' original needs a granular derivation');
  for(const field of ['idea','pattern','trap'])assert(typeof entry.guide?.[field]==='string'&&entry.guide[field].trim().length>=35,q.id+' missing '+field);
  assert.equal(q.lessonVersion,2,'explanation refinement must not restart attempts');
  assert.equal(q.solution[0].title,'Идея метода');
  assert.equal(q.solution.at(-2).title,'Как узнать похожую задачу');assert.equal(q.solution.at(-1).title,'Где легко ошибиться');
  for(const s of q.solution){assert(typeof s.title==='string'&&s.title.trim());assert(typeof s.text==='string'&&s.text.trim());table(s.table,q.id)}
  for(const role of ['method','transfer','proof']){
   const task=L.exercise(q,817623,role);assert.equal(task.guide.pattern,entry.guide.pattern);
   assert.equal(task.steps[0].text,entry.guide.idea);assert.equal(task.steps.at(-2).text,entry.guide.pattern);assert.equal(task.steps.at(-1).text,entry.guide.trap);
   for(const s of task.steps)table(s.table,q.id+' '+role);
  }
 }
});
// Answer ordering is intentionally changed; identities, text and keys are not.
const assessed=t=>JSON.parse(JSON.stringify({title:t.title,prompt:t.prompt,code:t.code,choices:[...t.choices].sort((a,b)=>a.id.localeCompare(b.id)),signature:t.signature,origin:t.origin,role:t.role,family:t.family}));
test('clearer explanations do not change any questions, generated assessments or answer keys',()=>{
 const old=load(true);
 for(let i=0;i<course.questions.length;i++){
  const q=course.questions[i],before=old.course.questions[i];
  const source=v=>JSON.parse(JSON.stringify({id:v.id,text:v.text,options:v.options,answer:v.answer,sourceNote:v.sourceNote}));
  assert.deepEqual(source(q),source(before),q.id+' original changed');
  for(let seed=1;seed<=16;seed++)for(const role of ['method','transfer','proof']){
   const a=L.exercise(q,Math.imul(seed,2654435761)>>>0||1,role,'legacy'),b=old.ctx.QuestLessons.exercise(before,Math.imul(seed,2654435761)>>>0||1,role);
   assert.deepEqual(assessed(a),assessed(b),q.id+' assessment changed at '+seed+' '+role);
  }
 }
});
test('each question and its generated worked tasks are actually rewritten beyond shared guide text',()=>{
 const old=load(true);
 for(let i=0;i<course.questions.length;i++){
  const q=course.questions[i],before=old.course.questions[i],entry=L.entries.get(q.id),oldEntry=old.ctx.QuestLessons.entries.get(q.id);
  assert.notEqual(JSON.stringify(entry.solution),JSON.stringify(oldEntry.solution),q.id+' original explanation unchanged');
  for(const seed of [1,543,817623])for(const role of ['method','transfer','proof']){
   const current=L.exercise(q,seed,role).steps.slice(1,-2),previous=old.ctx.QuestLessons.exercise(before,seed,role).steps;
   assert.notEqual(JSON.stringify(current),JSON.stringify(previous),q.id+' '+seed+' '+role+' generated derivation unchanged; generic guide alone is not enough');
  }
 }
});
test('legacy B worked arithmetic remains valid for unfinished saved attempts',()=>{
 const q=id=>course.questions.find(q=>q.id===id),answer=t=>t.choices.find(c=>c.correct).text,num=s=>Number(s.replace(',','.'));
 const vectors=s=>[...s.matchAll(/\{([^}]+)\}/g)].map(m=>m[1].split(';').map(x=>num(x.trim())));
 for(let seed=1;seed<=80;seed++){
  const markov=L.exercise(q('B-2024A-15'),seed,'transfer','legacy'),rows=vectors(markov.prompt),m=markov.prompt.match(/из состояния (\d) в (\d) ровно за (\d) шага/);
  assert.equal(rows.length,3);let dist=[0,0,0];dist[Number(m[1])-1]=1;
  for(let step=0;step<Number(m[3]);step++)dist=rows[0].map((_,j)=>dist.reduce((sum,v,i)=>sum+v*rows[i][j],0));
  assert(Math.abs(num(answer(markov))-dist[Number(m[2])-1])<=.00000501,'Markov '+seed);
  const cosine=L.exercise(q('B-2024S-14'),seed,'transfer','legacy'),[a,b]=vectors(cosine.prompt),dot=a.reduce((s,v,i)=>s+v*b[i],0),length=Math.hypot(...a)*Math.hypot(...b);
  assert(Math.abs(num(answer(cosine))-dot/length)<=.000501,'cosine '+seed);
  const percentile=L.exercise(q('B-2026S-14'),seed,'transfer','legacy'),[scores]=vectors(percentile.prompt),expected=scores.map(x=>Number((100*scores.filter(v=>v<x).length/(scores.length-1)).toFixed(4)));
  assert.deepEqual(vectors(answer(percentile))[0],expected,'percentile '+seed);
  const lcs=L.exercise(q('B-2024A-7'),seed,'transfer','legacy'),strings=[...lcs.prompt.matchAll(/«([^»]+)»/g)].map(m=>m[1]),[first,second]=strings;
  let longest=0;
  for(let mask=0;mask<2**first.length;mask++){
   const chars=[...first].filter((_,i)=>mask&(1<<i));let position=0,valid=true;
   for(const char of chars){position=second.indexOf(char,position);if(position<0){valid=false;break}position++}
   if(valid)longest=Math.max(longest,chars.length);
  }
  assert.equal(num(answer(lcs)),longest,'LCS '+seed);
 }
});
test('table renderer escapes authored values and never treats course text as HTML',()=>{
 const c=vm.createContext({esc:s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))});
 vm.runInContext(fs.readFileSync(new URL('integration/explanation-ui.js',root),'utf8'),c);
 const rendered=c.explanationStep({title:'<title>',text:'<script>alert(1)</script>',table:{columns:['x','y'],rows:[['<img onerror=evil>','&']] }},{title:true});
 assert(!rendered.includes('<script>'));assert(!rendered.includes('<img '));assert(rendered.includes('&lt;script&gt;'));assert(rendered.includes('&lt;img onerror=evil&gt;'));assert(rendered.includes('<table>'));
});
