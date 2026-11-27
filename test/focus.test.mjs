import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const context=vm.createContext({window:{},document:{querySelector:()=>null,createComment:()=>({})}});
vm.runInContext(readFileSync(new URL('../public/focus.js',import.meta.url),'utf8'),context);
const prompt=context.window.QuestFocus.prompt;
const blocks=context.window.QuestFocus.blocks;
const q={world:'A',letters:['a','b','c','d'],options:['83.25','83.5','291.25','291.5']};
test('only exact duplicate original A choices are removed from reading text',()=>{
 assert.equal(prompt('Convert 123.4.\n\n\n  a) 83.25  b) 83.5  c) 291.25  d) 291.5',q),'Convert 123.4.');
 assert.equal(prompt('Convert 123.4.\n a) 83.25\n b) 83.5\n c) 291.25\n d) 291.5\n - 4 -\n',q),'Convert 123.4.');
});
test('changed values, equation layouts, incomplete labels and B answer tables stay intact',()=>{
 for(const text of ['An equation: a) 82.25 b) 83.5 c) 291.25 d) 291.5','Terms a) and b) remain.','a) 83.25 b) 83.5 c) 291.25','a) 1\n30\nb) 1\n20\nc) 1\n10\nd) 3\n10'])assert.equal(prompt(text,q),text);
 const text='Program:\n  if (n > 0)\n    n ← n - 1\n  endif\nAnswer group\na) 83.25 b) 83.5 c) 291.25 d) 291.5';
 assert.equal(prompt(text,{...q,world:'B'}),text);
 const spaced={world:'A',letters:['a','b','c'],options:['"AB"','"C"','"D"']},source='Choose a string.\na) "A B" b) "C" c) "D"';
 assert.equal(prompt(source,spaced),source,'whitespace inside quoted values is significant');
});
test('excess PDF blank lines collapse without changing code indentation or answer keys',()=>{
 const qBefore=JSON.stringify(q),text='Program\n\n\n\n  while (n > 0)\n    n ← n - 1\n\n  endwhile';
 assert.equal(prompt(text,{world:'B'}),'Program\n\n  while (n > 0)\n    n ← n - 1\n\n  endwhile');
 assert.equal(JSON.stringify(q),qBefore);
});
test('PDF prose reflows while quoted spaces and explicit lists remain meaningful',()=>{
 assert.equal(prompt('Q2. Five people sit at a table. The other\n    three ordered tea. What is the probability?',{world:'A'}),'Q2. Five people sit at a table. The other three ordered tea. What is the probability?');
 assert.equal(prompt('Q12.   There is a system\n   which is monitored.'),'Q12. There is a system which is monitored.');
 assert.equal(prompt('Choose "A  B" from\n  these values.'),'Choose "A  B" from these values.');
 assert.equal(prompt('(i) Evaluate the configuration\n    and conduct a review.\n(ii) Consider a proposal\n    for the new system.'),'(i) Evaluate the configuration and conduct a review.\n\n(ii) Consider a proposal for the new system.');
});
test('B prose reflows independently of exact code and answer-table columns',()=>{
 const code='  ○ integer: sumDigits(integer: num)\n      integer: sum ← 0\n      while (num > 0)\n        sum ← ___A___\n      endwhile';
 const table='                  A                       B\n a)   sum + num mod 10          num mod 10\n b)   sum + num mod 10          integer part of (num ÷ 10)';
 const text='Select the correct combination\n   of answers.\n\n[Program]\n\n'+code+'\n\nAnswer group\n\n'+table;
 const result=JSON.parse(JSON.stringify(blocks(text,{world:'B'})));
 assert.equal(result[0].text,'Select the correct combination of answers.');
 assert.equal(result.find(p=>p.text.includes('○')).text,code);
 assert.equal(result.find(p=>p.text.includes('a)')).text,table);
 assert(result.filter(p=>p.kind==='prose').every(p=>!p.text.includes('\n')));
});
test('page metadata is removed only when it matches source page numbers',()=>{
 assert.equal(prompt('Question.\n\n             - 7 -',{pages:[7]}),'Question.');
 assert.equal(prompt('Question.\n\n             20',{pages:[7]}),'Question.\n\n20');
});
test('stacked PDF fractions are deduplicated only with exact labels and values',()=>{
 const q={world:'A',letters:['a','b','c','d'],options:['1/30','1/20','1/10','3/10']};
 const text='Choose a probability.\n\n     1      1      1      3\n   a)     b)     c)     d)\n     30     20     10     10';
 assert.equal(prompt(text,q),'Choose a probability.');
 assert(prompt(text,{...q,options:['1/30','1/20','1/10','1/10']}).includes('d)'));
 assert(prompt(text,{...q,world:'B'}).includes('d)'));
});
test('all 400 A+B texts preserve every non-whitespace character and structured block',()=>{
 const course=JSON.parse(readFileSync(new URL('../vendor/data.json',import.meta.url),'utf8'));
 assert.equal(course.questions.length,400);
 for(const question of course.questions){
  const result=JSON.parse(JSON.stringify(blocks(question.text,null)));
  assert.equal(result.map(p=>p.text).join('\n\n').replace(/\s/g,''),question.text.replace(/\s/g,''),question.id);
  for(const block of result){
   if(block.kind==='pre')assert(question.text.includes(block.text),question.id+' altered structured spacing');
   else assert(!block.text.includes('\n'),question.id+' fixed PDF newline in prose');
  }
 }
});
