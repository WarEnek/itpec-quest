import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const ids=['B-2024S-1','B-2024S-2','B-2024S-3','B-2024S-4','B-2024S-5','B-2024S-6','B-2024S-7','B-2024S-8','B-2024S-9','B-2024S-10','B-2024S-11','B-2024S-13','B-2024A-2','B-2024A-3','B-2024A-4','B-2024A-8','B-2024A-9','B-2024A-10','B-2024A-11','B-2025S-1','B-2025S-2','B-2025S-3','B-2025S-4','B-2025S-6'];
const ctx=vm.createContext({});
const files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n)];
// Snapshot entries before overlays: parallel agents may add other disjoint overlays.
let legacy;
for(const file of files){
 if(!legacy&&file.startsWith('integration/lessons-z'))legacy=new Map([...ctx.QuestLessons.entries].map(([id,e])=>[id,{generate:e.generate,solution:JSON.stringify(e.solution),guide:JSON.stringify(e.guide)}]));
 vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx,{filename:file});
}
const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));
const L=ctx.QuestLessons,K=ctx.ChallengeKit;
const question=id=>course.questions.find(q=>q.id===id);
function raw(id,seed=1,role='transfer'){
 const q=question(id),r=K.rng(seed),int=(a,b)=>a+Math.floor(r()*(b-a+1));
 return JSON.parse(JSON.stringify(L.entries.get(id).examGenerate({q,seed,role,r,int,pick:a=>a[int(0,a.length-1)]})));
}
const signature=t=>t.prompt+'|'+t.code+'|'+t.answer;
const binary=n=>n.toString(2).padStart(8,'0');
// A small expression compiler executes the actual offered expressions. Expected
// results below use different algorithms, not the generator's answer/trace.
const cache=new Map();
function evaluate(expression,scope){
 if(!cache.has(expression)){
  const js=expression.replace(/\b([01]{8})\b/g,'0b$1').replace(/\b(\w+) ÷ (\d+)\b/g,'Math.floor($1 / $2)').replaceAll(' mod ',' % ').replaceAll('×','*').replaceAll('≥','>=').replaceAll('≤','<=').replaceAll('≠','!=').replaceAll(' and ',' && ').replaceAll(' or ',' || ').replace(/\bnot /g,'!').replace(/(?<![<>=!])=(?!=)/g,'===').replaceAll('−','-');
  cache.set(expression,new Function('s','with(s){return ('+js+')}'));
 }
 return cache.get(expression)(scope);
}
const set=(target,value,s)=>new Function('s','value','with(s){'+target+'=value}')(s,value);
function statement(code,s){const [target,expr]=code.split(' ← ');set(target,evaluate(expr,s),s);}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const permutations=a=>a.length===0?[[]]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(p=>[x,...p]));

test('all 24 original forms, all roles, teaching, deterministic non-mutating overlays',()=>{
 assert.equal(ids.length,24);
 const outputIds=new Set(['B-2024A-8','B-2024A-9','B-2025S-3']);
 for(const id of ids){
  const e=L.entries.get(id),old=legacy.get(id),original=JSON.stringify(question(id));
  assert.equal(e.generate,old.generate,id+' legacy generator changed');
  assert.equal(JSON.stringify(e.solution),old.solution,id+' original solution changed');
  assert.equal(JSON.stringify(e.guide),old.guide,id+' authored guide changed');
  // Form classification is grounded in source q.text, not a generator family.
  const source=question(id).text.slice(0,300).replace(/\s+/g,' ');
  assert(outputIds.has(id)?/in the description/.test(source):/in the program/.test(source),id+' original form');
  for(const role of ['method','transfer','proof']){
   const signatures=new Set();
   for(let seed=1;seed<=12;seed++){
    const t=raw(id,seed,role);signatures.add(signature(t));
    assert.deepEqual(t,raw(id,seed,role),id+' nondeterministic');
    assert.equal(t.format,'exam');assert(t.code.length>80);assert(t.prompt.length>100);
    assert.equal(typeof t.answer,'string');assert(t.wrong.every(x=>typeof x==='string'));
    assert(t.wrong.length>=3&&t.wrong.length<=7);
    assert.equal(new Set([t.answer,...t.wrong]).size,t.wrong.length+1);
    assert(t.steps.length>=9);assert(t.steps.every(s=>s.title&&s.text.length>20));
    const tables=t.steps.filter(s=>s.table).map(s=>s.table);
    assert(tables.length>0,id+' needs authored trace');
    for(const table of tables){
     assert(table.rows.length>=2&&table.rows.length<=16,id+' trace rows');
     assert(table.columns.length>=2&&table.columns.length<=6,id+' trace columns');
     assert(table.rows.every(row=>row.length===table.columns.length),id+' malformed trace');
    }
    assert.equal(t.steps.filter(s=>s.title.startsWith('Проверка неверной')).length,t.wrong.length);
    assert(!t.code.includes('\\n'));assert(!t.prompt.includes(t.answer),'answer leak '+id);
    if(outputIds.has(id)){assert(!/___[A-Z]___/.test(t.code));}
    else {
     assert(/___A___/.test(t.code),id+' replaced completion with output');
     const blanks=[...new Set(t.code.match(/___[A-Z]___/g))];
     assert(t.audit.options.every(o=>o.length===blanks.length),id+' wrong combination shape');
    }
   }
   assert(signatures.size>=3,id+' insufficient consecutive-seed variation');
  }
  for(let seed=1;seed<=3;seed++)assert.equal(new Set(['method','transfer','proof'].map(r=>signature(raw(id,seed,r)))).size,3,id+' roles repeat');
  assert.equal(JSON.stringify(question(id)),original,id+' q mutated');
 }
});

