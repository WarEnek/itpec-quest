import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const overlay='integration/lessons-zz-practice-early.js';
const ids=['B-2024S-1','B-2024S-2','B-2024S-3','B-2024S-4','B-2024S-5','B-2024S-6','B-2024S-7','B-2024S-8','B-2024S-9','B-2024S-10','B-2024S-11','B-2024S-13','B-2024A-2','B-2024A-3','B-2024A-4','B-2024A-8','B-2024A-9','B-2024A-10','B-2024A-11','B-2025S-1','B-2025S-2','B-2025S-3','B-2025S-4','B-2025S-6'];
const outputIds=new Set(['B-2024A-8','B-2024A-9','B-2025S-3']);
const context=vm.createContext({});
// Deliberately isolate this slice from other agents' optional overlays.
const files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)&&!n.startsWith('lessons-zz-')).sort().map(n=>'integration/'+n)];
for(const file of files)vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),context,{filename:file});
const L=context.QuestLessons,K=context.ChallengeKit;
const questions=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8')).questions;
const question=id=>questions.find(q=>q.id===id);
const plain=x=>JSON.parse(JSON.stringify(x));
function args(id,seed,role){
 const r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1));
 return {q:question(id),seed,role,r,int,pick:a=>a[int(0,a.length-1)]};
}
// ChallengeKit.hash returns BASE-36 text, not a numeric uint32.
const seeds=Array.from({length:24},(_,i)=>parseInt(K.hash('practice-v2/early/attempt/'+i),36)>>>0);
const roles=['method','transfer','proof'];
const before=new Map([...L.entries].map(([id,e])=>[id,{generate:e.generate,examGenerate:e.examGenerate,guide:e.guide,solution:e.solution,guideJSON:JSON.stringify(e.guide),solutionJSON:JSON.stringify(e.solution)}]));
const oldResults=new Map(ids.map(id=>[id,roles.flatMap(role=>seeds.slice(0,4).map(seed=>({seed,role,generate:plain(L.entries.get(id).generate(args(id,seed,role))),exam:plain(L.entries.get(id).examGenerate(args(id,seed,role)))})))]));
vm.runInContext(fs.readFileSync(new URL(overlay,root),'utf8'),context,{filename:overlay});
const raw=(id,seed,role='transfer')=>plain(L.entries.get(id).practiceGenerate(args(id,seed,role)));
const normalize=answer=>answer.replace(/\b[A-Z]\s*=\s*/g,'').replace(/\s+/g,'').toLowerCase();

test('only 24 optional generators attached; old function, guide, solution and output identities unchanged',()=>{
 assert.equal(ids.length,24);
 for(const [id,e]of L.entries){
  const old=before.get(id);
  for(const field of ['generate','examGenerate','guide','solution'])assert.equal(e[field],old[field],id+'/'+field);
  assert.equal(JSON.stringify(e.guide),old.guideJSON,id+' guide mutated');
  assert.equal(JSON.stringify(e.solution),old.solutionJSON,id+' solution mutated');
  assert.equal(typeof e.practiceGenerate,ids.includes(id)?'function':'undefined',id+' scope');
 }
 for(const id of ids)for(const old of oldResults.get(id)){
  const e=L.entries.get(id);
  assert.deepEqual(plain(e.generate(args(id,old.seed,old.role))),old.generate,id+' legacy output changed');
  assert.deepEqual(plain(e.examGenerate(args(id,old.seed,old.role))),old.exam,id+' exam output changed');
 }
});

