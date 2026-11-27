import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';

const root=new URL('../',import.meta.url),overlay='integration/lessons-zz-practice-security.js';
const origins=['2024S','2024A','2025S','2025A','2026S'].flatMap(s=>[17,18,19,20].map(n=>'B-'+s+'-'+n));
const files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',
 ...fs.readdirSync(new URL('integration/',root)).filter(f=>/^lessons-.+\.js$/.test(f)&&!f.startsWith('lessons-zz-')).sort().map(f=>'integration/'+f)];
const context=vm.createContext({});
for(const file of files)vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),context,{filename:file});
const {QuestLessons:L,ChallengeKit:K}=context;
const course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));
const questions=origins.map(id=>course.questions.find(q=>q.id===id));
const roles=['method','transfer','proof'],plain=x=>JSON.parse(JSON.stringify(x));
const hashedSeeds=Array.from({length:24},(_,i)=>(Math.imul(i+1,2654435761)^0x6a09e667)>>>0||1);
const normalize=s=>s.toLowerCase().replace(/\s+/g,'').replaceAll('−','-');
function ctx(q,seed,role){
 const r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1)),pick=a=>a[int(0,a.length-1)];
 return {r,int,pick,role,seed,q};
}
const originals=new Map(questions.map(q=>{
 const e=L.entries.get(q.id);
 return [q.id,{entryKeys:Object.keys(e),generate:e.generate,examGenerate:e.examGenerate,guide:e.guide,solution:e.solution,
  snapshots:hashedSeeds.slice(0,4).flatMap(seed=>roles.map(role=>({seed,role,legacy:plain(e.generate(ctx(q,seed,role))),exam:plain(e.examGenerate(ctx(q,seed,role)))})))}];
}));
const otherEntries=new Map([...L.entries].filter(([id])=>!origins.includes(id)).map(([id,e])=>[id,{...e}]));
vm.runInContext(fs.readFileSync(new URL(overlay,root),'utf8'),context,{filename:overlay});
const raw=(q,seed,role)=>plain(L.entries.get(q.id).practiceGenerate(ctx(q,seed,role)));

// SQL is executed by SQLite, not by a generator-specific payload heuristic.
const db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE users(username TEXT, password TEXT)');
db.prepare('INSERT INTO users VALUES(?, ?)').run('eva','hashEva');
db.prepare('INSERT INTO users VALUES(?, ?)').run('max','hashMax');

// Typed symbolic cipher executor. A wrong key family or direction cannot
// reproduce a plaintext token. This tests the teaching contract, not cryptography.
function crypt(algorithm,input,key){
 if(algorithm==='Hash')return {type:'hash'};
 const contracts={SymmetricEncrypt:['encrypt','shared'],AsymmetricEncrypt:['encrypt','public'],SymmetricDecrypt:['decrypt','shared'],AsymmetricDecrypt:['decrypt','private']};
 const contract=contracts[algorithm];
 if(!contract||contract[1]!==key)return null;
 if(contract[0]==='encrypt')return input.type==='plain'?{type:'cipher',family:algorithm.startsWith('Symmetric')?'symmetric':'asymmetric',original:input}:null;
 return input.type==='cipher'&&input.family===(algorithm.startsWith('Symmetric')?'symmetric':'asymmetric')?input.original:null;
}
function algorithmWorks(name,operation){
 const input={type:'plain',value:'original data'},family=operation.key==='shared'?'symmetric':'asymmetric';
 if(operation.direction==='encrypt'){
  const output=crypt(name,input,operation.key);
  const restored=output&&crypt(family==='symmetric'?'SymmetricDecrypt':'AsymmetricDecrypt',output,family==='symmetric'?'shared':'private');
  return restored?.value===input.value;
 }
 const packet={type:'cipher',family,original:input};
 return crypt(name,packet,operation.key)?.value===input.value;
}
function keyWorks(key,operation){
 if(key.owner!==operation.owner)return false;
 if(operation.op==='certify')return key.part==='public'; // only public key is published
 if(operation.op==='sign'||operation.op==='issue'){
  const signature=key.part==='private'?{author:key.owner}:null;
  return signature?.author===operation.owner;
 }
 if(operation.op==='verify')return key.part==='public';
 if(operation.op==='encrypt')return key.part==='public';
 if(operation.op==='decrypt')return key.part==='private';
 throw Error('Unknown key operation');
}
function classify(series){
 if(!series.rows.length&&series.offline>0)return 'offline';
 const names=new Set(series.rows.map(r=>r.user)),candidates=new Set(series.rows.map(r=>r.candidate));
 if(names.size===1&&candidates.size>1&&!series.rows.some(r=>r.leaked))return 'brute';
 if(names.size>1&&series.rows.every(r=>r.leaked))return 'stuffing';
 if(names.size>1&&candidates.size===1&&!series.rows.some(r=>r.leaked))return 'spray';
 throw Error('Unclassifiable series');
}
const authorizes=(policy,request)=>request.authenticated&&(policy==='owner'?request.user===request.owner:policy==='acl'?request.acl:policy==='delegation'?request.delegated&&!request.expired:false);