// For every candidate accumulate whether it fails at least one independent
// oracle case. The first must NEVER fail; every distractor must fail somewhere.
function validate(t,cases,execute,oracle){
 const failed=t.audit.options.map(()=>false);
 for(const input of cases){
  const expected=oracle(input);
  t.audit.options.forEach((option,i)=>{
   let actual;try{actual=execute(input,option);}catch{actual={invalid:true};}
   if(!same(actual,expected)){failed[i]=true;assert.notEqual(i,0,t.audit.origin+' correct expression fails '+JSON.stringify(input)+' '+JSON.stringify(actual)+' != '+JSON.stringify(expected));}
  });
 }
 assert.equal(failed[0],false);
 assert(failed.slice(1).every(Boolean),t.audit.origin+' equivalent distractor '+JSON.stringify(failed));
}

test('independent exhaustive conditions, quotient/remainder and digit mechanics',()=>{
 for(const id of ['B-2024S-1','B-2024S-2','B-2024S-3','B-2024S-4','B-2024S-5','B-2024A-2'])for(let seed=1;seed<=3;seed++){
  const t=raw(id,seed),a=t.audit;
  if(a.kind==='grade')validate(t,Array.from({length:101},(_,i)=>i),(score,o)=>{
   const s={score},b=x=>evaluate(x,s);return a.ascending?(b('score '+o[0]+' '+a.lo)?'F':b('score '+o[0]+' '+a.hi)?evaluate(o[1],s):evaluate(o[2],s)):(b('score '+o[0]+' '+a.hi)?'D':b('score '+o[0]+' '+a.lo)?evaluate(o[1],s):evaluate(o[2],s));
  },score=>score<a.lo?'F':score<a.hi?'P':'D');
  if(a.kind==='discount')validate(t,Array.from({length:100},(_,age)=>[age,false]).concat(Array.from({length:100},(_,age)=>[age,true])),([age,m],o)=>evaluate(o[0],{age,[a.member]:m})?(a.inverse?a.normal:a.cheap):(a.inverse?a.cheap:a.normal),([age,m])=>(age<=a.young||age>=a.old||m)?a.cheap:a.normal);
  if(a.kind==='filter')validate(t,Array.from({length:a.hi-a.lo+1},(_,i)=>a.lo+i),(i,o)=>evaluate(o[0],{i}),i=>i-Math.floor(i/a.m)*a.m===a.rem);
  if(a.kind==='digits')validate(t,Array.from({length:600},(_,i)=>i).concat(a.n),(num,o)=>{
   const s={num,sum:0};let fuel=40;while(s.num>0){if(!fuel--)throw Error('loop');s.sum=evaluate(o[0],s);s.num=evaluate(o[1],s);}return s.sum;
  },num=>[...num.toString(a.base)].reduce((sum,d)=>sum+parseInt(d,a.base),0));
  if(a.kind==='time')validate(t,[0,1,59,60,61,3599,3600,3601,7314,86399],(input,o)=>{
   const scope={input,division:(x,y)=>Math.floor(x/y),modulus:(x,y)=>x%y};return [evaluate(o[1],scope),evaluate(o[0],scope),input%60];
  },input=>{const iso=new Date(input*1000).toISOString().slice(11,19);return iso.split(':').map(Number);});
  if(a.kind==='coupon')validate(t,Array.from({length:100},(_,i)=>[i+1,a.group-1]).concat(Array.from({length:100},(_,i)=>[i+1,a.group]),[[a.prod,a.quantity]]),([prodId,quantity],o)=>evaluate(o[0],{prodId,quantity})?evaluate(o[1],{prodId,quantity}):0,([prodId,quantity])=>String(prodId).at(-1)===String(a.digit)?Array.from({length:quantity},()=>1).filter((_,i)=>(i+1)%a.group===0).length:0);
 }
});

