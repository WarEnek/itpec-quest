import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanProgress} from '../server.mjs';
import '../integration/route.js';
const C=JSON.parse(readFileSync(new URL('../vendor/data.json',import.meta.url))),E=globalThis.GameEngine,R=globalThis.QuestRoute;
for(const world of ['A','B'])test(`${world}: new-question route and separate reviews reach every question and mastery`,()=>{
 let s=E.fresh();s.world=world;s.chapter=C.chapters.find(c=>c.world===world&&c.count).id;
 const qs=C.questions.filter(q=>q.world===world),seen=new Set();let attempts=0;
 while(R.learn(s,C.questions,C.chapters)){
  const q=R.learn(s,C.questions,C.chapters);assert.equal(s.records[q.id]?.stage||0,0);assert.equal(q.world,world);
  s.chapter=q.chapter;E.credit(s,q.id,'learn-'+attempts,false);s=cleanProgress(s);seen.add(q.id);attempts++;
  assert(attempts<=qs.length);
 }
 assert.equal(attempts,qs.length);assert.equal(R.progress(s,qs).passed,qs.length);assert.equal(E.mastered(s,world),0);assert.equal(s.xp,qs.length*40);
 while(E.mastered(s,world)<qs.length&&attempts<qs.length*3){
  const q=R.review(s,C.questions);assert(q);assert.equal(q.world,world);
  const before=E.record(s,q.id).stage,review=E.due(s,q.id);s.chapter=q.chapter;
  E.credit(s,q.id,'test-'+attempts,review);s=cleanProgress(s);
  assert.equal(s.records[q.id].stage,review?2:Math.max(before,1));
  seen.add(q.id);attempts++;
 }
 assert.equal(seen.size,qs.length);assert.equal(E.mastered(s,world),qs.length);assert.equal(s.xp,qs.length*160);
 console.log(JSON.stringify({world,questions:qs.length,attempts,mastered:E.mastered(s,world),xp:s.xp}));
});
test('selected chapter wins over older due reviews; next chapter follows curriculum order',()=>{
 const s=E.fresh(),basis=C.questions.filter(q=>q.chapter==='A-basis');
 for(const q of basis.slice(0,4))E.credit(s,q.id,'old');assert(E.due(s,basis[0].id));
 s.chapter='A-security';assert.equal(R.learn(s,C.questions,C.chapters).chapter,'A-security');
 for(const q of C.questions.filter(q=>q.chapter==='A-security'))E.credit(s,q.id,'selected');
 assert.equal(R.learn(s,C.questions,C.chapters).chapter,'A-oop');
 assert.equal(R.review(s,C.questions).chapter,'A-security');
 const fresh=E.fresh();E.credit(fresh,basis[0].id,'first');assert.equal(R.review(fresh,C.questions),null,'review never silently starts a new question to fill spacing');
});
test('repeated practice does not award duplicate XP or bypass distinct-question spacing',()=>{
 const s=E.fresh(),q=C.questions[0];E.credit(s,q.id,'first');
 for(let i=0;i<8;i++)E.credit(s,q.id,'same-again-'+i);
 assert.equal(s.xp,40);assert.equal(s.records[q.id].stage,1);assert.equal(E.due(s,q.id),false);
 for(const other of C.questions.slice(1,4))E.credit(s,other.id,'other');
 assert.equal(E.due(s,q.id),true);E.credit(s,q.id,'review',true);assert.equal(s.records[q.id].stage,2);assert.equal(s.xp,280);
 E.credit(s,q.id,'practice',false);assert.equal(s.xp,280);
});
