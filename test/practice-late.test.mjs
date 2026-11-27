/* Local independent pseudocode interpreter adapted from b-exam-alg-late.test.mjs.
 * Executes actual displayed choices; no generator-side validity flags or answer oracle. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),context=vm.createContext({});
const files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)&&!n.startsWith('lessons-zz-')).sort().map(n=>'integration/'+n)];
for(const file of files)vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),context,{filename:file});
const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));
const L=context.QuestLessons,K=context.ChallengeKit;
const ids=['B-2025S-7','B-2025S-8','B-2025S-9','B-2025S-10','B-2025S-11','B-2025A-1','B-2025A-2','B-2025A-3','B-2025A-4','B-2025A-5','B-2025A-7','B-2025A-8','B-2025A-9','B-2025A-10','B-2025A-11','B-2025A-13','B-2026S-1','B-2026S-2','B-2026S-4','B-2026S-7','B-2026S-8','B-2026S-9','B-2026S-10','B-2026S-11','B-2026S-16'];
const roles=['method','transfer','proof'];
const outputIds=new Set(['B-2025S-7','B-2025A-9','B-2026S-1','B-2026S-2']);
const plain=x=>JSON.parse(JSON.stringify(x));
const q=id=>course.questions.find(x=>x.id===id);
function ctx(id,seed,role){
 const r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1));
 return {q:q(id),seed,role,r,int,pick:a=>a[int(0,a.length-1)]};
}
const entriesBefore=new Map([...L.entries].map(([id,e])=>[id,{generate:e.generate,examGenerate:e.examGenerate,guide:e.guide,solution:e.solution,practiceGenerate:e.practiceGenerate}]));
const oldRoutes=new Map();
for(const id of ids)for(const role of roles)for(let seed=1;seed<=24;seed++){
 oldRoutes.set(id+role+seed,JSON.stringify([L.entries.get(id).generate(ctx(id,seed,role)),L.entries.get(id).examGenerate(ctx(id,seed,role)),L.exercise(q(id),seed,role,'legacy'),L.exercise(q(id),seed,role,'exam')]));
}
const dataBefore=JSON.stringify(course);
vm.runInContext(fs.readFileSync(new URL('integration/lessons-zz-practice-late.js',root),'utf8'),context,{filename:'integration/lessons-zz-practice-late.js'});
const raw=(id,seed,role)=>plain(L.entries.get(id).practiceGenerate(ctx(id,seed,role)));
function makeArray(values,base=1){return{array:true,base,values};}
function readIndex(array,index){
 if(typeof array==='string'){assert(Number.isInteger(index)&&index>=1&&index<=array.length,'string bounds');return array[index-1];}
 assert(array?.array,'not an array');assert(Number.isInteger(index)&&index>=array.base&&index<array.base+array.values.length,'array bounds '+index);
 return array.values[index-array.base];
}
function writeIndex(array,index,value){readIndex(array,index);array.values[index-array.base]=value;}
function tokenize(source){
 const result=[];let position=0;
 const re=/\s*("(?:[^"\\]|\\.)*"|\d+|[A-Za-z_]\w*|≠|≤|≥|−|×|÷|[()[\],.+*=<>\-])/y;
 while(position<source.length){re.lastIndex=position;const match=re.exec(source);if(!match){assert(!source.slice(position).trim(),'invalid expression '+source.slice(position));break;}result.push(match[1]);position=re.lastIndex;}
 return result;
}
const precedence={or:1,and:2,'=':3,'≠':3,'<':3,'>':3,'≤':3,'≥':3,'+':4,'−':4,'-':4,'×':5,'*':5,'÷':5,mod:5};
function expression(source){
 const tokens=tokenize(source);let index=0;
 function parse(min=0){
  let token=tokens[index++],node;
  if(token==='('){node=parse();assert.equal(tokens[index++],')');}
  else if(token==='not'||token==='−'||token==='-')node={unary:token,value:parse(6)};
  else if(/^\d+$/.test(token))node={literal:Number(token)};
  else if(token?.startsWith('"'))node={literal:JSON.parse(token)};
  else if(['true','false','undefined'].includes(token))node={literal:token==='undefined'?undefined:token==='true'};
  else {assert(/^[A-Za-z_]\w*$/.test(token||''),'bad token '+token);node={name:token};}
  while(index<tokens.length){
   const op=tokens[index];
   if(op==='['){index++;const subs=[parse()];while(tokens[index]===','){index++;subs.push(parse());}assert.equal(tokens[index++],']');node={index:node,subs};continue;}
   if(op==='.'){index++;node={member:node,key:tokens[index++]};continue;}
   if(op==='('){index++;const args=[];if(tokens[index]!==')'){args.push(parse());while(tokens[index]===','){index++;args.push(parse());}}assert.equal(tokens[index++],')');node={call:node,args};continue;}
   if(!(op in precedence)||precedence[op]<min)break;
   index++;node={op,left:node,right:parse(precedence[op]+1)};
  }
  return node;
 }
 const result=parse();assert.equal(index,tokens.length,'unparsed '+source);return result;
}
function splitComma(text){
 const chunks=[];let level=0,string=false,start=0;
 for(let i=0;i<text.length;i++){
  const ch=text[i];if(ch==='"')string=!string;
  if(!string){if('({['.includes(ch))level++;if(')}]'.includes(ch))level--;if(ch===','&&level===0){chunks.push(text.slice(start,i).trim());start=i+1;}}
 }
 chunks.push(text.slice(start).trim());return chunks;
}
function program(code,parts,base=1){
 if(parts)code=code.replace(/___([ABC])___/g,(_,name)=>parts[name.charCodeAt(0)-65]);
 const env={},funcs={},output=[];let ticks=0,depth=0;
 const lines=code.replace(/; /g,'\n').split('\n').map(x=>x.replace(/\/\/.*$/,'').trim()).filter(Boolean);
 // Consolidate wrapped matrix initializers in the displayed graph code.
 for(let i=0;i<lines.length;i++)if(lines[i].includes('← {')){
  let balance=[...lines[i]].reduce((n,x)=>n+(x==='{')-(x==='}'),0);
  while(balance>0){const next=lines.splice(i+1,1)[0];assert(next,'unclosed array');lines[i]+=' '+next;balance+=[...next].reduce((n,x)=>n+(x==='{')-(x==='}'),0);}
 }
 function block(cursor,stops=[]){
  const nodes=[];
  while(cursor.i<lines.length){const line=lines[cursor.i];if(stops.some(s=>line===s||line.startsWith(s+' ')))break;cursor.i++;
   if(line.startsWith('if (')){
    const arms=[];let cond=line.slice(4,-1);
    while(true){const body=block(cursor,['elseif','else','endif']);arms.push({condition:cond,body});const stop=lines[cursor.i++];if(stop==='endif')break;if(stop==='else'){arms.push({condition:null,body:block(cursor,['endif'])});assert.equal(lines[cursor.i++],'endif');break;}assert(stop?.startsWith('elseif ('));cond=stop.slice(8,-1);}
    nodes.push({type:'if',arms});
   }else if(line.startsWith('while (')){const body=block(cursor,['endwhile']);assert.equal(lines[cursor.i++],'endwhile');nodes.push({type:'while',condition:line.slice(7,-1),body});}
   else if(line.startsWith('for (')){
    const match=line.match(/^for \((increase|decrease) (\w+) from (.+) to (.+) by (.+)\)$/);assert(match,'for '+line);
    const body=block(cursor,['endfor']);assert.equal(lines[cursor.i++],'endfor');nodes.push({type:'for',direction:match[1],name:match[2],start:match[3],end:match[4],step:match[5],body});
   }else nodes.push({type:'line',line});
  }
  return nodes;
 }
 const top=[];for(let i=0;i<lines.length;){
  if(lines[i].startsWith('○ ')){
   const header=lines[i++],match=header.match(/^○ (?:(?:integer|boolean|string|character|ListElement|Node)(?: \[\])?: )?(\w+)\((.*)\)$/);assert(match,'header '+header);
   const start=i;while(i<lines.length&&!lines[i].startsWith('○ '))i++;
   const cursor={i:start};funcs[match[1]]={params:match[2]?splitComma(match[2]).map(x=>x.split(':').at(-1).trim()):[],body:block(cursor,['○'])};
  }else{const cursor={i};top.push(...block(cursor,['○']));i=cursor.i;}
 }
 const builtins={length:x=>typeof x==='string'?x.length:x.values.length,floor:Math.floor,sqrt:Math.sqrt,max:Math.max,pow:(a,b)=>a**b,copy:x=>makeArray(x.values.slice(),x.base),Element:data=>({data,next:undefined}),Queue:()=>{const items=[];return{enqueue:x=>items.push(x),dequeue:()=>{assert(items.length);return items.shift();},isEmpty:()=>items.length===0};}};
 const own=(obj,name)=>Object.hasOwn(obj,name);
 function lookup(scope,name){if(own(scope,name))return scope[name];if(own(env,name))return env[name];if(own(builtins,name))return builtins[name];if(own(funcs,name))return(...args)=>call(name,...args);throw Error('unknown '+name);}
 function ev(node,scope){
  if(own(node,'literal'))return node.literal;
  if(node.name)return lookup(scope,node.name);
  if(node.unary)return node.unary==='not'?!ev(node.value,scope):-ev(node.value,scope);
  if(node.index){let value=ev(node.index,scope);for(const sub of node.subs)value=readIndex(value,ev(sub,scope));return value;}
  if(node.member){const value=ev(node.member,scope);assert(value!==undefined,'undefined member '+node.key);return value[node.key];}
  if(node.call)return ev(node.call,scope)(...node.args.map(x=>ev(x,scope)));
  const left=ev(node.left,scope);if(node.op==='and')return left&&ev(node.right,scope);if(node.op==='or')return left||ev(node.right,scope);
  const right=ev(node.right,scope);
  switch(node.op){case '=':return left===right;case '≠':return left!==right;case '<':return left<right;case '>':return left>right;case '≤':return left<=right;case '≥':return left>=right;case '+':return left+right;case '−':case '-':return left-right;case '×':case '*':return left*right;case '÷':assert(right!==0);return Math.floor(left/right);case 'mod':assert(right!==0);return left%right;default:throw Error('operator '+node.op);}
 }
 const cache=new Map();function value(source,scope){if(!cache.has(source))cache.set(source,expression(source));return ev(cache.get(source),scope);}
 function init(source,scope){
  if(source.startsWith('{')){
   const body=source.slice(1,-1).trim(),repeated=body.match(/^(.+) (zeros|undefined|false)$/);
   if(repeated)return makeArray(Array(value(repeated[1],scope)).fill(repeated[2]==='zeros'?0:repeated[2]==='false'?false:undefined),base);
   return makeArray(splitComma(body).map(x=>x.startsWith('{')?init(x,scope):value(x,scope)),base);
  }
  return value(source,scope);
 }
 function assign(target,v,scope){
  const node=expression(target);
  if(node.name){if(own(scope,node.name)||!own(env,node.name))scope[node.name]=v;else env[node.name]=v;return;}
  if(node.member){const item=ev(node.member,scope);assert(item!==undefined,'write undefined');item[node.key]=v;return;}
  assert(node.index,'assign '+target);let a=ev(node.index,scope);for(const sub of node.subs.slice(0,-1))a=readIndex(a,ev(sub,scope));writeIndex(a,ev(node.subs.at(-1),scope),v);
 }
 function run(nodes,scope){
  for(const node of nodes){assert(++ticks<18000,'nontermination');
   if(node.type==='if'){for(const arm of node.arms)if(arm.condition===null||value(arm.condition,scope)){const r=run(arm.body,scope);if(r)return r;break;}continue;}
   if(node.type==='while'){while(value(node.condition,scope)){assert(++ticks<18000,'nontermination');const r=run(node.body,scope);if(r?.type==='break')break;if(r)return r;}continue;}
   if(node.type==='for'){const start=value(node.start,scope),end=value(node.end,scope),step=value(node.step,scope);assert(step!==0);for(let i=start;step>0?i<=end:i>=end;i+=step){assert(++ticks<18000,'nontermination');assign(node.name,i,scope);const r=run(node.body,scope);if(r?.type==='break')break;if(r)return r;}continue;}
   let line=node.line;
   if(line==='return'||line.startsWith('return '))return{type:'return',value:line==='return'?undefined:value(line.slice(7),scope)};
   if(line.startsWith('exit the '))return{type:'break'};
   if(line.startsWith('output ')){const items=splitComma(line.slice(7)).map(x=>value(x,scope));assert(items.every(x=>x!==undefined),'output undefined');output.push(...items);continue;}
   if(line.startsWith('append ')){const m=line.match(/^append (.+) to (\w+)$/),x=value(m[1],scope);assert(x!==undefined,'append undefined');assign(m[2],value(m[2],scope)+x,scope);continue;}
   if(line.startsWith('swap ')){const targets=splitComma(line.slice(5)),a=value(targets[0],scope),b=value(targets[1],scope);assign(targets[0],b,scope);assign(targets[1],a,scope);continue;}
   const declaration=line.match(/^(?:global: )?(?:integer|character|string|boolean|Element|ListElement|Node|Queue)(?: \[[,]?\])?: (.+)$/);
   if(declaration){line=declaration[1];const name=line.split('←')[0].trim();if(!own(scope,name))scope[name]=undefined;if(!line.includes('←'))continue;}
   if(line.includes('←')){const [target,source]=line.split('←').map(x=>x.trim());assign(target,init(source,scope),scope);}else value(line,scope);
  }
 }
 function call(name,...args){assert(++depth<100,'recursive nontermination');const func=funcs[name];assert(func,'missing function '+name);const scope=Object.fromEntries(func.params.map((p,i)=>[p,args[i]]));const result=run(func.body,scope);depth--;return result?.value;}
 run(top,env);return{call,env,output};
}

const list=values=>values.reduceRight((next,val)=>({val,data:val,next}),undefined);
function listValues(head,field='val'){
 const seen=new Set(),values=[];while(head!==undefined){assert(!seen.has(head),'cycle');seen.add(head);values.push(head[field]);head=head.next;assert(values.length<100);}
 return values;
}
const tree=source=>source?{val:source[0],key:source[0],left:tree(source[1]),right:tree(source[2])}:undefined;
function bst(values){let root;for(const key of values){const node={key,left:undefined,right:undefined};if(!root){root=node;continue;}let p=root;while(true){const field=key<p.key?'left':'right';if(!p[field]){p[field]=node;break;}p=p[field];}}return root;}
function inorder(node,low=-Infinity,high=Infinity){if(!node)return[];assert(node.key>low&&node.key<high,'BST ordering/duplicate');return[...inorder(node.left,low,node.key),node.key,...inorder(node.right,node.key,high)];}
function doubleList(values){const head=list(values);let p=head,prev;while(p){p.prev=prev;prev=p;p=p.next;}return head;}

/* Independent specifications use counting maps, queue traversal, string reversal,
 * prime trial division to n−1, and leaf-depth checks rather than generator formulas. */