// Candidate parser ties audit values back to what is actually rendered.
// No candidate's ordinal, answer marker, or old exam audit is trusted.
const terms={
 delivery:{'phishing':'phishing','SQL injection':'sql','man-in-the-middle':'mitm','переход по ссылке в тексте письма':'link','кнопка внутри PDF-вложения':'attachment','декодирование QR-кода из письма':'qr'},
 'incident-control':{'SQL injection':'sql','credential stuffing':'stuffing','online brute force':'brute','WAF':'waf','multi-factor authentication':'mfa','параметризованные SQL-запросы':'parameters','шифрование диска БД':'disk'},
 'malware-control':{'установка исправления ОС':'patch','почтовый фильтр с проверенным правилом':'spam','антивирусная проверка перед исполнением':'antivirus','изолированная чистая резервная копия':'backup','синхронное зеркало':'mirror','шифрование диска':'disk'},
 infrastructure:{PKI:'pki',SPF:'spf',WAF:'waf',VPN:'vpn'},
 lockout:{'обучение и независимая проверка звонящего':'education','запрет всех рабочих звонков':'no-phone','IP-фильтр сайта':'ip-filter'},
 publication:{'для новых objectId проверять каждый файл отдельно; замены не проверять':'individual','для всех новых версий при любой метке отклонять весь пакет атомарно':'atomic','проверять заменяющую версию каждого существующего objectId; новые objectId не проверять':'replacement','сканировать только API-ключи':'secret','проверять фактическое содержимое публичной папки':'content-review','проверять только неудачные входы':'failed-login','искать только API-ключи':'secret-scan'},
 'login-monitor':{'multi-factor authentication':'mfa','повысить сложность того же пароля':'complexity','шифрование диска сотрудника':'disk','сравнивать место входа с разрешёнными местами аккаунта':'location','сравнивать устройство входа со списком известных устройств':'device','проверять минимальное физическое время между двумя входами':'travel','считать общий объём байтов':'traffic'},
 recovery:{'восстановить проверенную резервную копию':'backup','переключиться на исправное синхронное зеркало':'mirror','перезапустить процесс на исправном диске':'restart','principle of least privilege':'least-privilege','MFA для аналитика':'mfa','шифрование БД':'disk'},
 'patch-action':{'сначала подтверждённая эксплуатация':'exploited-first','сначала неэксплуатируемый косметический компонент':'cosmetic-first','закончить все три последовательных теста за 48 часов':'all-48','включить проверенное WAF-правило на время теста':'waf','отключить уязвимый плагин на время теста':'disable','немедленно установить уже проверенное исправление':'patch'},
 'encryption-scheme':{'hybrid encryption':'hybrid','symmetric encryption only':'symmetric-only','public key encryption only':'public-only'},
 'secret-lifetime':{'сканирование секретов в staged changes':'staged-scan','просмотр API-логов после публикации':'api-logs','антивирус ПК':'antivirus','регулярная ротация с отзывом каждые 7 суток':'rotation','немедленно отозвать скомпрометированный ключ и выдать новый':'revoke','выдавать серверные учётные данные с TTL 60 минут без продления старого':'ttl','скрыть репозиторий без отзыва':'hide'},
 'auth-series':{'online brute force':'brute','credential stuffing':'stuffing','offline password cracking':'offline','password spraying':'spray'}
};
function parseCandidate(text,a){
 const values=a.model==='entropy'?[text]:a.slotLabels.map((label,i)=>{
  const start=text.indexOf(label+' = ')+label.length+3;
  assert(start>=label.length+3,'Missing slot '+label);
  const end=i+1<a.slotLabels.length?text.indexOf('; '+a.slotLabels[i+1]+' = ',start):text.length;
  return text.slice(start,end);
 });
 return values.map(value=>{
  const key=value.match(/^(public|private|shared)Key\((\w+)\)$/);
  if(key)return {owner:key[2],part:key[1]};
  if(a.model==='entropy')return Number(value.replace(' бит',''));
  if(a.model==='firewall')return value==='ALLOW'?true:value==='DENY'?false:value;
  if(a.model==='rights')return value.slice(1,-1).split(', ');
  if(a.model==='lockout'&&/^блокировать/.test(value))return Number(value.match(/на (\d+)-й/)[1]);
  if(['algorithms','sql-results','architecture'].includes(a.model))return value;
  assert(value in terms[a.model],a.model+' unknown rendered option '+value);
  return terms[a.model][value];
 });
}
function valid(values,a){
 const f=a.facts;
 switch(a.model){
  case 'delivery':return values[0]==='phishing'&&values[1]===f.carrier&&f.fakeSite&&!f.sqlChanged&&!f.intercepted;
  case 'keys':return values.every((key,i)=>keyWorks(key,f.operations[i]));
  case 'incident-control':{
   if(f.scope==='account')return values[0]==='stuffing'&&values[1]==='mfa'&&f.leakedPairs;
   return values[0]==='sql'&&f.sqlChanged&&values[1]===(f.scope==='database-temporary'?'waf':'parameters');
  }
  case 'firewall':return values.every((allow,i)=>allow===f.requirements[f.flows[i][3]]);
  case 'malware-control':return values[0]===({'os-hole':'patch',mail:'spam','known-binary':'antivirus'})[f.vector]&&values[1]==='backup'&&f.snapshotClean&&!f.snapshotWritable&&f.mirrorCorrupted;
  case 'entropy':{
   // Exact integer space size: floor(log2(R^L)) is binary length minus one.
   const possibilities=BigInt(f.pool)**BigInt(f.length);
   return values[0]===possibilities.toString(2).length-1;
  }
  case 'infrastructure':return values.every((tag,i)=>tag===({'document-key':'pki','mail-envelope':'spf','http-input':'waf','network-tunnel':'vpn'})[f.requirements[i]]);
  case 'lockout':{
   if(values[0]!=='education')return false;
   let locked=false;
   for(let failed=1;failed<=f.failures;failed++){
    locked ||= failed>=values[1];
    if(locked!==(failed>f.allowed))return false;
   }
   return true;
  }
  case 'algorithms':return values.every((name,i)=>algorithmWorks(name,f.operations[i]));
  case 'publication':{
   if(values[1]!=='content-review')return false;
   const candidate=values[0];
   // Execute the specified control, including whether it runs on inserts vs updates.
   const existing=f.workflow==='replacement'?f.old:[];
   const isExisting=file=>existing.some(old=>old.id===file.id);
   const incoming=f.incoming;
   const blockedAll=candidate==='atomic'&&incoming.some(file=>file.internal);
   const published=incoming.filter(file=>!blockedAll&&!(candidate==='individual'&&!isExisting(file)&&file.internal)&&!(candidate==='replacement'&&isExisting(file)&&file.internal)).map(file=>file.id);
   const expected=f.workflow==='atomic'?[]:incoming.filter(file=>!file.internal).map(file=>file.id);
   return JSON.stringify(published)===JSON.stringify(expected);
  }
  case 'login-monitor':{
   const physicalSpeed=f.distanceKm/(f.elapsedMinutes/60);
   const results={location:!f.allowedPlaces.includes(f.place),device:!f.knownDevice,travel:physicalSpeed>f.maxKmh,traffic:false};
   return values[0]==='mfa'&&results[values[1]]===true;
  }
  case 'recovery':{
   const available={backup:f.backup,mirror:f.mirror,restart:f.disk?f.current:null};
   return values[1]==='least-privilege'&&available[values[0]]===f.target;
  }
  case 'patch-action':{
   if(values[0]!=='exploited-first')return false;
   const actions={waf:f.wafWorks&&!f.tested,disable:!f.tested&&f.testHours<=f.downtime,patch:f.tested&&0.25<=f.downtime};
   return actions[values[1]]===true;
  }
  case 'encryption-scheme':{
   const allowed={
    'symmetric-only':f.shared&&f.symmetricSeconds<=f.budget,
    'public-only':f.publicSeconds<=f.budget,
    hybrid:f.symmetricSeconds+5<=f.budget
   };
   const simplest=allowed['symmetric-only']?'symmetric-only':allowed['public-only']?'public-only':'hybrid';
   return allowed[values[0]]&&values[0]===simplest&&values[1].owner==='Reader'&&values[1].part===(simplest==='symmetric-only'?'shared':'public');
  }
  case 'secret-lifetime':{
   const matches={scheduled:values[1]==='rotation'&&f.rotationDays===7,'known-leak':values[1]==='revoke','short-lived':values[1]==='ttl'&&f.ttlMinutes===60};
   return values[0]==='staged-scan'&&matches[f.state]&&f.copiesExist;
  }
  case 'auth-series':return values.every((tag,i)=>tag===classify(f.series[i]));
  case 'rights':return f.requirements.every((req,i)=>f.groups.every((group,j)=>{
   const permission=values[i][j];
   return (permission==='R'||permission==='RW')===req.readers.includes(group)&&(permission==='RW')===req.writers.includes(group);
  }))&&f.admin.every(p=>p==='−');
  case 'sql-results':return values.every((outcome,i)=>{
   const query=f.template.replace('<name>',f.inputs[i]),rows=db.prepare(query).all();
   return outcome===(rows.length?'Success':'Fail');
  });
  case 'architecture':{
   const selected=f.architectures.find(architecture=>architecture.name===values[0]);
   return !!selected&&!selected.tokenClient&&selected.authenticated&&f.requests.every(request=>authorizes(selected.policy,request)===authorizes(f.policy,request));
  }
  default:throw Error('Missing oracle '+a.model);
 }
}

