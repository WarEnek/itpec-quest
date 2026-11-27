import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {createQuestServer} from '../server.mjs';

test('old clients cannot downgrade a migrated save, including completed attempts',async()=>{
 const dir=mkdtempSync('/tmp/quest-content-version-'),server=createQuestServer({dataDir:dir,secure:false,rateLimits:false});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const registration=await fetch(base+'/api/register',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({username:'migration_user',password:'migration-test-password'})});
  const cookie=registration.headers.get('set-cookie').split(';')[0],original=await registration.json(),state=structuredClone(original.state);
  const put=(state,revision)=>fetch(base+'/api/progress',{method:'PUT',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({state,revision})});
  state.contentVersion=2;
  state.records['A-2024S-1']={stage:1,after:[],errors:0,reviewErrors:0,attempts:1};
  state.active={qid:'A-2024S-2',seed:932891,lessonVersion:2,phase:'proof',pick:null};
  assert.equal((await put(state,0)).status,200);
  const old=structuredClone(state);delete old.contentVersion;delete old.active.lessonVersion;
  assert.equal((await put(old,1)).status,426);
  old.active=null;assert.equal((await put(old,1)).status,426,'old completed attempt must not overwrite current progress');
  const saved=await (await fetch(base+'/api/progress',{headers:{Cookie:cookie}})).json();
  assert.equal(saved.revision,1);assert.equal(saved.state.xp,40);assert.equal(saved.state.active.lessonVersion,2);
  assert.equal(saved.state.contentVersion,2);
  const migrated=structuredClone(saved.state);migrated.active.pick='o1';
  assert.equal((await put(migrated,1)).status,200,'current client remains able to save');
  const exam=structuredClone(migrated);exam.active={qid:'B-2024S-3',seed:345923,phase:'transfer',lessonVersion:2,pick:'o2',exerciseFormat:'exam-v1'};
  assert.equal((await put(exam,2)).status,200);
  const downgraded=structuredClone(exam);delete downgraded.active.exerciseFormat;
  assert.equal((await put(downgraded,3)).status,426,'old device cannot reinterpret an exam selection as legacy output');
  const examSaved=await(await fetch(base+'/api/progress',{headers:{Cookie:cookie}})).json();assert.equal(examSaved.revision,3);assert.equal(examSaved.state.active.exerciseFormat,'exam-v1');assert.equal(examSaved.state.active.pick,'o2');
  const resumed=structuredClone(exam);resumed.active.phase='proof';assert.equal((await put(resumed,3)).status,200,'exam attempt can advance without a reset');
 }finally{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true})}
});
