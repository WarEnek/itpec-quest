import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url),overlay='integration/lessons-zz-practice-math.js';
const ids=['B-2024S-12','B-2024S-14','B-2024S-15','B-2024S-16','B-2024A-1','B-2024A-5','B-2024A-6','B-2024A-7','B-2024A-12','B-2024A-13','B-2024A-14','B-2024A-15','B-2024A-16','B-2025S-5','B-2025S-12','B-2025S-13','B-2025S-14','B-2025S-15','B-2025S-16','B-2025A-6','B-2025A-12','B-2025A-14','B-2025A-15','B-2025A-16','B-2026S-3','B-2026S-5','B-2026S-6','B-2026S-12','B-2026S-13','B-2026S-14','B-2026S-15'];
const ctx=vm.createContext({});
// Deliberately isolate this slice: other agents' practice overlays need not exist.
const files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)&&!n.startsWith('lessons-zz-')).sort().map(n=>'integration/'+n)];
for(const f of files)vm.runInContext(fs.readFileSync(new URL(f,root),'utf8'),ctx,{filename:f});
const L=ctx.QuestLessons,K=ctx.ChallengeKit,course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));
const plain=x=>JSON.parse(JSON.stringify(x));
function context(id,seed,role){const q=course.questions.find(q=>q.id===id),r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1));return{q,seed,role,r,int,pick:a=>a[int(0,a.length-1)]};}
const seeds=Array.from({length:24},(_,i)=>parseInt(K.hash('practice-math-real-attempt|'+i),36)>>>0);
const normalized=s=>s.replace(/\s+/g,'').replace(/^[ABC]:/,'');
const before=new Map(ids.map(id=>{const e=L.entries.get(id);return[id,{generate:e.generate,examGenerate:e.examGenerate,guide:e.guide,solution:e.solution,samples:seeds.slice(0,3).map(seed=>({legacy:plain(e.generate(context(id,seed,'transfer'))),exam:plain(e.examGenerate(context(id,seed,'transfer')))}))}];}));
vm.runInContext(fs.readFileSync(new URL(overlay,root),'utf8'),ctx,{filename:overlay});
const raw=(id,seed,role='transfer')=>plain(L.entries.get(id).practiceGenerate(context(id,seed,role)));

