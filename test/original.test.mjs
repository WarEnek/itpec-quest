import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {createQuestServer} from '../server.mjs';
test('original viewer: authenticated, read-only, complete photos without solutions',async()=>{
 const dir=mkdtempSync('/tmp/quest-original-api-'),server=createQuestServer({dataDir:dir,secure:false,rateLimits:false});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port,course=JSON.parse(readFileSync(new URL('../vendor/data.json',import.meta.url)));
 try{
  assert.equal((await fetch(base+'/original?q=A-2025S-1')).status,401);
  assert.equal((await fetch(base+'/api/original?q=A-2025S-1')).status,401);
  const registered=await fetch(base+'/api/register',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({username:'original_reader',password:'Original-test-password-42'})});
  assert.equal(registered.status,201);
  const headers={Cookie:registered.headers.get('set-cookie').split(';')[0]},before=await (await fetch(base+'/api/progress',{headers})).json();
  const html=await fetch(base+'/original',{headers});assert.equal(html.status,200);assert.match(html.headers.get('content-security-policy'),/script-src 'self'/);
  assert.doesNotMatch(await html.text(),/account\.js|game\.js|course\.js/);
  for(const q of [course.questions[0],course.questions.find(q=>q.world==='B'&&q.images.length>1)]){
   const response=await fetch(base+'/api/original?q='+q.id,{headers});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
   const original=await response.json();assert.deepEqual(Object.keys(original).sort(),['id','images','number','season','world']);
   assert.deepEqual(original.images,q.images.map(id=>course.images[id]));
  }
  assert.equal((await fetch(base+'/api/original?q=missing',{headers})).status,404);
  assert.equal((await fetch(base+'/api/original?q=__proto__',{headers})).status,404);
  assert.deepEqual(await (await fetch(base+'/api/progress',{headers})).json(),before);
 }finally{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true})}
});
