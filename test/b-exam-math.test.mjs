import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url),ctx=vm.createContext({});
for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n)])vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx,{filename:file});
const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8')),L=ctx.QuestLessons,K=ctx.ChallengeKit;
const ids=['B-2024S-12','B-2024S-14','B-2024S-15','B-2024S-16','B-2024A-1','B-2024A-5','B-2024A-6','B-2024A-7','B-2024A-12','B-2024A-13','B-2024A-14','B-2024A-15','B-2024A-16','B-2025S-5','B-2025S-12','B-2025S-13','B-2025S-14','B-2025S-15','B-2025S-16','B-2025A-6','B-2025A-12','B-2025A-14','B-2025A-15','B-2025A-16','B-2026S-3','B-2026S-5','B-2026S-6','B-2026S-12','B-2026S-13','B-2026S-14','B-2026S-15'];
const raw=(id,seed=1,role='transfer')=>{
 const q=course.questions.find(q=>q.id===id),r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1));
 return L.entries.get(id).examGenerate({q,seed,role,r,int,pick:a=>a[int(0,a.length-1)]});
};
const parts=s=>s.split('; ').map(x=>x.replace(/^[ABC]: /,''));
const round=(x,p=4)=>Number(x.toFixed(p)).toString();
const v=a=>'{'+a.join(', ')+'}';
const comb=a=>a.map((x,i)=>'ABC'[i]+': '+x).join('; ');
function E(expr,env={}) {
 const at=(name,i,j)=>{let a=env[name];const base=env.base??1;if(!a||!Number.isInteger(i)||i<base||i>=a.length+base)throw Error('array bounds '+name+'['+i+']');a=a[i-base];if(j!==undefined){if(!Array.isArray(a)||j<base||j>=a.length+base)throw Error('matrix bounds');a=a[j-base];}return a;};
 let text=expr.replace(/([A-Za-z][A-Za-z0-9]*)\[([^\]]+)\]/g,(_,name,indices)=>`at("${name}",${indices})`)
  .replace(/\b([A-Za-z]+|\d+) ÷ ([A-Za-z]+|\d+)\b/g,'Math.trunc($1 / $2)')
  .replaceAll('×','*').replaceAll('≠','!==').replaceAll('≤','<=').replaceAll('≥','>=')
  .replace(/(?<![!<>=])=(?!=)/g,'===').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!');
 return Function(...Object.keys(env),'at','abs','sqrt','pow','firstKey','return ('+text+');')(...Object.values(env),at,Math.abs,Math.sqrt,(x,y)=>x**y,x=>x?.[0]);
}
function assign(line,env){const [name,value]=line.split(' ← ');env[name]=E(value,env);}
const safe=fn=>{try{return fn();}catch{return Symbol('invalid execution');}};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hamming=(s,t)=>[...s].slice(0,Math.min(s.length,t.length)).filter((x,i)=>x!==t[i]).length+Math.abs(s.length-t.length);
const pal=s=>s===[...s].reverse().join('');
function referenceLcs(s,t){let row=Array(t.length+1).fill(0);for(const x of s){const next=[0];for(let j=0;j<t.length;j++)next[j+1]=x===t[j]?row[j]+1:Math.max(row[j+1],next[j]);row=next;}return row[t.length];}
function simulateLcs(s,t,p){let fuel=5000;function f(m,n){if(--fuel<0)throw Error('nontermination');if(m===0||n===0)return 0;if(m>s.length||n>t.length||m<0||n<0)throw Error('bounds');if(s[m-1]===t[n-1])return 1+f(m-1,n-1);return Math.max(f(m,E(p[0],{m,n})),f(m-1,E(p[1],{m,n})));}return f(s.length,t.length);}
function seriesReference(x,eps,cos){const y=cos?x*Math.PI/180:x;let sum=0;for(let n=0;n<40;n++){const power=2*n+(cos?0:1);let factorial=1;for(let k=2;k<=power;k++)factorial*=k;const term=(-1)**n*y**power/factorial;sum+=term;if(Math.abs(term)<=eps)return sum;}throw Error('reference terms');}
function runSeries(x,eps,cos,p){const env=cos?{y:x*Math.PI/180,n:0,term:1,cosy:1,epsi:eps}:{x,k:1,vn:x,sum:x,epsi:eps};for(let fuel=0;fuel<60;fuel++){
 const go=cos?Math.abs(E(p[0],env))>eps:E('abs(vn) '+p[0],env);if(!go)return cos?env.cosy:env.sum;
 if(cos){env.n++;env.term*= -E('pow(y, '+p[1]+')',env)/(2*env.n*(2*env.n-1));env.cosy+=env.term;}
 else{env.k+=2;env.vn=E(p[1],env);env.sum+=env.vn;}
 if(!Number.isFinite(cos?env.cosy:env.sum))throw Error('nonfinite');
 }throw Error('nontermination');}