// Small independent pseudocode interpreter: candidate text is actually inserted
// into the displayed program. No generator audit answer/formula is consulted.
function split(s){const out=[];let start=0,depth=0,quote=false;for(let i=0;i<s.length;i++){if(s[i]==='"')quote=!quote;if(quote)continue;if('([{'.includes(s[i]))depth++;if(')]}'.includes(s[i]))depth--;if(s[i]===','&&!depth){out.push(s.slice(start,i).trim());start=i+1;}}out.push(s.slice(start).trim());return out;}
function E(s,env,funcs={}){
 const at=(name,...ix)=>{funcs.observeAccess?.(name,ix);let a=env[name];for(const i of ix){if(!Array.isArray(a)&&typeof a!=='string'||!Number.isInteger(i)||i<1||i>a.length)throw Error('bounds '+name+' '+i);a=a[i-1];}return a;};
 let text=s.replace(/([A-Za-z]\w*)\[([^\]]+)\]/g,(_,name,ix)=>`at("${name}",${ix})`).replaceAll('{','[').replaceAll('}',']')
  .replace(/\bnumber of elements in (\w+)/g,'length($1)')
  .replace(/([\w.]+) ÷ (\([^)]+\)|[\w.]+)/g,'trunc($1 / $2)')
  .replaceAll('×','*').replaceAll('≠','!==').replaceAll('≤','<=').replaceAll('≥','>=')
  .replace(/(?<![!<>=])=(?!=)/g,'===').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||').replace(/\bnot\b/g,'!').replace(/\bmod\b/g,'%');
 const helpers={at,abs:Math.abs,sqrt:Math.sqrt,pow:Math.pow,min:Math.min,max:Math.max,log:Math.log,trunc:Math.trunc,length:a=>a.length,copy:plain,split:s=>s?s.split(' '):[],firstKey:a=>a?.[0],isValid:x=>/^[A-Za-z0-9._-]$/.test(x),getChar:(s,i)=>{if(i<1||i>s.length)throw Error('bounds char');return s[i-1];},findSubstring:(s,t,i)=>s.indexOf(t,i-1)+1,...funcs};
 const scope={...helpers,...env};return Function(...Object.keys(scope),'return ('+text+');')(...Object.values(scope));
}
function parse(code){
 const lines=code.split('\n').map(s=>s.trim()).filter(Boolean);const header=lines.shift();let p=0;
 function block(stops=[]){const nodes=[];while(p<lines.length&&!stops.some(s=>lines[p].startsWith(s))){const line=lines[p++];
  if(line.startsWith('if (')){const branches=[];let cond=line.slice(4,-1);for(;;){branches.push([cond,block(['elseif','else','endif'])]);const end=lines[p++];if(end==='endif')break;if(end==='else'){branches.push([null,block(['endif'])]);p++;break;}cond=end.slice(8,-1);}nodes.push({type:'if',branches});}
  else if(line.startsWith('for (')){const m=line.match(/^for \((increase|decrease) (\w+) from (.+) to (.+) by 1\)$/);if(!m)throw Error('for parse '+line);const body=block(['endfor']);p++;nodes.push({type:'for',m,body});}
  else if(line.startsWith('while (')){const body=block(['endwhile']);p++;nodes.push({type:'while',cond:line.slice(7,-1),body});}
  else if(line==='do'){const body=block(['while (']);const cond=lines[p++].slice(7,-1);nodes.push({type:'do',cond,body});}
  else nodes.push({type:'line',line});
 }return nodes;}
 return{header,nodes:block()};
}
const RETURN=Symbol('return'),BREAK=Symbol('break');
function execute(code,input,funcs={}){
 const ast=parse(code),output=[];let fuel=20000;
 function invoke(env){
  function assign(line){const [target,value]=line.split(' ← '),v=E(value,env,local);if(target.includes('[')){const m=target.match(/^(\w+)\[(.+)\]$/),ix=split(m[2]).map(x=>E(x,env,local));let a=env[m[1]];for(const [j,i] of ix.entries()){if(i<1||i>a.length)throw Error('assign bounds');if(j===ix.length-1)a[i-1]=v;else a=a[i-1];}}else env[target]=v;}
  const local={...funcs};if(ast.header.includes(' lcs('))local.lcs=(s,t,m,n)=>invoke({str1:s,str2:t,m,n}).value;
  function run(nodes){for(const node of nodes){if(--fuel<0)throw Error('nontermination');let result;
   if(node.type==='if'){for(const [cond,body] of node.branches)if(cond===null||E(cond,env,local)){result=run(body);break;}}
   else if(node.type==='for'){const [,direction,name,start,end]=node.m,a=E(start,env,local),b=E(end,env,local),d=direction==='increase'?1:-1;for(env[name]=a;d>0?env[name]<=b:env[name]>=b;env[name]+=d){if(--fuel<0)throw Error('nontermination');result=run(node.body);if(result?.type===BREAK){result=undefined;break;}if(result)break;}}
   else if(node.type==='while'||node.type==='do'){let first=true;while(node.type==='do'&&first||E(node.cond,env,local)){first=false;if(--fuel<0)throw Error('nontermination');result=run(node.body);if(result?.type===BREAK){result=undefined;break;}if(result)break;}}
   else{const line=node.line;if(line==='break')result={type:BREAK};else if(line.startsWith('return '))result={type:RETURN,value:E(line.slice(7),env,local)};
    else if(line.startsWith('output '))output.push(split(line.slice(7)).map(x=>E(x,env,local)));
    else if(/^(integer|real|string|boolean)( \[.*?\])?: /.test(line)){const rest=line.replace(/^(integer|real|string|boolean)( \[.*?\])?: /,'');for(const part of split(rest)){if(part.includes(' ← '))assign(part);else env[part]=undefined;}}
    else if(line.startsWith('prepend ')){const m=line.match(/^prepend (.+) to (\w+)$/);env[m[2]]=E(m[1],env,local)+env[m[2]];}
    else if(line.startsWith('append ')){const m=line.match(/^append (.+) to (\w+)$/);if(Array.isArray(env[m[2]]))env[m[2]].push(E(m[1],env,local));else env[m[2]]+=E(m[1],env,local);}
    else if(line.includes(' ← '))assign(line);else throw Error('unknown '+line);
   }
   if(result)return result;
  }}
  return run(ast.nodes)||{value:output};
 }
 return invoke(plain(input)).value;
}
const safe=fn=>{try{return fn();}catch{return undefined;}};
function equal(a,b){if(typeof a==='number'&&typeof b==='number')return Number.isFinite(a)&&Math.abs(a-b)<1e-9;if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((x,i)=>equal(x,b[i]));return a===b;}
const allWords=['','A','B','AA','AB','BA','BB','ABA','ABB','BAA','ABBA','ABCA','AAAA'];
const pal=s=>s===[...s].reverse().join('');
function lcs(s,t){const subs=[''];for(const ch of s)for(const sub of subs.slice())subs.push(sub+ch);return Math.max(...subs.filter(sub=>{let i=0;for(const ch of t)if(ch===sub[i])i++;return i===sub.length;}).map(s=>s.length));}
function factorialSeries(x,eps,cos){let sum=0;for(let k=0;k<40;k++){const n=2*k+(cos?0:1);let f=1;for(let j=2;j<=n;j++)f*=j;const term=(-1)**k*x**n/f;sum+=term;if(Math.abs(term)<=eps)return sum;}throw Error('oracle');}
function maxSubarray(T){let best=-Infinity,first,last;for(let i=0;i<T.length;i++)for(let j=i;j<T.length;j++){const s=T.slice(i,j+1).reduce((a,b)=>a+b,0);if(s>best){best=s;first=i+1;last=j+1;}}return[[best,first,last]];}
function markov(P,days){const R=P.map(r=>r.map(()=>0));function paths(start,pos,n,prob){if(!n){R[start][pos]+=prob;return;}for(let j=0;j<3;j++)paths(start,j,n-1,prob*P[pos][j]);}for(let i=0;i<3;i++)paths(i,i,days,1);return R;}
function magic(m){const lines=[...m,...[0,1,2].map(j=>m.map(r=>r[j])),[m[0][0],m[1][1],m[2][2]],[m[0][2],m[1][1],m[2][0]]];return lines.every(r=>r.reduce((s,x)=>s+x,0)===15);}
const pairCases=allWords.flatMap(s=>allWords.map(t=>({s,t})));
function cases(t){const {kind,inputs,mode}=t.audit;const mk=(env,want,funcs={})=>({env,want,funcs});switch(kind){
 case 'palBound':return allWords.filter(s=>s).flatMap(s=>[mk({str:s,first:1,last:s.length},pal(s)),mk({str:'X'+s+'Y',first:2,last:s.length+1},pal(s))]);
 case 'palMove':return allWords.map(s=>mk({s},pal(s)));
 case 'ngrams':return [1,2,3,4].map(n=>mk({n,text:'a b c d'},Array.from({length:5-n},(_,i)=>[['a','b','c','d'].slice(i,i+n).join(' ')+' '])));
 case 'sinSeries':case 'cosSeries':return [0,.5,1,1.7,2].map(x=>mk({x,epsi:1e-6},factorialSeries(x,1e-6,kind==='cosSeries')));
 case 'cohort':return [[.3,.1,[100,1000]],[0,1,[0,100]],[1,0,[10,20]]].map(([pc,pb,N])=>mk({pc,pb,N},[[(1-pc)*N[0]+pb*N[1],pc*N[0]+(1-pb)*N[1]]]));
 case 'geo':return [[4,9],[3],[2,8,4],[1,1]].map(dataArray=>mk({dataArray},Math.exp(dataArray.map(Math.log).reduce((a,b)=>a+b,0)/dataArray.length)));
 case 'quadReal':return [[1,-3,2],[1,-4,4],[2,-8,8]].map(([a,b,c])=>{const D=b*b-4*a*c;return mk({a,b,c},D===0?[['double root',-b/(2*a)]]:[[(-b+Math.sqrt(D))/(2*a),(-b-Math.sqrt(D))/(2*a)]]);});
 case 'lcs':return pairCases.map(({s,t})=>mk({str1:s,str2:t,m:s.length,n:t.length},lcs(s,t)));
 case 'hash':return [[4,3,[4,1]],[4,0,[1]],[4,2,[3,4]]].map(([size,key,occupied])=>{const hashTable=Array.from({length:size},(_,i)=>occupied.includes(i+1)?[100+i,0]:null);let ix=key%size+1;while(occupied.includes(ix))ix=ix%size+1;return mk({size,key,data:42,hashTable},ix);});
 case 'markov':return [inputs.P,[[.1,.3,.6],[.5,.4,.1],[.2,.7,.1]]].map(pmat=>mk({pmat},markov(pmat,inputs.days)));
 case 'hammingExtended':return pairCases.map(({s,t})=>mk({s1:s,s2:t},[...s].slice(0,Math.min(s.length,t.length)).filter((x,i)=>x!==t[i]).length+Math.abs(s.length-t.length)));
 case 'sqrtSum':return [[4,9],[1,1],[.25,4]].map(([x,y])=>mk({x,y},x+y+2*Math.sqrt(x*y)));
 case 'hamming':return pairCases.map(({s,t})=>mk({s1:s,s2:t},s.length===t.length?[...s].filter((x,i)=>x!==t[i]).length:-1));
 case 'maxSubarray':return [[2,3],[-2],[-5,4],[5],[1,-1,1],inputs.T].map(T=>mk({T},maxSubarray(T)));
 case 'craps':{
  // Fixed dice streams, not probability estimates: each terminating game must
  // consume exactly its stream. Includes initial wins/losses and point/7 exits.
  const games=[[7],[2],[4,5,4],[4,7],[6,8,6],[9,5,7],[11]],sums=games.flat(),wins=4,pt=244/495;
  let cursor=0,half=false;const random_int=()=>{const s=sums[cursor];if(s===undefined)throw Error('extra throw');if(!half){half=true;return Math.max(1,s-6);}half=false;cursor++;return Math.min(6,s-1);};
  return[mk({n:games.length},[[wins/games.length,Math.abs(wins/games.length-pt)/pt]],{random_int})];
 }
 case 'substring':return pairCases.filter(({s,t})=>s&&t).map(({s,t})=>mk({str:s,seq:t},s.includes(t)));
 case 'magic':return [[[8,1,6],[3,5,7],[4,9,2]],[[1,6,8],[7,5,3],[2,4,9]],[[2,4,9],[6,8,1],[7,3,5]],[[1,2,5],[4,9,6],[3,8,7]]].map(m=>mk({m},magic(m)));
 case 'idf':return [['code code','code','quiet'],['quiet','code','code'],['code code','quiet'],['quiet'],['code']].map(corpus=>mk({term:'code',corpus},Math.log(corpus.length/(1+corpus.filter(s=>s.split(' ').includes('code')).length))));
 case 'jaccard':return [[[1],[1]],[[1],[1,2]],[[1,3],[1]],[[2],[1,2]],[[],[1]],[[1],[]]].map(([A,B])=>mk({A,B},A.filter(x=>B.includes(x)).length/new Set([...A,...B]).size));
 case 'manhattan':return [[[2],[2]],[[1],[4]],[[0,0],[1,4]],[[1,4],[4,1]]].map(([S,T])=>mk({S,T,n:S.length},S.reduce((s,x,i)=>s+Math.max(x-T[i],T[i]-x),0)));
 case 'quadComplex':return [[1,-4,4],[2,-8,8],[1,-4,5],[1,-4,3]].map(([a1,b1,c1])=>{const b=-b1/(2*a1),val=b*b-c1/a1;return mk({a1,b1,c1},val===0?[['double root',b]]:val>0?[[b+Math.sqrt(val),b-Math.sqrt(val)]]:[[b,Math.sqrt(-val),'i'],[b,-Math.sqrt(-val),'i']]);});
 case 'isomorphic':return pairCases.map(({s,t})=>{const f=new Map(),b=new Map();let valid=s.length===t.length;for(let i=0;i<s.length&&valid;i++){if(f.has(s[i])&&f.get(s[i])!==t[i]||b.has(t[i])&&b.get(t[i])!==s[i])valid=false;f.set(s[i],t[i]);b.set(t[i],s[i]);}return mk({s1:s,s2:t},valid);}).concat([mk({s1:'AAB',s2:'BCD'},false),mk({s1:'AA',s2:'BC'},false),mk({s1:'AB',s2:'CC'},false)]);
 case 'email':return ['ab@cd','a@b@c','hello aa.bb@site-1.org end','@a a@','ab@cd x@y','aa@@bb'].map(txt=>{const result=[];for(let i=0;i<txt.length;i++)if(txt[i]==='@'){let a=i-1,b=i+1;while(a>=0&&/[A-Za-z0-9._-]/.test(txt[a]))a--;while(b<txt.length&&/[A-Za-z0-9._-]/.test(txt[b]))b++;if(a<i-1&&b>i+1)result.push(txt.slice(a+1,b));}return mk({txt},result);});
 case 'percentile':return [[80,20],[20,20],[10,20,30],inputs.arr].map(arr=>mk({arr},arr.map(x=>100*arr.filter(y=>y<x).length/(arr.length-1))));
 default:throw Error('missing cases '+kind+' '+mode);
}}

