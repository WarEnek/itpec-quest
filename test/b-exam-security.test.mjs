import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';

const root=new URL('../',import.meta.url);
const origins=['2024S','2024A','2025S','2025A','2026S'].flatMap(session=>[17,18,19,20].map(n=>'B-'+session+'-'+n));
const sourceBytes=fs.readFileSync(new URL('vendor/data.json',root));
const course=JSON.parse(sourceBytes),questions=origins.map(id=>course.questions.find(q=>q.id===id));
const files=['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js',...fs.readdirSync(new URL('integration/',root)).filter(n=>/^lessons-.+\.js$/.test(n)).sort().map(n=>'integration/'+n)];
const ctx=vm.createContext({}),before=new Map();
for(const file of files){
 if(file==='integration/lessons-z-b-exam-security.js')for(const id of origins){
  const entry=ctx.QuestLessons.entries.get(id);
  before.set(id,{generate:entry.generate,guide:entry.guide,solution:entry.solution});
 }
 vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),ctx,{filename:file});
}
const L=ctx.QuestLessons,K=ctx.ChallengeKit;
L.install();
const own=q=>L.entries.get(q.id);
function raw(q,seed,role){
 const r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1);
 const int=(a,b)=>a+Math.floor(r()*(b-a+1)),pick=a=>a[int(0,a.length-1)];
 return own(q).examGenerate({r,int,pick,role,seed,q});
}
const plain=value=>JSON.parse(JSON.stringify(value));

// Symbolic key executor: operations reject a wrong owner or wrong public/private
// part. This models the key-direction contract, not cryptographic security.
const parseKey=text=>{const [owner,part]=text.split(':');return {owner,part};};
function sign(author,key){return key.owner===author&&key.part==='private'?{author}:null;}
function verify(signature,key){return !!signature&&key.owner===signature.author&&key.part==='public';}
function encrypt(receiver,key){return key.owner===receiver&&key.part==='public'?{receiver}:null;}
function decrypt(packet,key){return !!packet&&key.owner===packet.receiver&&key.part==='private';}

