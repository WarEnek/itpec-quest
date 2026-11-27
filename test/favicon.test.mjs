import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync} from 'node:fs';
import {createQuestServer} from '../server.mjs';

test('favicon is public, same-origin on every page and does not alter saved progress',async()=>{
 const server=createQuestServer({dataDir:mkdtempSync('/tmp/quest-favicon-test-'),secure:false,rateLimits:false});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const source=readFileSync(new URL('../public/favicon.svg',import.meta.url),'utf8');
  assert(source.includes('viewBox="0 0 64 64"'));assert(!/<script|https?:\/\//.test(source.replace('http://www.w3.org/2000/svg','')));
  for(const path of ['/favicon.svg','/favicon.svg?v=1']){
   const r=await fetch(base+path);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^image\/svg\+xml/);assert.equal(await r.text(),source);
  }
  const reg=await fetch(base+'/api/register',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({username:'favicon_test',password:'favicon-check-password'})});assert.equal(reg.status,201);
  const cookie=reg.headers.get('set-cookie').split(';')[0],saved=await fetch(base+'/api/progress',{headers:{Cookie:cookie}}).then(r=>r.json());
  for(const path of ['/','/play','/original']){
   const r=await fetch(base+path,{headers:{Cookie:cookie}});assert.equal(r.status,200);const html=await r.text();
   assert.match(html,/<link rel="icon" type="image\/svg\+xml" sizes="any" href="\/favicon\.svg\?v=1">/);
  }
  assert.deepEqual(await fetch(base+'/api/progress',{headers:{Cookie:cookie}}).then(r=>r.json()),saved);
 }finally{await new Promise(r=>server.close(r))}
});