const round=(n,p=4)=>Number(n.toFixed(p)).toString(),vec=a=>'{'+a.join(', ')+'}',combo=a=>a.map((x,i)=>'ABC'[i]+': '+x).join('; ');
function outputOracle(t){const a=t.audit.inputs;switch(t.audit.kind){
 case 'cosSim':{let dot=0;for(let i=0;i<a.a.length;i++)dot+=a.a[i]*a.b[i];return round(dot/(Math.hypot(...a.a)*Math.hypot(...a.b)),3);}
 case 'ranks':return vec(a.q.map(q=>a.a[Math.floor(q*(a.a.length-1))]));
 case 'minkowski':return combo([round(a.a.reduce((s,x,i)=>s+Math.abs(x-a.b[i]),0)),round(Math.hypot(...a.a.map((x,i)=>x-a.b[i])))]);
 case 'rectangle':return '('+a.base.map((x,i)=>x+a.times*a.other[i]).join(', ')+')';
 case 'calls':{const emit=[];for(const l of a.orders){if(l==='proc2()')for(const sub of a.inside)emit.push(sub==='proc3()'?'C':'B');else emit.push(l==='proc3()'?'C':'A');}return emit.join(', ');}
 case 'bow':return combo([a.d1,a.d2].map(d=>vec(a.vocabulary.map(w=>d.map(s=>s.toLowerCase()).filter(s=>s===w).length))));
 default:throw Error('output oracle missing');
}}