// Execute proposed rights on every required read/write and every forbidden write.
function rightsWork(tags,a){
 for(let i=0;i<a.requirements.length;i++){
  const rights=tags[i].split('|'),req=a.requirements[i];
  for(let j=0;j<a.groups.length;j++){
   const r=rights[j],group=a.groups[j],canRead=r==='R'||r==='RW',canWrite=r==='RW';
   if(canRead!==req.readers.includes(group)||canWrite!==req.writers.includes(group))return false;
  }
 }
 return !a.adminReads&&!a.adminWrites;
}
function zonesWork(tags,a){
 const zones=Object.fromEntries(['A','B','C'].map((letter,i)=>[letter,tags[i]]));
 const expected=(from,to)=>from==='PRIVATE'&&['PUBLIC','DMZ'].includes(to)||from==='PUBLIC'&&to==='DMZ'||from==='DMZ'&&to==='PUBLIC';
 return new Set(tags).size===3&&a.rules.every(rule=>{
  const from=zones[rule.from],to=zones[rule.to];
  if(rule.service===a.publicService&&(from!=='PUBLIC'||to!=='DMZ'))return false;
  if(rule.service===a.managementService&&(from!=='PRIVATE'||to!=='DMZ'))return false;
  if(rule.service==='DNS and approved updates'&&(from!=='DMZ'||to!=='PUBLIC'))return false;
  return rule.allow===expected(from,to);
 });
}
function classify(pattern){
 if(pattern.rows.length===0&&pattern.offlineComputations>0)return 'offline';
 const names=new Set(pattern.rows.map(row=>row[2]));
 if(names.size===1&&new Set(pattern.rows.map(row=>row[4])).size>1)return 'brute';
 if(names.size>1&&pattern.leakedPairs)return 'stuffing';
 throw Error('Unclassifiable training pattern');
}
// Capability descriptions independent of the generator's construction of choices.
const capabilities={
 'spoofed-link':{redirectsToFakeSite:true},'bad-signature':{signatureCheck:true},'sql-parameter':{changesSQL:true},
 patch:{closesOsHole:true},antivirus:{detectsKnownMalware:true},spam:{filtersInitialMail:true},
 backup:{oldState:true},disk:{atRest:true},mirror:{repeatsCurrent:true},
 pki:{certifiedSigningKeys:true},spf:{mailSendingPolicy:true},vpn:{encryptedChannel:true},waf:{httpInspection:true},
 education:{verifiesHumanRequests:true},'no-phone':{blocksBusiness:true},'ip-block':{webFilter:true},
 lockout:{limitsOnlineAttempts:true},https:{encryptedChannel:true},'social-ban':{restrictsPosts:true},
 'marker-block':{checksClassification:true},'all-public-block':{blocksBusiness:true},'secret-scan':{findsSourceSecrets:true},
 'public-review':{examinesPublishedContent:true},'human-review':{beforePublication:true},'unauthorized-only':{onlyIllegalActors:true},
 mfa:{independentLoginFactor:true},complexity:{passwordSyntax:true},'unusual-location':{comparesAccountPlace:true},traffic:{countsBytes:true},'patch-status':{patchInventory:true},
 restart:{startsCurrentState:true},'least-privilege':{scopesPermissions:true},encryption:{atRest:true},
 'risk-priority':{knownExploitFirst:true},'all-immediate':{allTestsWithinSingleTest:true},'scan-after':{onlyAfterPatch:true},
 disable:{downtimeDays:true},'packet-only':{portsOnly:true},rotation:{expiresLeakedCredential:true},'repo-mfa':{repositoryLoginOnly:true},hide:{changesVisibilityOnly:true},'api-logs':{afterUse:true}
};
const has=(tag,property)=>!!capabilities[tag]?.[property];
function validCombination(tags,a){
 switch(a.kind){
  case 'phishing':return tags[0]==='phishing'&&has(tags[1],'redirectsToFakeSite')&&a.channel==='email'&&!a.sqlChanged&&!a.intercepted;
  case 'pki':{
   const [certificate,incoming,signature]=tags.map(parseKey);
   return certificate.owner===a.server&&certificate.part==='public'&&certificate.owner!==a.revoked&&
    decrypt(encrypt(a.reader,incoming),{owner:a.reader,part:'private'})&&verify(sign(a.signer,signature),{owner:a.signer,part:'public'});
  }
  case 'sql-waf':return a.sqlChanged&&!a.dbDirect&&tags[0]==='sql'&&has(tags[1],'httpInspection');
  case 'zones':return zonesWork(tags,a);
  case 'ransomware':return a.infection>a.cleanSnapshot&&a.patchedSpreadBlocked&&has(tags[0],'closesOsHole')&&has(tags[1],'oldState');
  case 'sign-encrypt':return verify(sign(a.sender,parseKey(tags[0])),{owner:a.sender,part:'public'})&&decrypt(encrypt(a.recipient,parseKey(tags[1])),{owner:a.recipient,part:'private'});
  case 'pki-waf':return has(tags[0],'certifiedSigningKeys')&&has(tags[1],'httpInspection');
  case 'social-lockout':return has(tags[0],'verifiesHumanRequests')&&has(tags[1],'limitsOnlineAttempts')&&a.online&&a.attempts>a.limit&&a.accountCount===1;
  case 'upload-crypto':{
   // A(data,KDF(secret)): inverse requires a symmetric secret. B(secret,public):
   // inverse requires receiver private key, and hashing has no inverse.
   const secret={part:'shared',public:false},publicKey={part:'public',public:true};
   const works=(algorithm,key)=>algorithm==='symmetric'?key.part==='shared'&&!key.public:algorithm==='asymmetric'?key.part==='public':false;
   return works(tags[0],secret)&&works(tags[1],publicKey)&&!a.databaseHasPassword;
  }
  case 'publication':return has(tags[0],'checksClassification')&&has(tags[1],'examinesPublishedContent')&&!a.containsSecrets&&a.uploadAuthorized;
  case 'mfa-location':return has(tags[0],'independentLoginFactor')&&has(tags[1],'comparesAccountPlace')&&a.home!==a.foreign&&!a.travel;
  case 'db-recovery':return has(tags[0],'oldState')&&has(tags[1],'scopesPermissions')&&a.mirrorAfterRows===0&&a.rows>0&&a.changesAfterSnapshot===0;
  case 'patch-waf':return has(tags[0],'knownExploitFirst')&&has(tags[1],'httpInspection')&&a.days<=a.deadline&&a.days*a.components>a.days&&a.days*24>a.downtime;
  case 'hybrid-recipient':return tags[0]==='hybrid'&&tags[1]===a.recipient&&a.symmetricSeconds<=a.budget&&a.publicSeconds>a.budget&&a.authenticatedRecipientKey;
  case 'secret-rotation':return has(tags[0],'findsSourceSecrets')&&has(tags[1],'expiresLeakedCredential')&&a.publicCopiesExist&&a.days>0;
  case 'auth-patterns':return tags.every((tag,i)=>tag===classify(a.patterns[i]));
  case 'rights':return rightsWork(tags,a);
  default:throw Error('Missing independent predicate '+a.kind);
 }
}

