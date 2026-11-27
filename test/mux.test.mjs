import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),ctx=vm.createContext({});
for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n),'integration/visual-model.js'])vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx);
const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));ctx.QuestLessons.enrich(course);ctx.QuestLessons.install();
const V=ctx.QuestVisual,L=ctx.QuestLessons,K=ctx.ChallengeKit,q=course.questions.find(q=>q.id==='A-2024A-16');
const truth={AND:[0,0,0,1],NAND:[1,1,1,0],OR:[0,1,1,1],NOR:[1,0,0,0],XOR:[0,1,1,0],XNOR:[1,0,0,1]};
const plain=x=>JSON.parse(JSON.stringify(x));
test('MUX uses the exact original wiring, gate symbols/order and all four truth rows',()=>{
 const t=K.original(q,K.rng(1)),before=JSON.stringify(t),m=V.fromTask(q,t);
 assert.equal(m.kind,'mux');assert.deepEqual(plain(m.wiring),['B','¬B']);assert.deepEqual(plain(m.labels),['X₁','X₂']);
 assert.deepEqual(plain(m.frames.map(f=>f.output)),truth.XOR);
 assert.deepEqual(plain(m.candidates.map(c=>c.gate)),['AND','NAND','OR','XOR']);
 assert.deepEqual(plain(m.candidates.map(c=>c.label)),['a)','b)','c)','d)']);
 assert.equal(JSON.stringify(t),before);assert.equal(q.answer,'d');
 for(let i=0;i<t.steps.length;i++)assert.equal(V.model(q,t,t.steps[i],i,t.steps),null,'only one pinned circuit, not repeated per step');
});
test('all six seeded MUX wirings and shuffled candidates match the displayed task, never its original circuit',()=>{
 const seen=new Set();
 for(let seed=1;seed<=120;seed++)for(const role of ['method','transfer','proof']){
  const t=L.exercise(q,seed,role),before=JSON.stringify(t),m=V.fromTask(q,t),answer=t.choices.find(c=>c.correct).text;
  seen.add(answer);assert(m);assert.deepEqual(plain(m.frames.map(f=>f.output)),truth[answer]);
  assert.deepEqual(plain(m.candidates.map(c=>c.gate)),plain(t.choices.map(c=>c.text)));
  assert.equal(JSON.stringify(t),before);assert.equal(JSON.stringify(L.exercise(q,seed,role)),before);
  for(const f of m.frames){assert.equal(f.selected,f.a);assert.equal(f.output,f.inputs[f.a]);}
 }
 assert.equal(seen.size,6);
 assert.equal(V.fromTask(q,{kind:'exercise',prompt:'Unrecognized circuit'}),null,'do not invent missing wiring');
});
test('MUX schematic renderer has real NOT, AND, OR, XOR symbols, local input controls and no pre-answer values',()=>{
 const ui=vm.createContext({QuestVisual:V,esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),visualStates:new Map(),visualState:(key,model)=>({model,position:0}),visualControls:()=>'<controls/>'});
 vm.runInContext(fs.readFileSync(new URL('integration/mux-ui.js',root),'utf8'),ui);
 const t=K.original(q,K.rng(1)),m=V.fromTask(q,t),staticDiagram=ui.muxDiagramMarkup(m);
 assert(staticDiagram.includes('M 174 136'));assert(staticDiagram.includes('circle cx="203"'));assert(staticDiagram.includes('M 66 34 Q 84 60 66 86'));
 assert(!staticDiagram.includes('data-viz='));assert(!staticDiagram.includes('Совпадает'));assert(!staticDiagram.includes('Y = '));assert(!staticDiagram.includes('mux-conclusion'));
 for(let position=0;position<4;position++){
  const rendered=ui.muxDiagramMarkup(m,{position}),f=m.frames[position];
  assert(rendered.includes(`Y = ${f.output}`));assert(rendered.includes(`S=X₁=${f.a}`));assert(rendered.includes(`→ выбран I${f.a}`));
  assert(rendered.includes('mux-pair'));assert(rendered.includes('mux-bit'));assert(rendered.includes('unselected'));
  for(const c of m.candidates)assert.equal(ui.muxGateValue(c.gate,f.a,f.b),truth[c.gate][position]);
 }
});