test('math practice covers exactly 31 origins; immutable legacy/exam functions, data and raw identities',()=>{
 assert.equal(ids.length,31);
 assert.deepEqual([...L.entries].filter(([,e])=>e.practiceGenerate).map(([id])=>id).sort(),[...ids].sort());
 for(const id of ids){const e=L.entries.get(id),b=before.get(id);for(const key of ['generate','examGenerate','guide','solution'])assert.equal(e[key],b[key],id+' '+key);for(const [i,seed] of seeds.slice(0,3).entries()){assert.deepEqual(plain(e.generate(context(id,seed,'transfer'))),b.samples[i].legacy);assert.deepEqual(plain(e.examGenerate(context(id,seed,'transfer'))),b.samples[i].exam);}}
});

test('24 hashed seeds per role: 3+ normalized meaningful answers, deterministic exam shape and own metadata',()=>{
 for(const id of ids)for(const role of ['method','transfer','proof']){const answers=new Set();for(const seed of seeds){const t=raw(id,seed,role),old=L.entries.get(id).examGenerate(context(id,seed,role));assert.equal(t.format,'exam');assert.equal(t.audit.schema,'practice-math-v2');assert.equal(t.audit.origin,id);assert.equal(t.audit.role,role);assert.equal(t.code.includes('___'),old.code.includes('___'),id+' changed question type');assert.equal(new Set([t.answer,...t.wrong].map(normalized)).size,t.wrong.length+1);assert(t.wrong.length>=3);assert(t.steps.length>=8);assert.deepEqual(t,raw(id,seed,role));for(const wrong of t.wrong)assert(t.steps.some(s=>s.title.includes(wrong)&&s.text.length>10),id+' unexplained distractor');answers.add(normalized(t.answer));}assert(answers.size>=3,id+' '+role+' diversity '+answers.size);}
});