test('security practice attaches exactly20 origins and preserves old function/output identities',()=>{
 const script=fs.readFileSync(new URL(overlay,root),'utf8');
 assert.deepEqual([...script.matchAll(/attach\('(B-[^']+)'/g)].map(m=>m[1]).sort(),origins.slice().sort());
 for(const q of questions){
  const e=L.entries.get(q.id),old=originals.get(q.id);
  for(const name of ['generate','examGenerate','guide','solution'])assert.equal(e[name],old[name],q.id+' '+name+' identity');
  assert.deepEqual(Object.keys(e).filter(k=>k!=='practiceGenerate').sort(),old.entryKeys.slice().sort());
  assert.equal(typeof e.practiceGenerate,'function');
  for(const s of old.snapshots){
   assert.deepEqual(plain(e.generate(ctx(q,s.seed,s.role))),s.legacy,q.id+' legacy output');
   assert.deepEqual(plain(e.examGenerate(ctx(q,s.seed,s.role))),s.exam,q.id+' exam output');
  }
 }
 for(const [id,old] of otherEntries){
  const current=L.entries.get(id);
  assert.deepEqual(Object.keys(current),Object.keys(old),id+' unrelated entry changed');
  for(const name of Object.keys(old))assert.equal(current[name],old[name]);
 }
});

test('20 origins x24 realistic hashed seeds x3 roles: exactly1 independently valid distinct choice',()=>{
 for(const q of questions){
  const qBefore=JSON.stringify(q),oldGuide=JSON.stringify(L.entries.get(q.id).guide),oldSolution=JSON.stringify(L.entries.get(q.id).solution);
  for(const role of roles){
   const meanings=new Set(),answers=new Set();
   for(const seed of hashedSeeds){
    const result=raw(q,seed,role),a=result.audit.practiceSecurity;
    assert.equal(result.format,'exam');assert.equal(a.schema,1);assert.equal(a.origin,q.id);
    assert(result.title&&result.prompt&&result.steps.length>=3,q.id);
    assert(result.prompt.includes('___'),q.id+' missing completion/table blank');
    assert.deepEqual(result,raw(q,seed,role),q.id+' determinism');
    const choices=[result.answer,...result.wrong];
    assert(choices.length>=4&&choices.length<=8,q.id);
    assert.equal(new Set(choices.map(normalize)).size,choices.length,q.id+' equivalent choices');
    assert.equal(a.candidates.length,choices.length);
    const evaluated=choices.map((text,i)=>{
     assert.equal(a.candidates[i].text,text);
     const values=parseCandidate(text,a);
     assert.deepEqual(values,a.candidates[i].values,q.id+' audit/render mismatch');
     return valid(values,a);
    });
    assert.equal(evaluated.filter(Boolean).length,1,q.id+' '+seed+' '+role+' oracle valid count');
    assert.equal(evaluated[0],true,q.id+' incorrect answer');
    const rejection=result.steps.find(s=>s.title==='Проверяем каждый другой вариант');
    assert(rejection,q.id+' missing individual counterexamples');
    for(const wrong of result.wrong){assert(rejection.text.includes('«'+wrong+'»'),q.id+' unexplained wrong');}
    answers.add(normalize(result.answer));
    // Constant owners/labels and enum meanings: no renamed-key or letter-order diversity.
    meanings.add(JSON.stringify(parseCandidate(result.answer,a)));
   }
   assert(answers.size>=3,q.id+' '+role+' normalized correct answer diversity '+answers.size);
   assert(meanings.size>=3,q.id+' '+role+' semantic correct answer diversity '+meanings.size);
  }
  assert.equal(JSON.stringify(q),qBefore,q.id+' question mutated');
  assert.equal(JSON.stringify(L.entries.get(q.id).guide),oldGuide);
  assert.equal(JSON.stringify(L.entries.get(q.id).solution),oldSolution);
 }
});

test('same-seed roles change genuine solutions; code completion stays code completion',()=>{
 const programs=['B-2024A-19','B-2025S-18'];
 for(const q of questions)for(const seed of hashedSeeds){
  const results=roles.map(role=>raw(q,seed,role));
  assert.equal(new Set(results.map(r=>normalize(r.answer))).size,3,q.id+' same seed role collision');
  if(programs.includes(q.id))for(const result of results){
   assert(result.code.includes('___A___')&&result.code.includes('___B___'));
   assert(result.prompt.includes('программе'));
   assert(!/что (?:выведет|возвращает)/i.test(result.prompt));
  }
 }
});

test('counterfactual: crypto receiving blanks cannot reuse sending combination; SQL AND changes admission',()=>{
 const q=questions.find(q=>q.id==='B-2025S-18');
 const send=raw(q,3,'method'),receive=raw(q,4,'method');
 assert.equal(send.answer,'A = SymmetricEncrypt; B = AsymmetricEncrypt');
 assert.equal(receive.answer,'A = AsymmetricDecrypt; B = SymmetricDecrypt');
 const oldValues=parseCandidate(send.answer,send.audit.practiceSecurity);
 assert.equal(valid(oldValues,receive.audit.practiceSecurity),false,'sender algorithms cannot restore the ciphertext');
 const sqlQ=questions.find(q=>q.id==='B-2026S-19');
 const succeeded=raw(sqlQ,2,'method'),failed=raw(sqlQ,1,'method');
 assert.equal(succeeded.answer,'A = Success; B = Success');
 assert.equal(failed.answer,'A = Fail; B = Fail');
 assert.equal(valid(['Success','Success'],failed.audit.practiceSecurity),false,'false AND rejects both rows');
});

test.after(()=>db.close());
