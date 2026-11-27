// Inserted inside the original game closure by build.mjs. Both boot and live
// sync use the same restoration rules; receiving state must never call save().
function restoreAccountState(raw){
 const next=raw?E.clean(raw,C.questions):E.fresh();
 next.contentVersion=globalThis.QuestLessons?.version||2;
 next.settings.studyMode=raw?.settings?.studyMode==='free'?'free':'route';
 if(Number.isSafeInteger(raw?.started)&&raw.started>0)next.started=raw.started;
 for(const [id,r] of Object.entries(next.records))for(const field of ['solved','reviewed']){
  if(Number.isSafeInteger(raw.records[id][field]))r[field]=raw.records[id][field];
 }
 const a=raw?.active,b=raw?.bossAttempt;
 let nextBoss=null;
 if(a&&byId[a.qid]&&['original','method','transfer','proof','teach'].includes(a.phase)&&Number.isSafeInteger(a.seed)&&a.seed>0){
  const version=globalThis.QuestLessons?.version||2,updated=a.lessonVersion!==version;
  next.active={qid:a.qid,seed:a.seed,lessonVersion:version,phase:a.phase,pick:!updated&&typeof a.pick==='string'?a.pick:null,review:!!a.review,reviewFailed:!!a.reviewFailed,helped:!!a.helped,teachFrom:['original','method','transfer','proof'].includes(a.teachFrom)?a.teachFrom:'original',step:updated?0:Math.max(0,Math.min(99,Number(a.step)||0)),mistake:!!a.mistake};
  if(a.exerciseFormat==='exam-v1'&&byId[a.qid].world==='B')next.active.exerciseFormat='exam-v1';
  if(a.exerciseFormat==='practice-v2')next.active.exerciseFormat='practice-v2';
 }
 if(next.active&&b&&['A','B'].includes(b.world)&&E.mastered(next,b.world)===C.questions.filter(q=>q.world===b.world).length&&Array.isArray(b.ids)&&b.ids.length===6&&b.ids.every(id=>byId[id]?.world===b.world)&&Number.isInteger(b.index)&&b.index>=0&&b.index<6&&b.ids[b.index]===next.active.qid){
  nextBoss={world:b.world,index:b.index,ids:b.ids,failed:!!b.failed};
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)next.settings.motion=false;
 s=next;boss=nextBoss;taskCache=null;
}
function applyRemoteState(raw){
 // Keep textbook dialogs, file import confirmations and text entry intact.
 // The account layer will retry without advancing its revision in the meantime.
 if ($('dialog').open||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))return false;
 const previous=JSON.stringify(s.active),scroll=window.scrollY;
 restoreAccountState(raw);
 if(previous!==JSON.stringify(s.active)&&['map','mission','result','bossResult'].includes(view)){
  view=s.active?'mission':'map';lastResult=null;
 }
 render(false);
 window.scrollTo({top:scroll,behavior:'instant'});
 return true;
}
try{restoreAccountState(QuestAccount.initial);if(s.active)view='mission'}catch{storageOK=false}