test('candidate programs independently execute against oracles; exactly one universally valid choice',()=>{
 for(const id of ids){const modes=new Map();for(const seed of seeds){const t=raw(id,seed);modes.set(t.audit.mode,t);}assert.equal(modes.size,3,id);
  for(const t of modes.values()){
   if(!t.code.includes('___')){const expected=outputOracle(t);assert.equal(t.answer,expected,id);assert(!t.wrong.includes(expected),id);continue;}
   const choices=[t.answer,...t.wrong],valid=choices.map(choice=>cases(t).every(({env,want,funcs})=>{let reads=0;const got=safe(()=>execute(t.code.replace('___A___',choice),env,{...funcs,observeAccess:()=>reads++}));return equal(got,want)&&(t.audit.kind!=='palBound'||!want||reads===2*Math.floor((env.last-env.first+1)/2));}));
   assert.deepEqual(valid,[true,...t.wrong.map(()=>false)],id+' mode '+t.audit.mode+' '+JSON.stringify(choices));
  }
 }
});

test('all 24 hashed seeds output answers are independently verified, including every distractor',()=>{
 for(const id of ids)for(const role of ['method','transfer','proof'])for(const seed of seeds){const t=raw(id,seed,role);if(t.code.includes('___'))continue;const expected=outputOracle(t);assert.deepEqual([t.answer,...t.wrong].map(choice=>choice===expected),[true,...t.wrong.map(()=>false)],id+' '+seed+' '+role);}
});

test('counterfactual: genuine blank locations require roots, addition, then square, not relabelled answers',()=>{
 const variants=new Map(seeds.map(seed=>{const t=raw('B-2025S-5',seed);return[t.audit.mode,t];}));
 assert.deepEqual([0,1,2].map(m=>variants.get(m).answer),['pow(x, 0.5)','sx + pow(y, 0.5)','pow(total, 2)']);
 for(const t of variants.values())assert.equal(execute(t.code.replace('___A___',t.answer),{x:4,y:9}),25);
 const square=variants.get(2);
 assert.equal(execute(square.code.replace('___A___','total'),{x:4,y:9}),5);
 assert(square.steps.some(s=>s.title.includes('total')&&s.text.includes('5 вместо 25')));
});