function referenceMarkov(P,days){const result=P.map(r=>r.map(()=>0));function paths(start,current,remaining,prob){if(!remaining){result[start][current]+=prob;return;}for(let j=0;j<P.length;j++)paths(start,j,remaining-1,prob*P[current][j]);}for(let i=0;i<P.length;i++)paths(i,i,days,1);return result;}
function runMarkov(P,days,p){let D=P.map(r=>r.slice());const loops=E(p[0]);for(let m=0;m<loops;m++){const next=P.map(r=>r.map(()=>0));for(let i=1;i<=3;i++)for(let j=1;j<=3;j++)for(let k=1;k<=3;k++)next[i-1][j-1]+=E(p[1],{i,j,k,dmat:D,pmat:P});D=next;}return D;}
const close=(a,b,tol=1e-10)=>typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Math.abs(a-b)<tol;
const matrixClose=(a,b)=>Array.isArray(a)&&a.every((row,i)=>row.every((x,j)=>close(x,b[i][j])));

function checkCosineChoices(t){
 const {a,b}=t.audit.input,n=a.length;
 const env={n,sxy:a.reduce((s,x,i)=>s+x*b[i],0),sxx:a.reduce((s,x)=>s+x*x,0),syy:b.reduce((s,x)=>s+x*x,0)};
 // Independent sum/hypot normalisation, not the generator's product-of-sums expression.
 const expected=round(env.sxy/(Math.hypot(...a)*Math.hypot(...b)),3);
 assert.equal(t.answer,expected);
 const values=[t.answer,...t.wrong].map(Number);
 assert(values.every(Number.isFinite));assert(values.length>=4&&values.length<=8);
 assert.equal(new Set(values).size,values.length,'distinct numbers, not just strings');
 assert.equal(t.audit.distractors.length,t.wrong.length);
 for(const [i,distractor] of t.audit.distractors.entries()){
  assert.equal(distractor.text,t.wrong[i]);
  assert.equal(round(E(distractor.expression,env),3),distractor.text,'wrong value must follow its stated arithmetic mistake');
  assert.notEqual(distractor.text,expected);
  assert(t.steps.some(s=>s.title==='Почему не «'+distractor.text+'»'&&s.text.includes(distractor.expression)));
 }
}

test('cosine regression: real RNG seed 6690 transfer retains the original vectors and valid choices',()=>{
 const t=raw('B-2024S-14',6690,'transfer');
 assert.deepEqual(JSON.parse(JSON.stringify(t.audit.input.a)),[1,3,2,2]);
 assert.deepEqual(JSON.parse(JSON.stringify(t.audit.input.b)),[3,0,3,0]);
 assert.equal(t.answer,'0.5');checkCosineChoices(t);
 const q=course.questions.find(q=>q.id==='B-2024S-14');
 const integrated=L.exercise(q,6690,'transfer');
 assert.equal(integrated.choices.length,t.wrong.length+1);
 assert.equal(integrated.choices.find(o=>o.correct).text,'0.5');
});

test('cosine choices: bounded broad real RNG seeds across all three roles',()=>{
 for(let seed=1;seed<=8000;seed++)for(const role of ['method','transfer','proof'])checkCosineChoices(raw('B-2024S-14',seed,role));
 for(const seed of [817623,2147483648,4294967295])for(const role of ['method','transfer','proof'])checkCosineChoices(raw('B-2024S-14',seed,role));
});

