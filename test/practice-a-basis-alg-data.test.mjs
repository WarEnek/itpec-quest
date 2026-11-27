import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url),ctx=vm.createContext({});
for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)&&!n.startsWith('lessons-zz-')).sort().map(n=>'integration/'+n)])vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx,{filename:file});
const C=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8')),L=ctx.QuestLessons;
const before=new Map([...L.entries].map(([id,e])=>[id,[e.generate,e.examGenerate,e.guide,e.solution]]));
vm.runInContext(fs.readFileSync(new URL('integration/lessons-zz-practice-a-basis-alg-data.js',root),'utf8'),ctx);
const own=[...L.entries].filter(([,e])=>e.practiceGenerate).map(([id])=>id),q=id=>C.questions.find(q=>q.id===id),right=t=>t.choices.find(c=>c.correct).text;
test('83 A foundations, algorithms, data/network generators vary answers without changing historical routes',()=>{
 assert.equal(own.length,83);
 for(const id of own){
  const e=L.entries.get(id);assert.deepEqual([e.generate,e.examGenerate,e.guide,e.solution],before.get(id));
  const answers=new Set();
  for(let i=1;i<=24;i++)for(const role of ['method','transfer','proof']){
   const seed=Math.imul(i,2654435761)>>>0,t=L.exercise(q(id),seed,role,'practice');
   answers.add(L.correct(t));assert.equal(t.choices.filter(c=>c.correct).length,1,id);
   assert.equal(new Set(t.choices.map(c=>L.answerKey(c.text))).size,t.choices.length,id+' duplicate normalized options');
   assert.equal(JSON.stringify(t),JSON.stringify(L.exercise(q(id),seed,role,'practice')),id+' nondeterminism');
  }
  assert(answers.size>=3,id+' repeats the same answer');
 }
});
test('ARP and SQL answers independently follow the displayed frame stage and query projection',()=>{
 for(let seed=1;seed<=100;seed++)for(const role of ['method','transfer','proof']){
  const arp=L.exercise(q('A-2025A-24'),seed,role,'practice');
  const expected=arp.prompt.includes('первый обычный ARP Request')?'FF:FF:FF:FF:FF:FF':arp.prompt.includes('ARP Reply')?arp.prompt.match(/хоста ([0-9A-F:]+)/)[1]:arp.prompt.match(/шлюза с ([0-9A-F:]+)/)[1];
  assert.equal(right(arp),expected);
  const sql=L.exercise(q('A-2025A-21'),seed,role,'practice'),dept=sql.prompt.match(/\(101,(\d+)\)/)[1];
  assert.equal(right(sql),sql.code.startsWith('SELECT EmployeeID')?'101, 103':sql.code.startsWith('SELECT COUNT')?'2':dept);
 }
});
test('OSI, radio, DNS, models and MIME variants select genuinely different categories',()=>{
 const rules={
  'A-2025S-24':[['электрический','Физический, уровень 1'],['MAC назначения','Канальный, уровень 2'],['IP назначения','Сетевой, уровень 3'],['TCP','Транспортный, уровень 4']],
  'A-2024A-18':[['таблицах','Реляционная'],['деревом','Иерархическая'],['указателям','Сетевая навигационная'],['наследованием','Объектная']],
  'A-2024S-25':[['SIM','LTE'],['точке доступа','Wi-Fi / IEEE 802.11'],['сантиметров','NFC'],['сверхширокополосными','UWB']],
  'A-2026S-26':[['IPv4 сервера','A'],['IPv6-клиенту','AAAA'],['принимающий почту','MX'],['обратное доменное','PTR']]
 };
 for(const [id,cases]of Object.entries(rules)){
  const seen=new Set();
  for(let seed=1;seed<=24;seed++){
   const t=L.exercise(q(id),seed,'transfer','practice'),matches=cases.filter(([marker])=>t.prompt.includes(marker));assert.equal(matches.length,1,id);
   assert.equal(right(t),matches[0][1]);seen.add(right(t));
  }
  assert.equal(seen.size,4,id+' category does not change');
 }
});
test('QoS guarantee arithmetic uses the actual required traffic',()=>{
 for(let seed=1;seed<=90;seed++){
  const t=L.exercise(q('A-2025A-23'),seed,'transfer','practice'),p=t.prompt;
  const nums=p.match(/имеет (\d+) Мбит\/с\. Голосу необходимо (\d+), видео (\d+) Мбит\/с/).slice(1).map(Number),[cap,v,a]=nums;
  const expected=p.includes('Оба потока обязательны')?`Голос ${v}, видео ${a}, фон не больше ${cap-v-a} Мбит/с`:p.includes('Приоритет имеет голос')?`Голос ${v}, видео не больше ${cap-v} Мбит/с; фон при наличии остатка`:`Видео ${a}, голос не больше ${cap-a} Мбит/с; фон при наличии остатка`;
  assert.equal(right(t),expected);
 }
});