test('all forms, deterministic raw shape, unique audit, and 3 meaningful answers in 24 hashed seeds per role',()=>{
 for(const id of ids){
  const saved=JSON.stringify(question(id));
  for(const role of roles){
   const answers=new Set(),modes=new Set();
   for(const seed of seeds){
    const t=raw(id,seed,role),a=t.audit;
    assert.deepEqual(t,raw(id,seed,role),id+' determinism');
    assert.equal(t.format,'exam');assert.equal(typeof t.title,'string');assert(t.prompt.length>100&&t.code.length>80);
    assert.equal(a.schema,'itpec.practice.early.v1');assert.equal(a.origin,id);assert.equal(a.role,role);
    assert(!('options' in a)&&!('kind' in a),'do not reuse exam audit silently');
    assert(t.steps.length>=9);assert(t.steps.every(s=>s.title&&s.text.length>20));
    assert(t.steps.some(s=>s.table?.rows.length>=2));
    assert.equal(t.steps.filter(s=>s.title.startsWith('Проверка неверной')).length,t.wrong.length);
    assert.equal(new Set([t.answer,...t.wrong]).size,4);assert.equal(t.wrong.length,3);
    const render=o=>Array.isArray(o)?o.map((x,i)=>String.fromCharCode(65+i)+' = '+x).join('; '):String(o);
    assert.deepEqual(a.candidates.map(render),[t.answer,...t.wrong],id+' displayed/audit candidates drift');
    if(outputIds.has(id))assert(!/___[A-Z]___/.test(t.code),id+' output type changed');
    else {
     assert(/___A___/.test(t.code),id+' completion replaced by output');
     const blanks=[...new Set(t.code.match(/___[A-Z]___/g))];
     assert(a.candidates.every(o=>Array.isArray(o)&&o.length===blanks.length),id+' blank count');
    }
    answers.add(normalize(t.answer));modes.add(a.mode);
   }
   assert.equal(modes.size,3,id+' seed distribution');
   assert(answers.size>=3,id+'/'+role+' normalized answer diversity '+[...answers]);
  }
  for(const seed of seeds)assert.equal(new Set(roles.map(role=>normalize(raw(id,seed,role).answer))).size,3,id+' roles must admit distinct correct answers');
  assert.equal(JSON.stringify(question(id)),saved,id+' q mutated');
 }
});