function checkChoice(task,candidate){
 const input=task.audit.fixture,kind=task.audit.algorithm,parts=candidate.replacement,base=['countVector','queue'].includes(kind)?0:1;
 const p=()=>program(task.code,parts,base);
 const array=a=>makeArray(a.slice(),base);
 if(kind==='binary'){
  const exe=p();const got=exe.call('binarySearch',array(input.arr),input.target,1,input.arr.length);
  assert.equal(got,input.arr.includes(input.target)?input.arr.indexOf(input.target)+1:-1);
  assert.equal(candidate.text,String(exe.output.filter(x=>x==='call').length));return;
 }
 if(kind==='bfs'){
  const exe=p();exe.call('traverse',input.start);
  const distance=new Map([[input.start,0]]),queue=[input.start],result=[];
  while(queue.length){const v=queue.shift();result.push(v);const near=input.graph[v-1].map((x,i)=>x?i+1:0).filter(Boolean);if(input.descending)near.reverse();for(const next of near)if(!distance.has(next)){distance.set(next,distance.get(v)+1);queue.push(next);}}
  assert.deepEqual(exe.output,result);assert.equal(candidate.text,result.join(', '));return;
 }
 if(kind==='assign'){
  const exe=p();const {v,add,variant}=input;
  const expected=[v+add,variant===1?v+add:3*v+add];
  assert.deepEqual(exe.output,expected);assert.equal(candidate.text,expected.join(', '));return;
 }
 if(kind==='overwriteIf'){
  const exe=p(),expected=input.inputs.map(x=>x>input.mid?'b':x>input.low?'c':'d');
  assert.deepEqual(input.inputs.map(x=>exe.call('f',x)),expected);assert.deepEqual(plain(parts),expected);return;
 }
 if(kind==='utf8'){
  const exe=p();for(let cp=128;cp<=2047;cp++)assert.deepEqual(exe.call('encode',cp).values,[...Buffer.from(String.fromCodePoint(cp),'utf8')]);return;
 }
 if(kind==='reverseStack'){
  for(const text of ['',input.text,'A','AB','Z'.repeat(input.capacity)])assert.equal(p().call('reverse',text),[...text].reverse().join(''));return;
 }
 if(kind==='sameTree'){
  const exe=p(),nodes=[undefined,tree([2,null,null]),tree([5,[2,null,null],[8,null,null]]),tree([5,[2,null,null],[9,null,null]]),tree([5,null,[2,null,null]])];
  for(const a of nodes)for(const b of nodes)assert.equal(exe.call('isSameTree',a,b),JSON.stringify(a)===JSON.stringify(b));return;
 }
 if(kind==='deleteTail'){
  for(const values of [[],[11],[11,18],input.values]){const exe=p();exe.env.listHead=doubleList(values);exe.call('deleteLast');assert.deepEqual(listValues(exe.env.listHead),values.slice(0,-1));let current=exe.env.listHead,prev;while(current){assert.equal(current.prev,prev);prev=current;current=current.next;}}return;
 }
 if(kind==='countVector'){
  const counts=Array(input.max+1).fill(0);input.arr.forEach(x=>counts[x]++);
  assert.equal(parts[0],'{'+counts.join(', ')+'}');
  // A describes only the displayed input; B must work for other valid inputs too.
  for(const a of [input.arr,[0],[input.max],[input.max,0,input.max,1]]){
   const exe=p();exe.call('sort',array(a));assert.deepEqual(exe.output.filter(x=>x!==', '),a.slice().sort((a,b)=>input.descending?b-a:a-b));
  }return;
 }
 if(kind==='evenRange'){
  for(const a of [input.arr,[2,3],[3,2],[0,1,4,5,6]]){const k=1,m=a.length;const got=p().call('sum',array(a),k,m);assert.equal(got,a.filter(x=>x%2===0).reduce((a,b)=>a+b,0));}
  assert.equal(p().call('sum',array(input.arr),input.k,input.m),input.arr.slice(input.k-1,input.m).filter(x=>x%2===0).reduce((a,b)=>a+b,0));return;
 }
 if(kind==='mode'){
  for(const a of [input.arr,[9,2,2,2],[2,7,2,7],[6],[3,4,5]]){
   const counts=new Map();a.forEach(x=>counts.set(x,(counts.get(x)||0)+1));let answer=a[0];for(const x of a)if(counts.get(x)>counts.get(answer))answer=x;
   assert.equal(p().call('findMode',array(a)),answer);
  }return;
 }
 if(kind==='subarray'){
  for(const [a,target] of [[input.arr,input.target],[[2,3,7],10],[[2,3,7],4],[[1],1]]){
   const expected=[];outer:for(let start=0;start<a.length;start++)for(let end=start;end<a.length;end++)if(a.slice(start,end+1).reduce((a,b)=>a+b,0)===target){expected.push(start+1,end+1);break outer;}
   const exe=p();exe.call('subArraySum',array(a),target);assert.deepEqual(exe.output,expected.length?expected:['No subarray found']);
  }return;
 }
 if(kind==='reverseDigits'){
  for(const n of [input.num,input.base+1,input.base**2+1,1]){
   const exe=p();exe.call('reverseDigits',n);const reversed=n.toString(input.base).split('').reverse().join('');assert.deepEqual(exe.output,[n,parseInt(reversed,input.base)]);
  }return;
 }
 if(kind==='primes'){
  for(const [n,start] of [[input.n,input.start],[1,2],[2,2],[2,4],[4,8]]){
   const expected=[];for(let x=start;expected.length<n;x++){let isPrime=true;for(let d=2;d<x;d++)if(x%d===0)isPrime=false;if(isPrime)expected.push(x);}
   const exe=p();exe.call('printPrime',n,start);assert.deepEqual(exe.output,expected);
  }return;
 }
 if(kind==='reverseList'){
  for(const a of [input.values,[10,14],[10]]){const exe=p(),head=list(a),got=exe.call('reverseList',head,undefined);assert.deepEqual(listValues(got),a.slice().reverse());}return;
 }
 if(kind==='stack'){
  const exe=p();assert.equal(exe.call('pop'),undefined);const values=Array.from({length:input.capacity},(_,i)=>10+i);for(const x of values)exe.call('push',x);exe.call('push',99);for(const x of values.reverse())assert.equal(exe.call('pop'),x);assert.equal(exe.call('pop'),undefined);
  exe.call('push',17);exe.call('push',24);assert.equal(exe.call('pop'),24);exe.call('push',31);assert.equal(exe.call('pop'),31);assert.equal(exe.call('pop'),17);return;
 }
 if(kind==='insertAfter'){
  for(const [values,target,newData] of [[input.values,input.target,input.newData],[['red','blue','gold'],'red','new'],[['red','blue'],'blue','new'],[['red','blue','gold'],'absent','new'],[['red'],'red','new'],[[],'red','new']]){
   const exe=p();exe.env.head=list(values);exe.call('insertAfter',target,newData);const expected=values.slice(),i=values.indexOf(target);if(i>=0)expected.splice(i+1,0,newData);assert.deepEqual(listValues(exe.env.head,'data'),expected);
  }return;
 }
 if(kind==='bubble'){
  for(const a of [input.arr,[2,1],[1,2],[3,2,1],[1],[1,3,2,3,0]])assert.deepEqual(p().call('quickBubble',array(a)).values,a.slice().sort((a,b)=>input.descending?b-a:a-b));return;
 }
 if(kind==='bstRemove'){
  for(const [values,key] of [[input.values,input.key],[[20,8,35,27,42,24,30],20],[[2,1,3],1],[[2,1,3],9],[[2],2],[[20,8,35,27,42,24,30,25],20]]){
   const exe=p(),got=exe.call('remove',bst(values),key);assert.deepEqual(inorder(got),values.filter(x=>x!==key).sort((a,b)=>a-b));
  }return;
 }
 if(kind==='harshad'){
  for(let n=0;n<150;n++){
   const digits=[...n.toString(input.base)].map(x=>parseInt(x,input.base)),sum=digits.reduce((a,b)=>a+b,0);
   assert.equal(p().call('isHarshad',n),n>0&&n%sum===0);
  }assert.equal(p().call('isHarshad',-1),false);return;
 }
 if(kind==='linear'){
  const exe=p();for(const x of [...input.arr,-999])assert.equal(exe.call('linearSearch',x),input.arr.includes(x)?input.arr.indexOf(x)+1:-1);return;
 }
 if(kind==='queue'){
  const exe=p(),model=input.values.slice();
  const en=x=>{const expected=model.length<input.capacity;if(expected)model.push(x);assert.equal(exe.call('enqueue',x),expected);assert.equal(exe.env.count,model.length);};
  const de=()=>{const expected=model.shift();assert.equal(exe.call('dequeue'),expected);assert.equal(exe.env.count,model.length);};
  en(input.value);de();de();while(model.length)de();de();for(let i=0;i<input.capacity+1;i++)en(100+i);for(let i=0;i<input.capacity+1;i++)de();
  for(let i=0;i<25;i++){en(200+i);if(i%2===0)de();}while(model.length)de();return;
 }
 if(kind==='perfect'){
  function spec(node){if(!node)return true;const depths=[];let full=true;function walk(n,d){if(!n.left&&!n.right)depths.push(d);else{if(!n.left||!n.right)full=false;if(n.left)walk(n.left,d+1);if(n.right)walk(n.right,d+1);}}walk(node,0);return full&&new Set(depths).size===1;}
  const shapes=[null,[1,null,null],[1,[2,null,null],[3,null,null]],[1,[2,null,null],null],[1,[2,[4,null,null],null],[3,null,null]],input.tree];
  for(const source of shapes){const node=tree(source);assert.equal(p().call('isPerfectBinaryTree',node),spec(node));}return;
 }
 if(kind==='merge'){
  const sort=a=>a.slice().sort((x,y)=>input.descending?y-x:x-y);
  for(const [a,b] of [[input.a,input.b],[sort([2,9]),sort([3,8])],[[],[4]],[[3],[3]],[sort([3,3,7]),sort([3,6,7])]]){
   const first=list(a),second=list(b),originalNodes=new Set();
   for(let node of [first,second])while(node){originalNodes.add(node);node=node.next;}
   const exe=p(),got=exe.call('mergeTwoSortedList',first,second);assert.deepEqual(listValues(got),sort([...a,...b]));
   const mergedNodes=new Set();for(let node=got;node;node=node.next)mergedNodes.add(node);
   assert.deepEqual(mergedNodes,originalNodes,'preserve all input nodes, without a tie-order requirement');
  }return;
 }
 if(kind==='countSort'){
  for(const a of [input.arr,[1,1,3],[1,1,2,3],[1,1,1,2],[input.max]])assert.deepEqual(p().call('countSort',array(a),input.max).values,a.slice().sort((a,b)=>input.descending?b-a:a-b));return;
 }
 throw Error('No independent oracle '+kind);
}