test('all 256 bytes: mask counting and Gray decoding candidates',()=>{
 for(const id of ['B-2024S-6','B-2025S-6'])for(let seed=1;seed<=3;seed++){
  const t=raw(id,seed),a=t.audit;
  if(a.kind==='popcount')validate(t,Array.from({length:256},(_,i)=>i),(rbyte,o)=>{
   let count=0;for(let k=0;k<8;k++){const i=a.start+(a.start===8?-k:k);if((evaluate(o[0],{rbyte,i})&255)!==0)count++;}return count;
  },x=>binary(x).split('1').length-1);
  if(a.kind==='gray')validate(t,Array.from({length:256},(_,i)=>i),(x,o)=>{
   const s={y:a.xorFirst?0:x,z:x};let fuel=10;while(s.z!==0){if(!fuel--)throw Error('loop');if(a.xorFirst)s.y=evaluate(o[1],s)&255;s.z=evaluate('z '+o[0]+' 1',s)&255;if(!a.xorFirst)s.y=evaluate(o[1],s)&255;}return s.y;
  },x=>{
   // Gray bit prefix parity, independent of shift/XOR accumulation loop.
   let parity=0;return parseInt(binary(x).split('').map(b=>{parity=(parity+Number(b))%2;return parity;}).join(''),2);
  });
 }
});

test('recursion, second maxima, perfect numbers and prime factor output',()=>{
 for(const id of ['B-2024S-7','B-2024A-3','B-2024A-4','B-2025S-2'])for(let seed=1;seed<=3;seed++){
  const t=raw(id,seed),a=t.audit;
  if(a.kind==='fibonacci')validate(t,[1,2,3,4,5,6,7,8],(n,o)=>{
   let fuel=500;function fibo(n){if(--fuel<0)throw Error('recursive nontermination');const s={n,fibo};return evaluate(o[0],s)?n-1+a.first:evaluate(o[1],s);}return fibo(n);
  },n=>{const sequence=[a.first,a.first+1];while(sequence.length<n)sequence.push(sequence.at(-1)+sequence.at(-2));return sequence[n-1];});
  if(a.kind==='secondMax')validate(t,permutations([-9,-3,2,7]),(input,o)=>{
   const s={array:[undefined,...input],max1:-Infinity,max2:-Infinity};for(const i of Array.from({length:input.length},(_,i)=>a.reverse?input.length-i:i+1)){s.i=i;if(evaluate(o[0],s)){s.max2=s.max1;s.max1=s.array[i];}else if(s.array[i]>s.max2)statement(o[1],s);}return s.max2;
  },input=>input.toSorted((x,y)=>y-x)[1]);
  if(a.kind==='factors')validate(t,[2,3,4,5,7,12,27,49,72,180,252],(input,o)=>{
   const s={num:input,i:2},printed=[];let fuel=1000;
   function body(){if(!fuel--)throw Error('nonterminating');if(evaluate(o[0],s)){s.num=Math.floor(s.num/s.i);printed.push(String(s.i));if(evaluate(o[1],s))printed.push('×');}else s.i++;}
   if(a.whileForm){while(evaluate(o[1],s))body();}else{do{body();}while(evaluate(o[1],s));}return printed.join('');
  },input=>{
   // Brute factor search restarting from 2 after EVERY extracted factor.
   const factors=[];while(input>1){let d=2;while(input%d)d++;factors.push(d);input/=d;}return factors.join('×');
  });
  if(a.kind==='perfect')validate(t,Array.from({length:100},(_,i)=>i+1),(n,o)=>{
   const s={n,k:1,sum:0},limit=a.full?n-1:Math.floor(n/2);for(let j=1;j<=limit;j++){s.k=a.descending?limit+1-j:j;if(evaluate(o[0],s))statement(o[1],s);}return s.sum===n;
  },n=>Array.from({length:n-1},(_,i)=>i+1).filter(k=>Number.isInteger(n/k)).reduce((sum,k)=>sum+k,0)===n);
 }
});

