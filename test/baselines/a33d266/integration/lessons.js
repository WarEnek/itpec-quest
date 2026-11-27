/* Curated, question-specific teaching. No chapter-level or masked-prose fallback. */
(()=>{
 'use strict';
 const entries=new Map(),K=globalThis.ChallengeKit,VERSION=2;
 const fmt=n=>Number.isInteger(n)?String(n):Number(n.toFixed(10)).toString().replace('.',',');
 const steps=list=>list.map((v,i)=>typeof v==='string'?{title:'Шаг '+(i+1),text:v}:v);
 function register(id,entry){
  if(entries.has(id))throw Error('Duplicate lesson: '+id);
  if(!Array.isArray(entry.solution)||entry.solution.length<3||typeof entry.generate!=='function')throw Error('Incomplete lesson: '+id);
  entries.set(id,entry);
 }
 function get(q){const e=entries.get(q.id);if(!e)throw Error('Missing lesson: '+q.id);return e}
 function exercise(q,seed,role='transfer'){
  const entry=get(q),r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1)),pick=a=>a[int(0,a.length-1)];
  const raw=entry.generate({r,int,pick,role,seed,q}),answer=String(raw.answer);
  if(!raw.title||!raw.prompt||!raw.steps?.length||!raw.wrong?.length||raw.answer==null||(typeof raw.answer==='number'&&!Number.isFinite(raw.answer)))throw Error('Incomplete exercise: '+q.id+' '+role);
  const values=[...new Set([answer,...raw.wrong.map(String)])];
  if(values.length<3)throw Error('Insufficient authored choices: '+q.id);
  const choices=K.shuffled(values.slice(0,4).map((text,i)=>({id:'o'+i,text,correct:i===0})),r);
  return{...raw,answer:undefined,wrong:undefined,choices,steps:steps(raw.steps),kind:'exercise',family:entry.mechanism||q.id,origin:q.id,seed,role,signature:K.hash(raw.prompt+'|'+(raw.code||'')+'|'+answer)};
 }
 function enrich(course){
  for(const q of course.questions){const e=get(q);q.solution=steps(e.solution);q.steps=q.solution.map(s=>s.text);q.lessonVersion=VERSION;
   if(e.correction){q.sourceAnswer=q.answer;q.sourceNote=e.correction.note;q.text=e.correction.text;q.options=e.correction.options;q.answer=e.correction.answer;q.optionAdapted=true;}
  }
  if(entries.size!==course.questions.length)throw Error('Lesson count does not match course');
  return course;
 }
 function install(){
  const oldOriginal=K.original;
  K.evidence=(q,r)=>exercise(q,(Math.floor(r()*4294967295)||1),'method');
  K.original=(q,r)=>({...oldOriginal(q,r),prompt:q.sourceNote?q.text+'\n\nУчебная поправка: '+q.sourceNote:q.text,steps:steps(get(q).solution),proof:undefined});
  K.transfer=(q,course,seed,avoid='')=>{
   const method=K.evidence(q,K.rng(seed+37));
   let task=exercise(q,seed,'transfer');
   for(let i=1;(task.signature===avoid||task.signature===method.signature)&&i<128;i++)task=exercise(q,(seed+i*2654435761)>>>0||1,'transfer');
   let proof=exercise(q,(seed+104729)>>>0||1,'proof');
   for(let i=1;(proof.signature===task.signature||proof.signature===method.signature)&&i<128;i++)proof=exercise(q,(seed+104729+i*2654435761)>>>0||1,'proof');
   if(proof.signature===task.signature||proof.signature===method.signature||task.signature===method.signature)throw Error('Exercise has no independent variation: '+q.id);
   return{...task,proof};
  };
 }
 globalThis.QuestLessons={register,entries,fmt,steps,exercise,enrich,install,version:VERSION};
})();