test('late practice: only scoped optional hooks; 7,200 old-route outputs unchanged across 1,800 contexts',()=>{
 assert.equal(ids.length,25);
 assert.equal(files.filter(n=>n==='integration/lessons-z-b-exam-alg-late.js').length,1);
 for(const [id,e] of L.entries){
  const before=entriesBefore.get(id);
  for(const field of ['generate','examGenerate','guide','solution'])assert.equal(e[field],before[field],id+' '+field);
  if(!ids.includes(id))assert.equal(e.practiceGenerate,before.practiceGenerate,id+' unscoped');
 }
 for(const id of ids)for(const role of roles)for(let seed=1;seed<=24;seed++){
  assert.equal(JSON.stringify([L.entries.get(id).generate(ctx(id,seed,role)),L.entries.get(id).examGenerate(ctx(id,seed,role)),L.exercise(q(id),seed,role,'legacy'),L.exercise(q(id),seed,role,'exam')]),oldRoutes.get(id+role+seed),id+' old identity');
 }
 assert.equal(JSON.stringify(course),dataBefore);
});

test('late practice: 25 origins × 24 seeds × 3 roles; meaningful diversity and exactly one executable valid choice',()=>{
 for(const id of ids){
  for(const role of roles){
   const answers=new Set(),sites=new Set();
   for(let seed=1;seed<=24;seed++){
    const task=raw(id,seed,role),choices=[task.answer,...task.wrong];
    assert.equal(task.format,'exam',id);
    assert(task.code.length>=120||id==='B-2026S-16',id+' full program');
    assert.equal(choices.length,4,id);
    assert.equal(new Set(choices.map(x=>x.replace(/\s+/g,''))).size,4,id+' distinct choices');
    assert.equal(task.audit.schema,'itpec.practice.late/1');
    assert.equal(task.audit.origin,id);
    assert(task.audit.source.adapter.includes('input-to-fixture'));
    assert.equal(task.audit.input,undefined,'no silent old audit');
    assert.equal(task.audit.candidates,undefined,'own option metadata');
    assert.deepEqual(task.audit.options.map(x=>x.text),choices);
    for(const wrong of task.wrong){
     assert(task.steps.some(x=>x.text.includes('«'+wrong+'»')),id+' distractor explained');
     assert(task.audit.options.find(x=>x.text===wrong).witness?.length>15,id+' concrete witness');
    }
    if(outputIds.has(id))assert(!task.code.includes('___'),id+' preserve output type');
    else assert(task.code.includes('___'),id+' preserve code-completion type');
    assert.equal(JSON.stringify(task),JSON.stringify(raw(id,seed,role)),id+' deterministic');
    const accepted=[];
    for(const option of task.audit.options){
     try{checkChoice(task,option);accepted.push(option.text);}
     catch(error){if(option.text===task.answer)throw Error(id+' '+role+' seed='+seed+' correct failed: '+error.stack);}
    }
    assert.deepEqual(accepted,[task.answer],id+' '+role+' seed='+seed+' no equivalent valid distractor');
    answers.add(task.answer.replace(/\s+/g,''));
    if(task.audit.site)sites.add(task.audit.site.original);
   }
   assert(answers.size>=3,id+' '+role+' substantive answer diversity: '+[...answers].join(' | '));
   if(!outputIds.has(id)&&id!=='B-2025S-11')assert.equal(sites.size,3,id+' three genuinely different operations');
  }
 }
});