test('stack candidates: capacity, LIFO, empty errors and no out-of-bounds',()=>{
 for(let seed=1;seed<=3;seed++){
  const t=raw('B-2024S-8',seed),a=t.audit;
  const operations=[...Array.from({length:a.max+1},(_,i)=>['push',10+i]),...Array.from({length:a.max+2},()=>['pop']),['push',71],['push',72],['pop']];
  validate(t,[operations],(ops,o)=>{
   const s={index:a.initial,max:a.max,content:Array(a.max+1)},out=[];
   const read=()=>{assert(s.index>=1&&s.index<=a.max,'invalid stack access');return s.content[s.index];};
   const write=value=>{assert(s.index>=1&&s.index<=a.max,'invalid stack write');s.content[s.index]=value;};
   for(const [op,x]of ops){if(op==='push'){if(evaluate(o[0],s))out.push(false);else{if(a.occupied)s.index=evaluate(o[1],s);write(x);if(!a.occupied)s.index=evaluate(o[1],s);out.push(true);}}else if(s.index===a.initial)out.push(-1);else{if(!a.occupied)s.index=evaluate(o[2],s);const x=read();if(a.occupied)s.index=evaluate(o[2],s);out.push(x);}}return out;
  },ops=>{const stack=[],out=[];for(const [op,x]of ops){if(op==='push'){const ok=stack.length<a.max;if(ok)stack.push(x);out.push(ok);}else out.push(stack.length?stack.pop():-1);}return out;});
 }
});

test('circular and linear pointer candidates on empty, singleton, middle and end',()=>{
 for(const id of ['B-2024S-10','B-2024A-10'])for(let seed=1;seed<=3;seed++){
  const t=raw(id,seed),a=t.audit;
  if(a.kind==='circular')validate(t,[[],[1],[1,2],[1,2,3],[1,2,3,4]],(values,o)=>{
   const nodes=values.map(val=>({val,next:undefined}));nodes.forEach((n,i)=>n.next=nodes[(i+1)%nodes.length]);const s={listHead:nodes[0],tail:nodes.at(-1),tmp:undefined,newNode:{val:9,next:undefined}};
   if(!s.listHead){s.listHead=s.newNode;s.newNode.next=s.newNode;}else{s.tmp=s.listHead;let fuel=20;while((a.tailVariant?s.tmp:s.tmp.next)!==evaluate(o[0],s)){if(!fuel--)throw Error('nonterminating ring');s.tmp=evaluate(o[1],s);}s.tmp.next=s.newNode;s.newNode.next=s.listHead;}
   let p=s.listHead;const seen=new Set(),out=[];while(!seen.has(p)){if(!p||out.length>10)throw Error('broken ring');seen.add(p);out.push(p.val);p=p.next;}assert.equal(p,s.listHead);return out;
  },values=>[...values,9]);
  if(a.kind==='insertList')validate(t,[[],[1],[1,2],[1,2,3,4]].flatMap(values=>Array.from({length:values.length+1},(_,j)=>[values,j+1])),([values,pos],o)=>{
   const nodes=values.map(val=>({val,next:undefined}));nodes.forEach((n,i)=>n.next=nodes[i+1]);const s={listHead:nodes[0],prev:undefined,newNode:{val:9,next:undefined}};
   if(pos===1){s.newNode.next=s.listHead;s.listHead=s.newNode;}else{s.prev=s.listHead;for(let i=2;i<=pos-1;i++)s.prev=s.prev.next;s.newNode.next=s.prev.next;set(o[0],s.newNode,s);}
   const out=[],seen=new Set();let p=s.listHead;while(p){if(seen.has(p))throw Error('cycle');seen.add(p);out.push(p.val);p=p.next;}return out;
  },([values,pos])=>[...values.slice(0,pos-1),9,...values.slice(pos-1)]);
 }
});