test('security overlay covers exactly 20 origins, preserves guides/legacy and does not mutate q or source',()=>{
 assert.equal(origins.length,20);
 const script=fs.readFileSync(new URL('integration/lessons-z-b-exam-security.js',root),'utf8');
 const attached=[...script.matchAll(/attach\('(B-[^']+)'/g)].map(m=>m[1]);
 assert.deepEqual(attached.slice().sort(),origins.slice().sort());
 for(const q of questions){
  assert(q?.text?.length>300,q?.id);
  const e=own(q),old=before.get(q.id),initial=JSON.stringify(q);
  assert.equal(e.generate,old.generate);assert.equal(e.guide,old.guide);assert.equal(e.solution,old.solution);
  assert.equal(typeof e.examGenerate,'function');
  for(const role of ['method','transfer','proof'])for(let seed=1;seed<=30;seed++){
   raw(q,seed,role);L.exercise(q,seed,role);
  }
  assert.equal(JSON.stringify(q),initial,q.id+' q mutation');
  assert.equal(L.exercise(q,12,'transfer','legacy').format==='exam',false);
 }
 assert(sourceBytes.equals(fs.readFileSync(new URL('vendor/data.json',root))));
});

test('20 security origins x every role: exam type, 4-8 distinct choices, tables, determinism and variation',()=>{
 for(const q of questions){
  const instruction=q.text.slice(0,300).replace(/\s+/g,' ');
  for(const role of ['method','transfer','proof']){
   const signatures=new Set(),variants=new Set();
   for(let seed=1;seed<=80;seed++){
    const generated=raw(q,seed,role),task=L.exercise(q,seed,role),values=[generated.answer,...generated.wrong];
    assert.equal(generated.format,'exam');assert.equal(task.format,'exam');
    assert(values.length>=4&&values.length<=8,q.id+' group size');
    assert(values.every(x=>typeof x==='string'));assert.equal(new Set(values).size,values.length);
    assert(task.prompt.includes('___')||task.code?.length>80,q.id+' explicit exam blanks');
    if(/in the program/.test(instruction))assert(task.code?.includes('___'),q.id+' program completion lost');
    assert.equal(task.choices.filter(c=>c.correct).length,1);assert.equal(task.choices.length,values.length);
    assert.equal(task.choices.find(c=>c.correct).text,generated.answer);
    assert(generated.steps.length>=5&&task.steps.length>=8,q.id+' concrete teaching');
    assert(generated.steps.some(s=>s.table?.rows.length>=2),q.id+' authored trace table');
    for(const s of generated.steps){
     assert(s.text.trim().length>20,q.id+' empty explanation');
     if(s.table){
      assert(s.table.columns.length>=2&&s.table.columns.length<=6);assert(s.table.rows.length>=2&&s.table.rows.length<=16);
      assert(s.table.rows.every(row=>row.length===s.table.columns.length));
     }
    }
    const disproof=generated.steps.find(s=>/КАЖДЫЙ/.test(s.title));assert(disproof,q.id);
    for(const wrong of generated.wrong)assert(disproof.text.includes(wrong),q.id+' unexamined distractor '+wrong);
    assert.equal(JSON.stringify(task),JSON.stringify(L.exercise(q,seed,role)),q.id+' unstable');
    variants.add(generated.audit.variant);signatures.add(task.signature);
   }
   assert.equal(variants.size,3);assert(signatures.size>=3,q.id+' weak consecutive seeds');
  }
  for(const seed of [1,2,3,17,817623,4294967295]){
   const atSameSeed=['method','transfer','proof'].map(role=>L.exercise(q,seed,role));
   assert.equal(new Set(atSameSeed.map(t=>t.signature)).size,3,q.id+' role conditions repeated');
   const transfer=K.transfer(q,course,seed),method=K.evidence(q,K.rng(seed+37));
   assert.equal(new Set([transfer.signature,transfer.proof.signature,method.signature]).size,3,q.id+' attempt repeated');
  }
 }
});

test('independently disprove EVERY semantic, key, firewall and rights distractor',()=>{
 for(const q of questions)for(const role of ['method','transfer','proof'])for(let seed=1;seed<=80;seed++){
  const t=raw(q,seed,role),a=t.audit;
  if(a.form!=='combination')continue;
  const passing=a.choices.filter(choice=>validCombination(plain(choice.tags),plain(a)));
  assert.equal(passing.length,1,q.id+' equivalent valid or missing correct option');
  assert.equal(passing[0].text,t.answer,q.id+' incorrect combination');
  for(const wrong of t.wrong){
   const choice=a.choices.find(choice=>choice.text===wrong);assert(choice,q.id);
   assert.equal(validCombination(plain(choice.tags),plain(a)),false,q.id+' valid distractor '+wrong);
  }
 }
});

test('entropy is exact integer log2 of R^L, not generator floating arithmetic',()=>{
 const q=questions.find(q=>q.id==='B-2024A-18');
 for(const role of ['method','transfer','proof'])for(let seed=1;seed<=100;seed++){
  const t=raw(q,seed,role),a=t.audit;
  assert.equal(a.password.length,a.length);assert.equal(a.pool,a.sets.reduce((sum,k)=>sum+a.pools[k],0));
  const space=BigInt(a.pool)**BigInt(a.length),bits=space.toString(2).length-1;
  assert.equal(t.answer,bits+' бит');assert(!t.wrong.includes(bits+' бит'));
  const trace=t.steps.find(s=>s.table).table;
  assert.equal(trace.rows.find(row=>row[0]==='R')[1],String(a.pool));
  assert.equal(trace.rows.find(row=>row[0]==='L')[1],String(a.password.length));
  assert.equal(trace.rows.find(row=>row[0]==='floor')[1],String(bits));
 }
});

test('SQL outcomes independently execute all proposed statements in SQLite, including OR/AND precedence',()=>{
 const q=questions.find(q=>q.id==='B-2026S-19'),db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE users(username TEXT COLLATE BINARY, password TEXT)');
 try{
  for(const role of ['method','transfer','proof'])for(let seed=1;seed<=100;seed++){
   const t=raw(q,seed,role),a=t.audit;db.exec('DELETE FROM users');
   for(const user of a.users)db.prepare('INSERT INTO users VALUES (?,?)').run(user.username,user.password);
   const counts=a.inputs.map(input=>db.prepare(a.template.replace('<name>',input)).all().length);
   const expected='A = '+(counts[0]?'Success':'Fail')+'; B = '+(counts[1]?'Success':'Fail');
   assert.equal(t.answer,expected,q.id+' SQL mismatch');
   for(const wrong of t.wrong)assert.notEqual(wrong,expected);
   const trace=t.steps.find(s=>s.table).table;
   assert.deepEqual(Array.from(trace.rows,row=>Number(row[1])),Array.from(counts));
  }
 }finally{db.close();}
});

test('server boundary rejects own-object business violation and foreign-object operations',()=>{
 const q=questions.find(q=>q.id==='B-2026S-20');
 for(const role of ['method','transfer','proof'])for(let seed=1;seed<=50;seed++){
  const t=raw(q,seed,role),a=t.audit;
  const acceptable=a.architectures.filter(x=>!x.tokenOnClient&&x.authenticate&&x.authorize&&x.business);
  assert.equal(acceptable.length,1);assert.equal(acceptable[0].id,t.answer);
  for(const wrong of t.wrong)assert(!acceptable.some(x=>x.id===wrong));
  const policy=(user,owner,editor)=>user===owner&&(!a.needsEditor||editor);
  assert.equal(policy('Alice','Bob',true),false);
  if(a.needsEditor)assert.equal(policy('Alice','Alice',false),false);
  const cloudCalls=policy(a.user,a.owner,a.editor)?1:0;
  assert(t.steps.some(s=>s.text.includes(cloudCalls+' облачны')));
  const trace=t.steps.find(s=>s.table).table;
  for(const architecture of a.architectures){
   const row=trace.rows.find(r=>r[0]===architecture.id);
   assert.equal(row[1],architecture.tokenOnClient?'есть':'нет');
   assert.equal(row[2],architecture.authorize&&architecture.business?'проверяется':'не проверяется');
  }
 }
});
