import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createQuestServer} from '../server.mjs';
const password='Long-test-pass_42';
const course=JSON.parse(readFileSync(new URL('../vendor/data.json',import.meta.url)));
test('accounts, owner isolation, conflicts, recovery, restart durability',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'itpec-quest-api-'));let server,base;
 async function start(){server=createQuestServer({dataDir:dir,secure:false,rateLimits:false});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;}
 async function stop(){await new Promise(r=>server.close(r))}
 async function request(url,{method='GET',cookie='',data,origin=base,expectedUser}={}){const res=await fetch(base+url,{method,headers:{Origin:origin,Cookie:cookie,...(data?{'Content-Type':'application/json'}:{}),...(expectedUser?{'X-Quest-User':expectedUser}:{})},body:data?JSON.stringify(data):undefined,redirect:'manual'});const value=(res.headers.get('Content-Type')||'').includes('json')?await res.json():await res.text();return{status:res.status,value,cookie:res.headers.get('Set-Cookie')?.split(';')[0],headers:res.headers};}
 try{
  await start();
  assert.equal((await request('/healthz')).value.ok,true);assert.equal((await request('/api/progress')).status,401);assert.equal((await request('/play')).status,302);assert.equal((await request('/course.js')).status,401);
  assert.equal((await request('/api/register',{method:'POST',origin:'https://evil.test',data:{username:'explorer',password}})).status,403);
  assert.equal((await request('/api/register',{method:'POST',data:{username:'<svg>',password}})).status,400);
  assert.equal((await request('/api/register',{method:'POST',data:{username:'explorer',password:'short'}})).status,400);
  const a=await request('/api/register',{method:'POST',data:{username:'Explorer',password}});
  assert.equal(a.status,201);assert.equal(a.value.user.username,'explorer');assert(a.value.recoveryCode.length>40);assert(a.headers.get('Set-Cookie').includes('HttpOnly'));assert(a.headers.get('Set-Cookie').includes('SameSite=Lax'));
  assert.equal((await request('/api/register',{method:'POST',data:{username:'EXPLORER',password}})).status,409);
  const b=await request('/api/register',{method:'POST',data:{username:'other_user',password}});assert.equal(b.status,201);
  assert.equal((await request('/api/login',{method:'POST',data:{username:'explorer',password:'incorrect-pass'}})).status,401);
  assert.equal((await request('/api/login',{method:'POST',data:{username:'nonexistent',password}})).status,401);
  const a2=await request('/api/login',{method:'POST',data:{username:'explorer',password}});assert.equal(a2.status,200);assert.equal((await request('/play',{cookie:a.cookie})).status,200);
  const state=a.value.state,id=course.questions[0].id;state.records[id]={stage:1,errors:1,attempts:1,after:[],reviewErrors:0};state.xp=999999;
  state.active={qid:id,phase:'teach',seed:5479,pick:null,review:false,helped:true,reviewFailed:false,teachFrom:'original',step:1,mistake:true};
  const saved=await request('/api/progress',{method:'PUT',cookie:a.cookie,data:{state,revision:0,userId:b.value.user.id}});assert.equal(saved.status,200);assert.equal(saved.value.revision,1);
  const personal=await request('/api/progress',{cookie:a2.cookie});assert.equal(personal.value.state.xp,40);assert.equal(personal.value.state.active.phase,'teach');
  const unchanged=await request('/api/progress?since=1',{cookie:a.cookie,expectedUser:a.value.user.id});assert.equal(unchanged.status,200);assert.equal(unchanged.value.revision,1);assert.equal(unchanged.value.state,undefined);assert.equal(unchanged.headers.get('Cache-Control'),'no-store');
  assert.deepEqual((await request('/api/progress?since=0',{cookie:a.cookie})).value.state,personal.value.state);
  assert.equal((await request('/api/progress?since=1')).status,401);
  assert.equal((await request('/api/progress?since=0',{cookie:b.cookie,expectedUser:a.value.user.id})).status,401);
  assert.equal((await request('/api/progress',{method:'PUT',cookie:b.cookie,expectedUser:a.value.user.id,data:{state,revision:0}})).status,401);
  const other=await request('/api/progress?userId='+a.value.user.id,{cookie:b.cookie});assert.equal(other.value.revision,0);assert.equal(other.value.state.xp,0);
  const conflict=await request('/api/progress',{method:'PUT',cookie:a2.cookie,data:{state:b.value.state,revision:0}});assert.equal(conflict.status,409);assert.equal(conflict.value.revision,1);
  assert.equal((await request('/api/progress',{method:'PUT',cookie:a.cookie,data:{state:{...state,records:{unknown:{stage:2}}},revision:1}})).status,400);
  assert.equal((await request('/api/progress',{method:'PUT',cookie:a.cookie,data:{state,revision:-1}})).status,400);
  assert.equal((await request('/api/progress',{method:'PUT',cookie:a.cookie,data:{state,revision:1},origin:'null'})).status,403);
  await stop();await start();
  const resumed=await request('/api/session',{cookie:a.cookie});assert.equal(resumed.status,200);assert.equal(resumed.value.revision,1);assert.deepEqual(resumed.value.state.active,personal.value.state.active);
  const db=new DatabaseSync(path.join(dir,'quest.sqlite'));const row=db.prepare('SELECT * FROM users WHERE username=?').get('explorer');assert(!row.password_hash.includes(password));assert(!row.recovery_hash.includes(a.value.recoveryCode));db.close();
  assert.equal((await request('/api/recover',{method:'POST',data:{username:'explorer',password:'replacement-pass',recoveryCode:'wrong'}})).status,401);
  const recovered=await request('/api/recover',{method:'POST',data:{username:'explorer',password:'replacement-pass',recoveryCode:a.value.recoveryCode}});assert.equal(recovered.status,200);assert.notEqual(recovered.value.recoveryCode,a.value.recoveryCode);assert.equal(recovered.value.revision,1);
  assert.equal((await request('/api/session',{cookie:a.cookie})).status,401);assert.equal((await request('/api/session',{cookie:a2.cookie})).status,401);
  assert.equal((await request('/api/recover',{method:'POST',data:{username:'explorer',password,recoveryCode:a.value.recoveryCode}})).status,401);
  const after=await request('/api/login',{method:'POST',data:{username:'explorer',password:'replacement-pass'}});assert.equal(after.status,200);assert.equal(after.value.state.xp,40);
  assert.equal((await request('/api/logout',{method:'POST',cookie:after.cookie,data:{}})).status,200);assert.equal((await request('/api/session',{cookie:after.cookie})).status,401);assert.equal((await request('/api/session',{cookie:b.cookie})).status,200);
 }finally{if(server?.listening)await stop();rmSync(dir,{recursive:true,force:true})}
});
test('persistent rate limits, secure cookies and concurrent registration',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'itpec-quest-limits-'));let server,base;
 async function start(){server=createQuestServer({dataDir:dir,secure:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;}
 async function send(username,pw=password){const res=await fetch(base+'/api/register',{method:'POST',headers:{Origin:base.replace('http:','https:'),'Content-Type':'application/json'},body:JSON.stringify({username,password:pw})});return{status:res.status,headers:res.headers,value:await res.json()};}
 try{await start();const results=await Promise.all([send('same_user'),send('same_user')]);assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);assert(results.find(r=>r.status===201).headers.get('Set-Cookie').includes('Secure'));
  for(let i=0;i<14;i++)await send('same_user');assert.equal((await send('new_user')).status,429);
  await new Promise(r=>server.close(r));await start();assert.equal((await send('new_user')).status,429);
 }finally{if(server?.listening)await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true})}
});