test('cosine fallback separation is guaranteed after rounding for every admissible generated input',()=>{
 // Conservative independent extrema for n=3,4,5. Cauchy-Schwarz restricted
 // to nonzero b positions bounds similarity from above; a's other positions
 // each contribute at least 1 to its squared norm. Monotone division gives
 // minimum separations over the entire continuous interval, hence every RNG input.
 for(const n of [3,4,5]){
  const nonzero=Math.ceil(n/2),zeros=Math.floor(n/2);
  const lower=2*nonzero/Math.sqrt(25*n*36*nonzero);
  const upper=Math.sqrt(25*nonzero/(25*nonzero+zeros));
  assert(lower*(1/n-1/(n*n))>0.001);
  assert(lower*(1-1/n)>0.001);
  assert(1/upper-upper/(n)>0.001);
  assert(Number(round(1/upper,3))>1);
  assert(Number(round(upper/n,3))<1);
 }
});

test('worked final instruction distinguishes universal code completion from displayed-input answers',()=>{
 for(const id of ids)for(const role of ['method','transfer','proof']){
  const t=raw(id,6690,role),final=t.steps.at(-1).text;
  if(t.code.includes('___'))assert(final.includes('на всех допустимых входах'),id);
  else{assert(final.includes('именно для показанного входа'),id);assert(!final.includes('на всех допустимых входах'),id);assert(!t.steps.find(s=>s.title==='Последний конкретный шаг').text.includes('правильный общий алгоритм'),id);}
 }
});

test('math overlay: exact coverage, all roles, deterministic varied exam form, no original mutations',()=>{
 const before=JSON.stringify(course);
 for(const id of ids){const signatures=new Set();for(let seed=1;seed<=30;seed++)for(const role of ['method','transfer','proof']){
  const t=raw(id,seed,role);assert.equal(t.format,'exam');assert.equal(t.audit.origin,id);assert.equal(t.audit.role,role);
  assert.equal(typeof t.answer,'string');assert(t.wrong.length>=3&&t.wrong.length<=7);assert(t.wrong.every(x=>typeof x==='string'));
  assert.equal(new Set([t.answer,...t.wrong].map(x=>x.replace(/\s+/g,''))).size,t.wrong.length+1,id);
  assert(t.code.length>=80);assert(t.steps.length>=10);assert(t.steps.filter(s=>!s.table).slice(0,5).every(s=>s.text.length>35),id+' five explanatory steps');
  const tables=t.steps.filter(s=>s.table);assert(tables.length);for(const s of tables){assert(s.table.rows.length>=2&&s.table.rows.length<=16,id);assert(s.table.columns.length>=2&&s.table.columns.length<=6);assert(s.table.rows.every(r=>r.length===s.table.columns.length));}
  const q=course.questions.find(q=>q.id===id);if(/in the program/.test(q.text.slice(0,300).replace(/\s+/g,' ')))assert(t.code.includes('___'),id+' lost source exam form');
  assert.equal(JSON.stringify(t),JSON.stringify(raw(id,seed,role)),id+' unstable');
  const integrated=L.exercise(q,seed,role);assert.equal(integrated.choices.find(o=>o.correct).text,t.answer);assert.equal(integrated.choices.length,t.wrong.length+1);
  signatures.add(t.prompt+'|'+t.code);
 }assert(signatures.size>=3,id);for(let seed=1;seed<=3;seed++)assert.equal(new Set(['method','transfer','proof'].map(role=>{const t=raw(id,seed,role);return t.prompt+'|'+t.code;})).size,3,id+' role conditions repeat');}
 assert.equal(JSON.stringify(course),before);
});

test('LCS choices: independent dynamic programming, recursion termination and bounds',()=>{
 const words=['','A','B','AA','AB','BA','BB','ABA','BAB','AAB','BBA'];
 for(let seed=1;seed<=3;seed++){const t=raw('B-2024A-7',seed);for(const [index,choice] of [t.answer,...t.wrong].entries()){let failures=0;for(const s of words)for(const r of words){const actual=safe(()=>simulateLcs(s,r,parts(choice)));if(!same(actual,referenceLcs(s,r)))failures++;}assert.equal(failures===0,index===0,choice);}}
});