test('selection and insertion choices execute correctly on permutations and duplicates',()=>{
 const cases=permutations([1,2,3,4]).concat([[9,9,4,2],[2,2],[4,-1,4,-2],[-5,-9,-2]]);
 for(const id of ['B-2024S-11','B-2024A-11'])for(let seed=1;seed<=3;seed++){
  const t=raw(id,seed),a=t.audit;
  validate(t,cases,(input,o)=>{
   const s={data:[undefined,...input],A:[undefined,...input],size:input.length};
   if(a.kind==='selection')for(s.i=1;s.i<s.size;s.i++){
    s.minPos=s.i;const start=evaluate(o[0],s),end=a.reverseScan?s.i+1:s.size;
    for(s.j=start;a.reverseScan?s.j>=end:s.j<=end;s.j+=a.reverseScan?-1:1)if(evaluate('data[j] '+o[1]+' data[minPos]',s))s.minPos=s.j;
    const temp=evaluate(o[2],s);set(o[2],s.data[s.minPos],s);s.data[s.minPos]=temp;
   }
   else for(s.i=2;s.i<=s.size;s.i++){
    s.k=s.i;let fuel=40;while(s.k>1){if(--fuel<0||s.k>s.size)throw Error('nonterminating/out-of-range');if(a.ascending?s.A[s.k-1]<=s.A[s.k]:s.A[s.k-1]>=s.A[s.k])break;
     if(o[0].startsWith('swap ')){const [left,right]=o[0].slice(5).split(' and '),x=evaluate(left,s),y=evaluate(right,s);set(left,y,s);set(right,x,s);}else statement(o[0],s);statement(o[1],s);
    }
   }
   return (a.kind==='selection'?s.data:s.A).slice(1);
  },input=>input.toSorted((x,y)=>a.ascending?x-y:y-x));
 }
});

test('preorder candidates preserve original root-left-right for every role; bracket candidates on all short strings',()=>{
 for(let seed=1;seed<=3;seed++)for(const role of ['method','transfer','proof']){
  const t=raw('B-2024S-9',seed,role),a=t.audit,node=(info,left,right)=>({info,left,right});
  assert.match(t.prompt,/Нужен обход корень, левое поддерево, правое поддерево/);
  const trees=[node(1),node(1,node(2),node(3)),node(1,node(2,node(4)),node(3)),node(1,undefined,node(3,node(4)))];
  validate(t,trees,(root,o)=>{
   const stack=Array(30),out=[];let sp=a.base;stack[sp]=root;let fuel=20;
   while(sp!==Number(o[0])){if(!fuel--||sp<a.base||!stack[sp])throw Error('invalid pop');const v=stack[sp--];out.push(v.info);for(const exp of o.slice(1)){const child=evaluate(exp,{v});if(child)stack[++sp]=child;}}return out;
  },root=>{const out=[];function walk(v){if(!v)return;out.push(v.info);walk(v.left);walk(v.right);}walk(root);return out;});
  const b=raw('B-2024S-13',seed),ba=b.audit;
  let strings=[''];for(let size=1;size<=4;size++){const previous=strings.filter(x=>x.length===size-1);strings.push(...previous.flatMap(x=>['(',')','[',']','{','}'].map(ch=>x+ch)));}
  validate(b,strings,(expr,o)=>{
   const storage=[],stack={isEmpty:()=>storage.length===0};for(const c of expr){const row=ba.shown.find(p=>p[ba.openIndex-1]===c);if(row){storage.push(c);continue;}if(stack.isEmpty())return false;const top=storage.pop(),chars=[undefined,...ba.shown.find(p=>p[ba.openIndex-1]===top)],expected=evaluate(o[2],{chars});if(evaluate('expected '+o[0],{expected,c}))return false;}return evaluate(o[1],{stack});
  },expr=>{let previous;do{previous=expr;expr=expr.replaceAll('()','').replaceAll('[]','').replaceAll('{}','');}while(expr!==previous);return expr==='';});
 }
});

