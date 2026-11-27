import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const ctx=vm.createContext({structuredClone});for(const f of ['trace-engine.js','trace-recursion-structures.js'])vm.runInContext(fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),ctx);
const T=ctx.QuestTrace,plain=v=>JSON.parse(JSON.stringify(v));
const run=(id,args)=>T.run({...T.registry.get(id),examples:[{args}]});
test('all recursion/structure examples execute with exact outputs and visible lines',()=>{
 for(const spec of T.registry.values())for(let i=0;i<spec.examples.length;i++){const t=T.run(spec,i,{limit:600});assert.deepEqual(plain(t.result),plain(spec.examples[i].expected));if(spec.examples[i].expectedOutput)assert.deepEqual(plain(t.output),plain(spec.examples[i].expectedOutput));for(const f of t.frames)assert(t.source.some(l=>l.line===f.line))}
});
test('recursion owns local frames, returns to caller and agrees with iterative Fibonacci',()=>{
 let a=0,b=1;for(let n=0;n<=6;n++){const t=run('fibonacci',[n]);assert.equal(t.result,a);[a,b]=[b,a+b];assert(t.frames.some(f=>f.kind==='resume'));assert(t.frames.some(f=>f.stack.length>1))}
 const t=run('fibonacci',[4]);const waiting=t.frames.find(f=>f.stack.length>=3);assert(waiting.stack[0].vars.n===4);assert(waiting.stack.at(-1).vars.n<4);
 for(let x=0;x<8;x++){const t=run('procedure-order',[x]);assert.deepEqual(plain(t.output),[x,x+1,x+2,x+1,x]);assert.equal(t.result,x)}
});
test('recursive search finds rightmost, stack reverses and brackets match independent parser',()=>{
 for(const a of [[],[1],[1,2,1],[3,2,4,2]])for(const target of [0,1,2,3,4])assert.equal(run('recursive-search',[a,target]).result,a.lastIndexOf(target)+1);
 for(const s of ['', 'A','AB','ABC','ABBA','HELLO'])assert.equal(run('stack-reverse',[s]).result,[...s].reverse().join(''));
 const valid=s=>{const stack=[];for(const c of s){if('(['.includes(c))stack.push(c);else if(stack.pop()!==({')':'(',']':'['})[c])return false}return !stack.length};
 let strings=[''];for(let length=1;length<=4;length++)strings.push(...strings.filter(s=>s.length===length-1).flatMap(s=>[... '()[]'].map(c=>s+c)));
 for(const s of strings)assert.equal(run('brackets',[s]).result,valid(s),s);
});
test('queue wraps physical addresses without changing FIFO order',()=>{
 for(let n=0;n<12;n++){const t=run('queue-wrap',[[n,n+1,n+2],n+3]);assert.deepEqual(plain(t.result),[n,n+1,n+2,n+3]);assert(t.frames.some(f=>f.before.tail===3&&f.vars.tail===1));assert(t.frames.some(f=>f.before.head===3&&f.vars.head===1));for(const f of t.frames)if(f.vars.count!==undefined)assert(f.vars.count>=0&&f.vars.count<=3)}
});
