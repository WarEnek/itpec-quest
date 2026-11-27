import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({structuredClone});
for(const f of ['trace-engine.js','trace-basics.js','trace-search-sort.js','trace-recursion-structures.js'])vm.runInContext(fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),ctx);
const T=ctx.QuestTrace,plain=x=>JSON.parse(JSON.stringify(x));
test('every authored trainer executes each example to independently specified result',()=>{
 assert(T.registry.size>=20);
 for(const spec of T.registry.values())for(let i=0;i<spec.examples.length;i++){
  const before=JSON.stringify(spec.examples),t=T.run(spec,i);
  assert.deepEqual(plain(t.result??null),plain(spec.examples[i].expected??null),spec.id+' example '+i);
  if(spec.examples[i].expectedOutput)assert.deepEqual(plain(t.output),plain(spec.examples[i].expectedOutput),spec.id);
  assert.equal(JSON.stringify(spec.examples),before,'inputs are immutable '+spec.id);
  assert(t.frames.length<=2500);
  for(const frame of t.frames){assert(t.source.some(row=>row.line===frame.line));assert(frame.why.length>=25);assert(frame.stack.length);assert(frame.before&&frame.vars)}
 }
});
test('digits and reverse digits match independent string oracles over 151 inputs',()=>{
 for(let n=0;n<=150;n++){
  const digits=T.registry.get('digits'),reverse=T.registry.get('reverse-digits');
  assert.equal(T.run({...digits,examples:[{args:[n]}]}).result,[...String(n)].reduce((s,c)=>s+Number(c),0));
  assert.equal(T.run({...reverse,examples:[{args:[n]}]}).result,Number([...String(n)].reverse().join('')));
 }
});
test('gcd, parity and boundary decisions agree with independent oracles',()=>{
 for(let a=1;a<=12;a++)for(let b=1;b<=12;b++){
  let expected=1;for(let d=1;d<=Math.min(a,b);d++)if(a%d===0&&b%d===0)expected=d;
  assert.equal(T.run({...T.registry.get('gcd'),examples:[{args:[a,b]}]}).result,expected);
 }
 for(let n=0;n<=30;n++)assert.equal(T.run({...T.registry.get('even-sum'),examples:[{args:[n]}]}).result,Math.floor(n/2)*(Math.floor(n/2)+1));
 for(const n of [0,49,50,51,79,80,81,100])assert.equal(T.run({...T.registry.get('grades'),examples:[{args:[n]}]}).result,n>=80?'D':n>=50?'P':'F');
});
test('bounded executor rejects runaway loops, invalid array access and deep recursion',()=>{
 const spec=body=>({examples:[{args:[]}],functions:{main:{params:[],body}}});
 assert.throws(()=>T.run(spec([{op:'while',text:'while true',test:()=>true,body:[]}]),0,{limit:10}),/предел/);
 assert.throws(()=>T.run(spec([{op:'set',name:'a',text:'a ← {0}',value:()=>[0]},{op:'set',name:'a',text:'a[0] ← 1',value:()=>1,index:()=>0}])),/index/);
 assert.throws(()=>T.run(spec([{op:'call',text:'main()',fn:'main',args:[]}])),/deep/);
 assert.throws(()=>T.run(spec([{op:'for',text:'for step 0',name:'i',from:()=>1,to:()=>2,step:()=>0,body:[]}])),/Invalid for/);
});
test('each snapshot is independent and branches expose an actual boolean decision',()=>{
 const t=T.run(T.registry.get('digits'));
 const first=JSON.stringify(t.frames[0]);t.frames.at(-1).vars.n=999;assert.equal(JSON.stringify(t.frames[0]),first);
 const decisions=t.frames.filter(f=>typeof f.decision==='boolean').map(f=>f.decision);
 assert.deepEqual(plain(decisions),[true,true,true,false]);
 const assigned=t.frames.filter(f=>f.kind==='set'&&f.vars.digit!==f.before.digit&&f.source!==null);
 assert(assigned.length>=3);
});