test('calendar choices (years 1..2400) and positional encoded digits (including zero)',()=>{
 for(let seed=1;seed<=3;seed++){
  const t=raw('B-2025S-1',seed),a=t.audit;
  validate(t,Array.from({length:2400},(_,i)=>i+1),(year,o)=>{
   const s={year};if(evaluate(o[0],s))return evaluate(o[1],s);if(evaluate(o[2],s))return a.branch===1?year%400===0:false;if(a.branch===0)return year%4===0;return true;
  },year=>new Date(Date.UTC(year+2400,1,29)).getUTCMonth()===1);
  const e=raw('B-2025S-4',seed),ea=e.audit;
  validate(e,Array.from({length:150},(_,i)=>Number(i.toString(ea.radix))).concat(ea.input),(input,o)=>{
   const s={n:input,decimal:0,place:1};while(s.n>0){s.remainder=s.n%10;s.n=Math.floor(s.n/10);const contribution=evaluate(o[0],s);s.place=evaluate(o[1],s);s.decimal+=contribution;}return s.decimal;
  },input=>parseInt(String(input),ea.radix));
 }
});

test('independent output oracles: priority schedules, recursive matrix DFS and GCD lines',()=>{
 for(const id of ['B-2024A-8','B-2024A-9','B-2025S-3'])for(let seed=1;seed<=3;seed++){
  const t=raw(id,seed),a=t.audit;let result;
  if(a.kind==='priority'){
   // Separate FIFO bucket queues, NOT the generator's sorting implementation.
   const buckets=[[],[],[],[]],order=a.higher?[1,2,3]:[3,2,1];const take=()=>{for(const p of order)if(buckets[p].length)return buckets[p].shift();};
   for(const op of a.ops)if(op)buckets[op[1]].push(op[0]);else take();const out=[];while(buckets.some(x=>x.length))out.push(take());result=out.map(x=>'"'+x+'"').join(', ');
  }
  if(a.kind==='dfs'){
   // Iterative recursion frames reproduce the actual neighbour resume points.
   const seen=new Set([a.start]),out=[a.start],order=Array.from({length:6},(_,i)=>a.descending?6-i:i+1),frames=[{k:a.start,next:0}];
   while(frames.length){const f=frames.at(-1);if(f.next===6){frames.pop();continue;}const neighbour=order[f.next++];if(a.graph[f.k-1][neighbour-1]&&!seen.has(neighbour)){seen.add(neighbour);out.push(neighbour);frames.push({k:neighbour,next:0});}}
   result=out.join(', ');
  }
  if(a.kind==='gcdTrace'){
   let x=a.x,y=a.y;const rows=[];while(x!==y){const min=Math.min(x,y);if(x>y)x-=min;else y-=min;rows.push([x,y].join(', '));}result=rows.join('\n');
  }
  assert.equal(t.answer,result,id+' wrong output');assert(t.wrong.every(x=>x!==result));
 }
});

test('integrated exam paths shuffle and wrap guides; legacy paths remain available',()=>{
 L.install();
 for(const id of ids)for(let seed=1;seed<=15;seed++){
  const q=question(id),saved=JSON.stringify(q),old=L.entries.get(id);
  for(const role of ['method','transfer','proof']){
   const t=L.exercise(q,seed,role),r=raw(id,seed,role);
   assert.equal(t.format,'exam');assert.equal(t.choices.length,4);assert.equal(t.choices.filter(x=>x.correct).length,1);
   assert.equal(t.choices.find(x=>x.correct).text,r.answer);assert.equal(t.steps[0].text,old.guide.idea);assert.equal(t.steps.length,r.steps.length+3);
   assert.equal(JSON.stringify(t),JSON.stringify(L.exercise(q,seed,role)));
   assert.notEqual(L.exercise(q,seed,role,'legacy').format,'exam');
  }
  const method=K.evidence(q,K.rng(seed+37)),transfer=K.transfer(q,course,seed);
  assert.equal(new Set([method.signature,transfer.signature,transfer.proof.signature]).size,3,id+' integrated roles repeat');
  assert.equal(JSON.stringify(q),saved,id+' integration mutated q');
 }
});