test('Maclaurin choices: independent factorial-series evaluation, including zero and first small term',()=>{
 for(const [id,cos] of [['B-2024S-16',false],['B-2025S-14',true]])for(let seed=1;seed<=9;seed++){
  const t=raw(id,seed),xs=cos?[0,15,30,60,90,t.audit.input.x]:[0,.25,.5,1,1.5,t.audit.input.x];
  for(const [index,ch] of [t.answer,...t.wrong].entries()){let failed=0;for(const x of xs){const actual=safe(()=>runSeries(x,t.audit.input.eps,cos,parts(ch))),expected=seriesReference(x,t.audit.input.eps,cos);if(!close(actual,expected))failed++;}assert.equal(failed===0,index===0,id+' '+ch);}
 }
});

test('Markov choices: independent enumeration of all paths, orientation and exact number of transitions',()=>{
 for(let seed=1;seed<=9;seed++){const t=raw('B-2024A-15',seed),{P,days}=t.audit.input,expected=referenceMarkov(P,days);for(const [index,ch] of [t.answer,...t.wrong].entries()){const actual=safe(()=>runMarkov(P,days,parts(ch)));assert.equal(matrixClose(actual,expected),index===0,ch);}}
});

test('risky positional algorithm options: execute every proposed expression against independent witnesses',()=>{
 const examples={
  palBound:[['',1],['A',1],['AA',1],['AB',1],['ABCA',1],['ABBA',1],['ABCBA',2],['ABCCBA',3],['ABDCBA',2]],
  palMove:['','A','AA','AB','ABCA','ABBA','ABCBA','ABCCBA','ABDCBA'],
  hamming:[['AA','AA'],['AB','AB'],['AB','AX'],['ABA','AXA'],['ABC','AXY'],['AB','A']],
  hammingExtended:[['','A'],['AB','AX'],['AB','AB'],['AB','A'],['ABCA','AX']],
  substring:[['A','A'],['AB','AB'],['AX','AB'],['AXX','ABC'],['ABABAC','BAC'],['BAC','C'],['A','AB']],
  maxSubarray:[[5],[-2],[-5,4],[2,3],[-1,-4,-2],[-2,3,-1,4,-9]],
  isomorphic:[['AA','BB'],['AB','CC'],['AA','BC'],['AB','CD'],['ABA','CDC'],['AA','B']],
  jaccard:[[[1],[1]],[[1],[1,2]],[[1,2],[2,3,4]],[[],[1]],[[1],[]]],
  magic:[[[8,1,6],[3,5,7],[4,9,2]],[[1,2,5],[4,9,6],[3,8,7]],[[1,2,3],[4,5,6],[7,8,9]]],
  percentile:[[80,20],[10,20,30],[30,30,10],[0,100,50]],
  idf:[{term:'code',corpus:['code code','code','quiet']},{term:'code',corpus:['quiet green','code']},{term:'code',corpus:['quiet','code code code']}],
  ngrams:[{words:['a','b','c'],n:1},{words:['a','b','c'],n:2},{words:['a','b','c'],n:3}],
  hash:[{size:5,key:9,occupied:[5,1],empty:2},{size:7,key:20,occupied:[7,1,2],empty:3}],
  email:['ab@c','hi ab@c','a@b@c','@a a@','x_y@ab.net; z@q'],
 };
 function solve(kind,input,p,t){
  if(kind==='palBound'){const [s,first]=input,env={str:Array(first-1).fill('Z').concat([...s]),first,last:first+s.length-1,len:s.length,i:first,j:first+s.length-1};let comparisons=0;while(E(p[0],env)){if(++comparisons>30)throw Error('loop');if(E('str[i]',env)!==E('str[j]',env))return {value:false,comparisons};env.i++;env.j--;}return {value:true,comparisons};}
  if(kind==='palMove'){const s=input,env={s:[...s],left:1,right:s.length};for(let fuel=0;fuel<30;fuel++){if(!(env.left<env.right))return true;const condition=E(p[0],env);if(t.audit.input.inverted?condition:!condition)return false;env.left++;assign(p[1],env);}throw Error('loop');}
  if(kind==='hamming'){const [s,t2]=input;if(s.length!==t2.length)return -1;const invert=t.audit.input.invert,env={s1:[...s],s2:[...t2],cnt:invert?s.length:0};for(let i=1;i<=s.length;i++){env.i=i;if(E(p[0],env))env.cnt+=invert?-1:1;}return env.cnt;}
  if(kind==='hammingExtended'){const [s,t2]=input,env={s1:[...s],s2:[...t2],length1:s.length,length2:t2.length,distance:0,minLength:s.length,remainingLength:Math.abs(s.length-t2.length)};if(E(p[0],env))env.minLength=t2.length;for(let i=1;i<=env.minLength;i++){env.i=i;if(E('s1[i] '+p[1]+' s2[i]',env))env.distance++;}return E(p[2],env);}
  if(kind==='substring'){const [s,r]=input,env={str:[...s],seq:[...r],seqlen:r.length};if(r.length>s.length)return false;for(let i=1;i<=s.length-r.length+1;i++){env.i=i;env.j=1;while(env.j<=r.length){if(E(p[0],env)!==r[env.j-1])break;env.j++;}if(E(p[1],env))return true;}return false;}
  if(kind==='maxSubarray'){const T=input,env={T,n:T.length,maxSum:T[0]-1};for(let i=1;i<=T.length;i++){env.i=i;let sum=0;for(let j=E(p[0],env);j<=T.length;j++){env.j=j;sum+=E('T[j]',env);if(sum>env.maxSum){env.maxSum=sum;env.first=i;env.last=E(p[1],env);}}}return [env.maxSum,env.first,env.last];}
  if(kind==='isomorphic'){const [s,r]=input;if(s.length!==r.length)return false;const env={s1:[...s],s2:[...r]};for(let i=1;i<s.length;i++)for(let j=i+1;j<=s.length;j++){env.i=i;env.j=j;if((s[i-1]===s[j-1]&&E(p[0],env))||(s[i-1]!==s[j-1]&&E(p[1],env)))return false;}return true;}
  if(kind==='jaccard'){const [A,B]=input,env={nA:A.length,nB:B.length};let u=E(p[0],env),i=0;for(const x of A){if(B.includes(x))i++;else u++;}const result=i/u;if(!Number.isFinite(result))throw Error('divide by zero');return result;}
  if(kind==='magic'){const m=input,r=m.map(r=>r.reduce((a,b)=>a+b,0)),col=m[0].map((_,j)=>m.reduce((s,r)=>s+r[j],0)),d=m[0][0]+m[1][1]+m[2][2],d2=m[0][2]+m[1][1]+m[2][0];if(d!==d2)return false;for(let k=1;k<=3;k++)if(E(p[0],{rowSum:r,colSum:col,dia1Sum:d,k}))return false;return true;}
  if(kind==='percentile'){const arr=input,n=arr.length,out=[];for(let i=1;i<=n;i++){const env={arr,n,i,count:0};for(let j=1;j<=E(p[0],env);j++){env.j=j;if(E('arr[i] > arr[j]',env))env.count++;}out.push(E(p[1],env));}return out;}
  if(kind==='idf'){const {term,corpus}=input,negative=t.audit.input.negative,env={term,corpus,numDocs:corpus.length,termCount:negative?corpus.length:0};for(let i=1;i<=corpus.length;i++){env.i=i;env.words=corpus[i-1].split(' ');env.isContainsTerm=false;for(let j=1;j<=env.words.length;j++){env.j=j;if(E(p[0],env)){env.isContainsTerm=true;break;}}if(E(p[1],env))env.termCount+=negative?-1:1;}return env.termCount;}
  if(kind==='ngrams'){const {words,n}=input,env={words,n,length:words.length},out=[];for(let i=1;i<=E(p[0],env);i++){env.i=i;const row=[];for(let j=i;j<=E(p[1],env);j++){env.j=j;row.push(E('words[j]',env));}out.push(row);}return out;}
  if(kind==='hash'){const {size,key,occupied}=input,env={size,key,index:key%size+1,hashTable:Array.from({length:size},(_,i)=>occupied.includes(i+1)?[100+i,7]:undefined)};for(let fuel=0;fuel<30;fuel++){if(!E(p[0],env))return env.index;if(env.index===size)assign(p[1],env);else env.index++;}throw Error('loop');}
  if(kind==='email'){const txt=input;let index=1,out=[];for(let fuel=0;fuel<txt.length+1;fuel++){const at=txt.indexOf('@',index-1)+1;if(!at)return out;const env={index,atIndex:at},match=p[0].match(/^(increase|decrease) i from (.+) to (.+)$/);if(!match)throw Error('header');let candidate='',i=E(match[2],env),end=E(match[3],env),delta=match[1]==='increase'?1:-1;for(;delta>0?i<=end:i>=end;i+=delta){if(i<1||i>txt.length)throw Error('bounds');if(!/[A-Za-z0-9._-]/.test(txt[i-1]))break;candidate=txt[i-1]+candidate;}let domain='';if(candidate){for(let j=at;j<txt.length&&/[A-Za-z0-9._-]/.test(txt[j]);j++)domain+=txt[j];if(domain)out.push(candidate+'@'+domain);}index=at+1;}throw Error('loop');}
 }
 function expected(kind,input){
  if(kind==='palBound'){const [s]=input;let comparisons=0;for(let i=0;i<Math.floor(s.length/2);i++){comparisons++;if(s[i]!==s[s.length-1-i])return {value:false,comparisons};}return {value:true,comparisons};}
  if(kind==='palMove')return pal(input);
  if(kind==='hamming'){const [s,t]=input;return s.length!==t.length?-1:hamming(s,t);}
  if(kind==='hammingExtended')return hamming(...input);
  if(kind==='substring')return input[0].includes(input[1]);
  if(kind==='maxSubarray'){let all=[];for(let i=0;i<input.length;i++)for(let j=i;j<input.length;j++)all.push([input.slice(i,j+1).reduce((s,x)=>s+x,0),i+1,j+1]);all.sort((a,b)=>b[0]-a[0]||a[1]-b[1]||a[2]-b[2]);return all[0];}
  if(kind==='isomorphic'){const [s,t]=input;if(s.length!==t.length)return false;const forward=new Map(),back=new Map();for(let i=0;i<s.length;i++){if(forward.has(s[i])&&forward.get(s[i])!==t[i]||back.has(t[i])&&back.get(t[i])!==s[i])return false;forward.set(s[i],t[i]);back.set(t[i],s[i]);}return true;}
  if(kind==='jaccard'){const [a,b]=input;return a.filter(x=>b.includes(x)).length/new Set([...a,...b]).size;}
  if(kind==='magic'){const m=input;const lines=[...m,...m[0].map((_,j)=>m.map(r=>r[j])),m.map((r,i)=>r[i]),m.map((r,i)=>r[2-i])];return lines.every(line=>line.reduce((a,b)=>a+b,0)===15);}
  if(kind==='percentile')return input.map(x=>100*input.filter(y=>y<x).length/(input.length-1));
  if(kind==='idf')return input.corpus.filter(d=>new Set(d.split(' ')).has(input.term)).length;
  if(kind==='ngrams')return Array.from({length:input.words.length-input.n+1},(_,i)=>input.words.slice(i,i+input.n));
  if(kind==='hash')return input.empty;
  if(kind==='email'){const out=[];for(let at=0;at<input.length;at++)if(input[at]==='@'){const left=input.slice(0,at).match(/[A-Za-z0-9._-]+$/)?.[0],right=input.slice(at+1).match(/^[A-Za-z0-9._-]+/)?.[0];if(left&&right)out.push(left+'@'+right);}return out;}
 }
 for(const id of ids)for(let seed=1;seed<=3;seed++){
  const t=raw(id,seed),kind=t.audit.kind;if(!examples[kind])continue;
  for(const [index,choice] of [t.answer,...t.wrong].entries()){let failures=0;for(const input of examples[kind]){const a=safe(()=>solve(kind,input,parts(choice),t)),b=expected(kind,input);if(!same(a,b))failures++;}assert.equal(failures===0,index===0,id+' '+choice);}
 }
});