// Execute the offered expressions/statements, not the answer annotations. Fuel
// and array guards turn an infinite loop / illegal read into a failed candidate.
const cache=new Map();
function evaluate(expression,scope){
 if(!cache.has(expression)){
  const js=expression.replace(/\b([01]{8})\b/g,'0b$1').replace(/\b(\w+) ÷ (\d+|\w+)\b/g,'Math.floor($1 / $2)').replace(/\b(\w+) ÷ \(([^)]+)\)/g,'Math.floor($1 / ($2))').replaceAll(' mod ',' % ').replaceAll('×','*').replaceAll('≥','>=').replaceAll('≤','<=').replaceAll('≠','!=').replaceAll(' and ',' && ').replaceAll(' or ',' || ').replace(/\bnot /g,'!').replace(/(?<![<>=!])=(?!=)/g,'===').replaceAll('−','-');
  cache.set(expression,new Function('s','with(s){return ('+js+')}'));
 }
 return cache.get(expression)(scope);
}
const assign=(target,value,s)=>new Function('s','value','with(s){'+target+'=value}')(s,value);
function statement(code,s){const [target,expr]=code.split(' ← ');assign(target,evaluate(expr,s),s);}
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const integers=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
const permutations=a=>a.length?a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(p=>[x,...p])):[[]];
const checkedArray=values=>new Proxy([undefined,...values],{
 get(a,k){if(/^\d+$/.test(String(k))&&(Number(k)<1||Number(k)>=a.length))throw Error('array read '+k);return Reflect.get(a,k);},
 set(a,k,v){if(/^\d+$/.test(String(k))&&(Number(k)<1||Number(k)>=a.length))throw Error('array write '+k);return Reflect.set(a,k,v);}
});
function validate(t,cases,execute,oracle){
 const failures=t.audit.candidates.map(()=>[]);
 for(const input of cases){
  const expected=oracle(input);
  t.audit.candidates.forEach((candidate,index)=>{
   let actual;try{actual=execute(input,candidate);}catch(error){actual={invalid:error.message};}
   if(!equal(actual,expected)){
    failures[index].push(input);
    assert.notEqual(index,0,t.audit.origin+' mode '+t.audit.mode+' correct fails '+JSON.stringify(input)+' actual='+JSON.stringify(actual)+' expected='+JSON.stringify(expected));
   }
  });
 }
 assert.equal(failures[0].length,0);
 assert(failures.slice(1).every(x=>x.length),t.audit.origin+' mode '+t.audit.mode+' distractor accidentally valid');
 return failures;
}
function outputOracle(t){
 const a=t.audit.inputs;
 if(t.audit.mechanism==='priority'){
  // FIFO buckets, independent of the generator's sort comparator.
  const buckets=[[],[],[],[]],order=a.higher?[1,2,3]:[3,2,1];
  const take=()=>{for(const p of order)if(buckets[p].length)return buckets[p].shift();};
  for(const op of a.ops)if(op)buckets[op[1]].push(op[0]);else take();
  const out=[];while(buckets.some(x=>x.length))out.push(take());return out.map(x=>'"'+x+'"').join(', ');
 }
 if(t.audit.mechanism==='dfs'){
  // Explicit suspended recursion frames, not recursive generator implementation.
  const seen=new Set([a.start]),out=[a.start],order=integers(1,6);if(a.descending)order.reverse();
  const frames=[{k:a.start,next:0}];
  while(frames.length){const f=frames.at(-1);if(f.next===6){frames.pop();continue;}const n=order[f.next++];if(a.graph[f.k-1][n-1]&&!seen.has(n)){seen.add(n);out.push(n);frames.push({k:n,next:0});}}
  return out.join(', ');
 }
 let x=a.x,y=a.y;const rows=[];
 while(x!==y){const smaller=Math.min(x,y);if(x>y)x-=smaller;else y-=smaller;rows.push(x+', '+y);}return rows.join('\n');
}
function check(t){
 const {mechanism:kind,inputs:a,mode:v}=t.audit;
 if(outputIds.has(t.audit.origin)){
  const expected=outputOracle(t);
  assert.equal(t.audit.candidates.filter(o=>o===expected).length,1,t.audit.origin+' exact full-output candidate');
  assert.equal(t.answer,expected);return;
 }
 if(kind==='grade')return validate(t,integers(0,100),(score,o)=>{
  const s={score};if(v===2)return score>=Number(o[0])?'D':score>=Number(o[1])?evaluate(o[2],s):'F';
  return v===1?(evaluate('score '+o[0]+' '+a.lo,s)?'F':evaluate('score '+o[0]+' '+a.hi,s)?evaluate(o[1],s):evaluate(o[2],s)):(evaluate('score '+o[0]+' '+a.hi,s)?'D':evaluate('score '+o[0]+' '+a.lo,s)?evaluate(o[1],s):evaluate(o[2],s));
 },score=>score<a.lo?'F':score<a.hi?'P':'D');
 if(kind==='discount')return validate(t,integers(0,105).flatMap(age=>[[age,false],[age,true]]),([age,m],o)=>evaluate(o[0],{age,[a.member]:m})?(a.inverse?a.normal:a.cheap):(a.inverse?a.cheap:a.normal),([age,m])=>(age<=a.young||age>=a.old||m)?a.cheap:a.normal);
 if(kind==='filter')return validate(t,integers(a.lo,a.hi),(i,o)=>evaluate(o[0],{i}),i=>i-Math.floor(i/a.m)*a.m===a.rem);
 if(kind==='digits')return validate(t,integers(0,599).concat(a.n),(input,o)=>{
  const s={num:input,sum:0};let fuel=40;while(s.num>0){if(!fuel--)throw Error('digit nontermination');s.sum=evaluate(o[0],s);s.num=evaluate(o[1],s);}return s.sum;
 },input=>[...input.toString(a.base)].reduce((sum,d)=>sum+parseInt(d,a.base),0));
 if(kind==='time')return validate(t,[0,1,59,60,61,3599,3600,3601,7314,86399],(input,o)=>{
  const s={input,division:(x,y)=>Math.floor(x/y),modulus:(x,y)=>x%y};
  if(v===0){s.second=input%60;s.minute=evaluate(o[0],s);s.hour=evaluate(o[1],s);}
  else if(v===1){s.minute=Math.floor(input%3600/60);s.hour=evaluate(o[0],s);s.second=evaluate(o[1],s);}
  else{s.hour=Math.floor(input/3600);s.minute=evaluate(o[0],s);s.second=evaluate(o[1],s);}
  return [s.hour,s.minute,s.second];
 },input=>new Date(input*1000).toISOString().slice(11,19).split(':').map(Number));
 if(kind==='coupon')return validate(t,integers(1,150).flatMap(prodId=>integers(1,2*a.group+1).map(quantity=>[prodId,quantity])),([prodId,quantity],o)=>evaluate(o[0],{prodId,quantity})?evaluate(o[1],{prodId,quantity}):0,([prodId,quantity])=>String(prodId).at(-1)===String(a.digit)?integers(1,quantity).filter(x=>x%a.group===0).length:0);
 if(kind==='popcount')return validate(t,integers(0,255),(rbyte,o)=>{
  let count=0;for(let k=0;k<8;k++){const i=a.start+(a.start===8?-k:k);if((evaluate(o[0],{rbyte,i})&255)!==0)count++;}return count;
 },x=>x.toString(2).split('1').length-1);
 if(kind==='fibonacci')return validate(t,integers(1,9),(input,o)=>{
  let fuel=500;function fibo(n){if(!fuel--)throw Error('recursion does not stop');if(v===2)return n===1?evaluate(o[0],{n}):n===2?evaluate(o[1],{n}):fibo(n-1)+fibo(n-2);const s={n,fibo};return (v===0?evaluate(o[0],s):n<=2)?(v===0?n-1:evaluate(o[0],s)):evaluate(o[1],s);}return fibo(input);
 },n=>{const seq=[a.first,a.first+1];while(seq.length<n)seq.push(seq.at(-1)+seq.at(-2));return seq[n-1];});
 if(kind==='stack'){
  const ops=[...integers(1,a.max+1).map(x=>['push',x+10]),...integers(1,a.max+2).map(()=>['pop']),['push',71],['push',72],['pop'],['pop']];
  return validate(t,[ops],(ops,o)=>{
   const s={index:a.initial,max:a.max,content:checkedArray(Array(a.max).fill(undefined))},out=[];
   for(const [op,x]of ops){if(op==='push'){if(evaluate(o[0],s))out.push(false);else{if(v===1)s.index=evaluate(o[1],s);s.content[s.index]=x;if(v!==1)s.index=evaluate(o[1],s);out.push(true);}}else if(s.index===a.initial)out.push(-1);else{if(v!==1)s.index=evaluate(o[2],s);const value=s.content[s.index];if(v===1)s.index=evaluate(o[2],s);out.push(value);}}return out;
  },ops=>{const stack=[],out=[];for(const [op,x]of ops){if(op==='push'){const ok=stack.length<a.max;if(ok)stack.push(x);out.push(ok);}else out.push(stack.length?stack.pop():-1);}return out;});
 }
 if(kind==='preorder'){
  const node=(info,left,right)=>({info,left,right}),trees=[node(1),node(1,node(2),node(3)),node(1,node(2,node(4)),node(3)),node(1,undefined,node(3,node(4)))];
  return validate(t,trees,(root,o)=>{
   const stack=checkedArray(Array(20).fill(undefined)),out=[];stack[1]=root;let sp=a.free?2:1,fuel=20;
   while(evaluate(o[0],{sp})){if(!fuel--)throw Error('preorder nontermination');const vertex=a.free?stack[--sp]:stack[sp--];if(!vertex)throw Error('empty stack read');out.push(vertex.info);for(const expr of o.slice(1)){const child=evaluate(expr,{v:vertex});if(child){if(a.free)stack[sp++]=child;else stack[++sp]=child;}}}return out;
  },root=>{const out=[];function walk(n){if(!n)return;out.push(n.info);walk(a.leftFirst?n.left:n.right);walk(a.leftFirst?n.right:n.left);}walk(root);return out;});
 }
 if(kind==='circular')return validate(t,[[],[1],[1,2],[1,2,3],[1,2,3,4]],(values,o)=>{
  const nodes=values.map(val=>({val,next:undefined}));nodes.forEach((n,i)=>n.next=nodes[(i+1)%nodes.length]);const s={listHead:nodes[0],tail:nodes.at(-1),tmp:undefined,newNode:{val:9,next:undefined}};
  if(!s.listHead){s.listHead=s.newNode;s.newNode.next=s.newNode;}else{
   s.tmp=s.listHead;let fuel=20;while((v===1?s.tmp:s.tmp.next)!==(v===2?s.listHead:evaluate(o[0],s))){if(!fuel--)throw Error('ring search nontermination');s.tmp=v===2?s.tmp.next:evaluate(o[1],s);}
   if(v===2){s.tmp.next=evaluate(o[0],s);s.newNode.next=evaluate(o[1],s);}else{s.tmp.next=s.newNode;s.newNode.next=s.listHead;}
  }
  const out=[],seen=new Set();let n=s.listHead;while(!seen.has(n)){if(!n||out.length>20)throw Error('broken ring');seen.add(n);out.push(n.val);n=n.next;}assert.equal(n,s.listHead);return out;
 },values=>[...values,9]);
 if(kind==='insertList')return validate(t,[[],[1],[1,2],[1,2,3,4]].flatMap(values=>integers(1,values.length+1).map(pos=>[values,pos])),([values,pos],o)=>{
  const nodes=values.map(val=>({val,next:undefined}));nodes.forEach((n,i)=>n.next=nodes[i+1]);const s={listHead:nodes[0],prev:undefined,newNode:{val:9,next:undefined},pos,size:values.length};
  if(pos===1){s.newNode.next=s.listHead;s.listHead=s.newNode;}else{
   s.prev=s.listHead;if(v===0)for(let i=2;i<=pos-1;i++)s.prev=s.prev.next;
   else if(v===1){s.i=0;let fuel=20;while(s.i<evaluate(o[0],s)){if(!fuel--)throw Error('list loop');s.prev=s.prev.next;s.i++;}}
   else for(let i=1;i<=evaluate(o[0],s);i++)if(i>1)s.prev=s.prev.next;
   s.newNode.next=s.prev.next;if(v===0)assign(o[0],s.newNode,s);else s.prev.next=s.newNode;
  }
  const out=[],seen=new Set();let n=s.listHead;while(n){if(seen.has(n))throw Error('linear list cycle');seen.add(n);out.push(n.val);n=n.next;}return out;
 },([values,pos])=>[...values.slice(0,pos-1),9,...values.slice(pos-1)]);
 if(kind==='selection'||kind==='insertionSort')return validate(t,permutations([1,2,3,4]).concat([[],[1],[2,2],[9,9,4,2],[4,-1,4,-2],[-5,-9,-2]]),(values,o)=>{
  const s={data:checkedArray(values),A:checkedArray(values),size:values.length};
  if(kind==='selection')for(s.i=1;s.i<s.size;s.i++){
   s.minPos=s.i;const start=evaluate(o[0],s),end=a.reverseScan?s.i+1:s.size;
   for(s.j=start;a.reverseScan?s.j>=end:s.j<=end;s.j+=a.reverseScan?-1:1)if(evaluate('data[j] '+o[1]+' data[minPos]',s))s.minPos=s.j;
   const temp=evaluate(o[2],s);assign(o[2],s.data[s.minPos],s);s.data[s.minPos]=temp;
  }
  else if(v===0)for(s.i=2;s.i<=s.size;s.i++){
   s.k=s.i;let fuel=30;while(s.k>1){if(!fuel--)throw Error('insertion loop');if(s.A[s.k-1]<=s.A[s.k])break;
    if(o[0].startsWith('swap ')){const [left,right]=o[0].slice(5).split(' and '),x=evaluate(left,s),y=evaluate(right,s);assign(left,y,s);assign(right,x,s);}else statement(o[0],s);statement(o[1],s);
   }
  }
  else for(s.i=v===1?2:s.size-1;v===1?s.i<=s.size:s.i>=1;s.i+=v===1?1:-1){
   s.key=s.A[s.i];s.k=s.i+(v===1?-1:1);let fuel=30;
   while(v===1?s.k>=1&&s.A[s.k]>s.key:s.k<=s.size&&s.A[s.k]<s.key){if(!fuel--)throw Error('insertion shift loop');s.A[s.k+(v===1?1:-1)]=evaluate(o[0],s);s.k=evaluate(o[1],s);}
   s.A[s.k+(v===1?1:-1)]=s.key;
  }
  // Array.prototype.slice reads only valid numeric cells, starting at 1.
  return (kind==='selection'?s.data:s.A).slice(1);
 },values=>values.slice().sort((x,y)=>kind==='selection'&&!a.ascending?y-x:x-y));
 if(kind==='brackets'){
  let strings=[''];for(let size=1;size<=4;size++)strings.push(...strings.filter(x=>x.length===size-1).flatMap(x=>['(',')','[',']','{','}'].map(ch=>x+ch)));
  return validate(t,strings,(expr,o)=>{
   const values=[],stack={isEmpty:()=>values.length===0};
   const closing=c=>{const row=a.pairs.find(p=>p[a.openIndex-1]===c),chars=[undefined,...row];return v===1?row[a.closeIndex-1]:evaluate(o[2],{chars});};
   for(const c of expr){if(a.pairs.some(p=>p[a.openIndex-1]===c)){values.push(v===1?evaluate(o[0],{c,getClosing:closing}):c);continue;}if(stack.isEmpty())return false;const top=values.pop();if(v===1?top!==c:evaluate('expected '+o[0],{expected:closing(top),c}))return false;}return evaluate(o[1],{stack});
  },expr=>{let old;do{old=expr;expr=expr.replaceAll('()','').replaceAll('[]','').replaceAll('{}','');}while(expr!==old);return expr==='';});
 }
 if(kind==='secondMax')return validate(t,permutations([-9,-3,2,7]).concat([[9,3],[8,3,9],[9,1,5]]),(values,o)=>{
  const s={array:checkedArray(values),max1:-Infinity,max2:-Infinity};
  if(v===2){s.max1=Math.max(values[0],values[1]);s.max2=Math.min(values[0],values[1]);}
  for(s.i=v===2?3:1;s.i<=values.length;s.i++){
   if(v===1){if(evaluate(o[0],s)){if(s.array[s.i]>s.max1){s.max2=s.max1;s.max1=evaluate(o[1],s);}else s.max2=s.array[s.i];}}
   else if(v===0?evaluate(o[0],s):s.array[s.i]>s.max1){if(v===0)s.max2=s.max1;else statement(o[0],s);s.max1=s.array[s.i];}
   else if(s.array[s.i]>s.max2)statement(o[1],s);
  }return s.max2;
 },values=>values.slice().sort((x,y)=>y-x)[1]);
 if(kind==='factors')return validate(t,[2,3,4,5,7,12,27,49,72,180,252],(input,o)=>{
  const s={num:input,i:2},out=[];let fuel=1000;
  const emit=()=>{if(!fuel--)throw Error('factor loop');out.push(String(v===1?evaluate(o[0],s):s.i));s.num=v===1?evaluate(o[1],s):Math.floor(s.num/s.i);if(v===0?evaluate(o[1],s):s.num>1)out.push('×');};
  while(v===0?evaluate(o[1],s):s.num>1){if(!fuel--)throw Error('factor nontermination');if(v===2){while(evaluate(o[0],s))emit();s.i=evaluate(o[1],s);}else if(v===0?evaluate(o[0],s):s.num%s.i===0)emit();else s.i++;}return out.join('');
 },input=>{const factors=[];while(input>1){let d=2;while(input%d)d++;factors.push(d);input/=d;}return factors.join('×');});
 if(kind==='leap')return validate(t,integers(1,2400),(year,o)=>{
  const s={year};if(evaluate(o[0],s))return evaluate(o[1],s);if(evaluate(o[2],s))return a.branch===1?year%400===0:false;return a.branch===0?year%4===0:true;
 },year=>new Date(Date.UTC(year+2400,1,29)).getUTCMonth()===1);
 if(kind==='perfect')return validate(t,integers(1,100).concat(496),(n,o)=>{
  const s={n,sum:0};
  if(v===2)for(s.k=1;s.k*s.k<=n;s.k++){if(n%s.k===0){if(s.k<n)s.sum+=s.k;s.partner=evaluate(o[0],s);if(s.partner<n&&s.partner!==s.k)s.sum=evaluate(o[1],s);}}
  else for(let k=1;k<=Math.floor(n/2);k++){s.k=v===1?Math.floor(n/2)+1-k:k;if(v===1?!evaluate(o[0],s):evaluate(o[0],s)){if(v===1)s.sum=evaluate(o[1],s);else statement(o[1],s);}}
  return s.sum===n;
 },n=>integers(1,n-1).filter(k=>Number.isInteger(n/k)).reduce((sum,k)=>sum+k,0)===n);
 if(kind==='encoded')return validate(t,integers(0,149).map(x=>Number(x.toString(a.radix))).concat(a.input),(number,o)=>{
  const s={number,n:number,decimal:0,place:1};let fuel=30;
  if(v===2){s.divisor=1;while(s.divisor*10<=number)s.divisor*=10;while(s.divisor>0){if(!fuel--)throw Error('encoded loop');s.remainder=Math.floor(s.n/s.divisor);s.n%=s.divisor;s.decimal=evaluate(o[0],s);s.divisor=evaluate(o[1],s);}}
  else while(s.n>0){if(!fuel--)throw Error('encoded loop');s.remainder=s.n%10;s.n=Math.floor(s.n/10);s.decimal+=evaluate(o[0],s);s.place=evaluate(o[1],s);}return s.decimal;
 },number=>parseInt(String(number),a.radix));
 if(kind==='gray')return validate(t,integers(0,255),(x,o)=>{
  const s={x,y:v===2?0:x,z:x,shift:1,parity:0};let fuel=16;
  if(v===0)while(s.z!==0){if(!fuel--)throw Error('gray loop');s.z=evaluate('z '+o[0]+' 1',s)&255;s.y=evaluate(o[1],s)&255;}
  else if(v===1)while(s.shift<8){if(!fuel--)throw Error('gray loop');s.y=evaluate(o[0],s)&255;s.shift=evaluate(o[1],s);}
  else for(let i=7;i>=0;i--){s.digit=(x>>>i)&1;s.parity=evaluate(o[0],s);s.y=evaluate(o[1],s)&255;}return s.y;
 },x=>{let parity=0;return parseInt(x.toString(2).padStart(8,'0').split('').map(bit=>{parity=(parity+Number(bit))%2;return parity;}).join(''),2);});
 assert.fail('No independent oracle for '+kind);
}

for(const id of ids)test(id+' all 3 program modes: exactly one valid candidate against independent oracle',()=>{
 const variants=new Map();for(const seed of seeds)for(const role of roles){const t=raw(id,seed,role);variants.set(t.audit.mode,t);}
 assert.equal(variants.size,3);for(const t of variants.values())check(t);
});

test('counterfactual: remembered forward-stack answer fails on reversed growth',()=>{
 const samples=seeds.map(seed=>raw('B-2024S-8',seed,'method'));
 const forward=samples.find(t=>t.audit.mode===0),backward=samples.find(t=>t.audit.mode===2);
 assert.notEqual(normalize(forward.answer),normalize(backward.answer));
 const s={index:5,max:5};
 assert.equal(evaluate(backward.audit.candidates[0][1],s),4,'next free cell for descending stack');
 assert.equal(evaluate(forward.audit.candidates[0][1],s),6,'remembered expression writes outside content[1..5] on next push');
});