test('late counterfactual: correct push increment cannot be reused for the pop read',()=>{
 const push=raw('B-2025A-8',1,'method'),pop=raw('B-2025A-8',2,'method');
 assert.equal(push.answer,'tos ← tos + 1');
 assert.equal(pop.answer,'value ← stck[tos]');
 assert.doesNotThrow(()=>checkChoice(push,push.audit.options[0]));
 assert.doesNotThrow(()=>checkChoice(pop,pop.audit.options[0]));
 assert.throws(()=>checkChoice(pop,{text:push.answer,replacement:[push.answer]}));
 assert(!pop.prompt.includes('Каков вывод'));
});

test('late practice: realistic hashed seeds retain ≥3 meaningful correct outcomes per role',()=>{
 for(const id of ids)for(const role of roles){
  const answers=new Set();
  for(let n=1;n<=24;n++){
   // ChallengeKit.hash returns base-36, not a decimal integer.
   const seed=parseInt(K.hash('practice-v2|'+id+'|'+role+'|attempt:'+n),36)>>>0||1;
   const task=raw(id,seed,role),accepted=[];
   for(const option of task.audit.options){
    try{checkChoice(task,option);accepted.push(option.text);}
    catch(error){if(option.text===task.answer)throw Error(id+' '+role+' hashed seed='+seed+' '+error.stack);}
   }
   assert.deepEqual(accepted,[task.answer],id+' hashed independent candidate check');
   answers.add(task.answer.replace(/\s+/g,''));
  }
  assert(answers.size>=3,id+' '+role+' hashed answer diversity');
 }
});

test('late practice: same-seed roles have pairwise different normalized correct answers',()=>{
 for(const id of ids)for(let n=1;n<=24;n++){
  const seed=parseInt(K.hash('practice-v2|'+id+'|role-sample:'+n),36)>>>0||1;
  const answers=roles.map(role=>raw(id,seed,role).answer.replace(/\s+/g,'').toLowerCase());
  assert.equal(new Set(answers).size,3,id+' role answers at '+seed+': '+answers.join(' | '));
 }
});