test('remaining numeric and expression families: independent calculation of answer and all distractors',()=>{
 for(const id of ids)for(let seed=1;seed<=30;seed++){
  const t=raw(id,seed),{kind,input}=t.audit,p=parts(t.answer);
  let result;
  if(kind==='cosSim'){const {a,b,digits}=input;let dot=0,la=0,lb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];la+=a[i]**2;lb+=b[i]**2;}result=round(dot/(Math.sqrt(la)*Math.sqrt(lb)),digits);}
  if(kind==='ranks')result=v(input.q.map(q=>input.a[Math.floor(q*(input.a.length-1))]));
  if(kind==='minkowski'){const ds=input.a.map((x,i)=>Math.abs(x-input.b[i]));result=comb([round(ds.reduce((s,x)=>s+x,0)),round(Math.hypot(...ds))]);}
  if(kind==='rectangle')result='('+input.base.map((x,i)=>x+input.times*input.other[i]).join(', ')+')';
  if(kind==='calls'){const events=[];const call=name=>{if(name==='proc3()')events.push('C');else for(const line of input.inside)line==='proc3()'?call(line):events.push('B');};for(const line of input.orders)line.startsWith('output')?events.push('A'):call(line);result=events.join(', ');}
  if(kind==='bow'){const counts=doc=>input.vocabulary.map(w=>doc.reduce((n,x)=>n+Number(x.toLowerCase()===w),0));result=comb([v(counts(input.d1)),v(counts(input.d2))]);}
  if(result!==undefined){assert.equal(t.answer,result,id);for(const wrong of t.wrong)assert.notEqual(wrong,result,id);}
  if(kind==='cohort'){const cases=[input,{N:[100,1000],P:[[.7,.1],[.3,.9]]}];for(const [i,ch] of [t.answer,...t.wrong].entries()){const pp=parts(ch);let bad=0;for(const env of cases){const val=pp.map(x=>safe(()=>E(x,env))),expected=env.P.map(row=>row[0]*env.N[0]+row[1]*env.N[1]);if(!same(val,expected))bad++;}assert.equal(bad===0,i===0,ch);}}
  if(kind==='geo'){for(const [i,ch] of [t.answer,...t.wrong].entries()){const pp=parts(ch);const product=36,n=2,ans=safe(()=>E('pow('+pp.join(', ')+')',{product,n}));assert.equal(close(ans,6),i===0,ch);}}
  if(kind==='sqrtSum'){for(const [i,ch] of [t.answer,...t.wrong].entries())assert.equal(close(safe(()=>E(ch,{x:4,y:9})),25),i===0,ch);}
  if(kind==='manhattan'){for(const [i,ch] of [t.answer,...t.wrong].entries()){let bad=0;for(const [S,T] of [[[2],[2]],[[1],[4]],[[1,4],[4,1]]]){const env={S,T,p:0};for(let index=1;index<=S.length;index++){env.i=index;assign(ch,env);}if(env.p!==S.reduce((s,x,k)=>s+Math.abs(x-T[k]),0))bad++;}assert.equal(bad===0,i===0,ch);}}
  if(kind==='quadReal'){for(const [i,ch] of [t.answer,...t.wrong].entries()){let bad=0;for(const env of [{a:1,b:-3,c:2},{a:1,b:-4,c:4}]){const pp=parts(ch);env.discriminant=E(pp[0],env);const output=E(pp[1],env)?['two',(-env.b+Math.sqrt(env.discriminant))/(2*env.a),(-env.b-Math.sqrt(env.discriminant))/(2*env.a)]:E(pp[2],env)?['double',-env.b/(2*env.a)]:[];const expected=env.c===2?['two',2,1]:['double',2];if(!same(output,expected))bad++;}assert.equal(bad===0,i===0,ch);}}
  if(kind==='quadComplex'){for(const [i,ch] of [t.answer,...t.wrong].entries()){const pp=parts(ch);assert.equal(close(safe(()=>E(pp[0],{b:2})),2)&&close(safe(()=>E(pp[1],{val:-1})),1),i===0,ch);}}
  if(kind==='craps'){for(const [i,ch] of [t.answer,...t.wrong].entries()){const pp=parts(ch);let bad=0;for(const newsum of [5,input.point,7])if(E(pp[0],{newsum,point:input.point})!==(newsum!==input.point&&newsum!==7))bad++;const env={wins:48,losses:52,n:100,pt:244/495,result:.48};if(!close(E(pp[1],env),.48)||!close(Math.abs(E(pp[2],env)),Math.abs(.48-env.pt)/env.pt))bad++;assert.equal(bad===0,i===0,ch);}}
 }
});
