import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

test('live restoration preserves attempts, mastery, timestamps and local reading context without saving',()=>{
 const questions=Array.from({length:6},(_,i)=>({id:'A-'+i,world:'A',chapter:'A-basis'}));
 questions.push({id:'B-0',world:'B',chapter:'B-basis'});
 const dialog={open:false},document={activeElement:{tagName:'BUTTON'}};
 const ctx=vm.createContext({questions,dialog,document,window:{scrollY:200,scrollTo(){}},QuestAccount:{initial:null},matchMedia:()=>({matches:true})});
 vm.runInContext(readFileSync(new URL('../vendor/engine.js',import.meta.url),'utf8'),ctx);
 vm.runInContext(`
 const C={questions},E=GameEngine,byId=Object.fromEntries(questions.map(q=>[q.id,q])), $=()=>dialog;
 let s=E.fresh(),boss=null,taskCache=null,view='map',lastResult=null,storageOK=true,renders=0;
 function render(){renders++}
 function save(){throw Error('remote state echoed a save')}
 `+readFileSync(new URL('../integration/game-sync.js',import.meta.url),'utf8')+`
 globalThis.hooks={apply:applyRemoteState,get:()=>({s,boss,view,renders}),view:v=>view=v};`,ctx);
 const raw={version:1,world:'A',chapter:'A-basis',records:Object.fromEntries(questions.filter(q=>q.world==='A').map(q=>[q.id,{stage:2,solved:111,reviewed:222}])),history:[],settings:{motion:true},bosses:{A:true,B:false},started:123,
  active:{qid:'A-2',seed:48,lessonVersion:2,phase:'proof',pick:'answer-1',review:false,reviewFailed:false,helped:false,teachFrom:'original',step:2,mistake:false},
  bossAttempt:{world:'A',ids:questions.filter(q=>q.world==='A').map(q=>q.id),index:2,failed:true}};
 assert.equal(ctx.hooks.apply(raw),true);let state=ctx.hooks.get();
 assert.equal(state.view,'mission');assert.equal(state.s.active.pick,'answer-1');assert.equal(state.boss.index,2);assert.equal(state.boss.failed,true);assert.equal(state.s.xp,960);assert.equal(state.s.bosses.A,true);
 assert.equal(state.s.started,123);assert.equal(state.s.records['A-2'].reviewed,222);assert.equal(state.s.settings.motion,false);assert.equal(state.renders,1);
 dialog.open=true;assert.equal(ctx.hooks.apply({...raw,active:null}),false);assert.equal(ctx.hooks.get().s.active.qid,'A-2');
 dialog.open=false;document.activeElement.tagName='INPUT';assert.equal(ctx.hooks.apply({...raw,active:null}),false);
 document.activeElement.tagName='BUTTON';ctx.hooks.view('library');assert.equal(ctx.hooks.apply({...raw,active:null}),true);assert.equal(ctx.hooks.get().view,'library');assert.equal(ctx.hooks.get().boss,null);
 const broken={...raw,bossAttempt:{...raw.bossAttempt,index:3}};ctx.hooks.apply(broken);assert.equal(ctx.hooks.get().boss,null,'mismatched boss attempt rejected');
 const legacy={...raw,active:{...raw.active,lessonVersion:undefined,phase:'teach',teachFrom:'proof',step:3}};
 ctx.hooks.apply(legacy);const migrated=ctx.hooks.get().s;
 assert.equal(migrated.active.qid,raw.active.qid);assert.equal(migrated.active.phase,'teach');assert.equal(migrated.active.pick,null);
 assert.equal(migrated.active.step,0);assert.equal(migrated.active.lessonVersion,2);
 assert.equal(migrated.xp,960);assert.equal(migrated.records['A-2'].reviewed,222);
 const modern={...raw,active:{...raw.active,qid:'B-0',exerciseFormat:'exam-v1',pick:'o2'}};
 ctx.hooks.apply(modern);assert.equal(ctx.hooks.get().s.active.exerciseFormat,'exam-v1');assert.equal(ctx.hooks.get().s.active.pick,'o2');
 ctx.hooks.apply({...modern,active:{...modern.active,exerciseFormat:undefined}});assert.equal(ctx.hooks.get().s.active.exerciseFormat,undefined,'legacy attempt must not silently switch generators');
 ctx.hooks.apply({...raw,active:{...raw.active,exerciseFormat:'exam-v1'}});assert.equal(ctx.hooks.get().s.active.exerciseFormat,undefined,'B format never migrates A');
 for(const qid of ['A-2','B-0']){ctx.hooks.apply({...raw,active:{...raw.active,qid,exerciseFormat:'practice-v2',pick:'o2'}});assert.equal(ctx.hooks.get().s.active.exerciseFormat,'practice-v2');assert.equal(ctx.hooks.get().s.active.pick,'o2');}
 ctx.hooks.apply({...raw,settings:{...raw.settings,studyMode:'free'}});assert.equal(ctx.hooks.get().s.settings.studyMode,'free');
 ctx.hooks.apply(raw);assert.equal(ctx.hooks.get().s.settings.studyMode,'route','old saves default to route without resetting active attempt');
});
