/* Curated, question-specific teaching. No chapter-level or masked-prose fallback. */
(()=>{
 'use strict';
 const entries=new Map(),K=globalThis.ChallengeKit,VERSION=2;
 const fmt=n=>Number.isInteger(n)?String(n):Number(n.toFixed(10)).toString().replace('.',',');
 const steps=list=>list.map((v,i)=>typeof v==='string'?{title:'Шаг '+(i+1),text:v}:v);
 function teachingSteps(list,guide){
  const own=steps(list);
  if(!guide)return own;
  return[{title:'Идея метода',text:guide.idea},...own,{title:'Как узнать похожую задачу',text:guide.pattern},{title:'Где легко ошибиться',text:guide.trap}];
 }
 function register(id,entry){
  if(entries.has(id))throw Error('Duplicate lesson: '+id);
  if(!Array.isArray(entry.solution)||entry.solution.length<5||typeof entry.generate!=='function')throw Error('Incomplete lesson: '+id);
  if(['idea','pattern','trap'].some(field=>typeof entry.guide?.[field]!=='string'||entry.guide[field].trim().length<35))throw Error('Incomplete teaching guide: '+id);
  entries.set(id,entry);
 }
 function get(q){const e=entries.get(q.id);if(!e)throw Error('Missing lesson: '+q.id);return e}
 function exercise(q,seed,role='transfer'){
  const entry=get(q),r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1)),pick=a=>a[int(0,a.length-1)];
  const raw=entry.generate({r,int,pick,role,seed,q}),answer=String(raw.answer);
  if(!raw.title||!raw.prompt||!raw.steps?.length||!raw.wrong?.length||raw.answer==null||(typeof raw.answer==='number'&&!Number.isFinite(raw.answer)))throw Error('Incomplete exercise: '+q.id+' '+role);
  const values=[...new Set([answer,...raw.wrong.map(String)])];
  if(values.length<3)throw Error('Insufficient authored choices: '+q.id);
  const choices=QuestChoiceOrder.shuffle(values.slice(0,4).map((text,i)=>({id:'o'+i,text,correct:i===0})),seed,q.id,role);
  return{...raw,answer:undefined,wrong:undefined,choices,guide:entry.guide,steps:teachingSteps(raw.steps,entry.guide),kind:'exercise',family:entry.mechanism||q.id,origin:q.id,seed,role,signature:K.hash(raw.prompt+'|'+(raw.code||'')+'|'+answer)};
 }
 function enrich(course){
  for(const q of course.questions){const e=get(q);q.guide=e.guide;q.solution=teachingSteps(e.solution,e.guide);q.steps=q.solution.map(s=>s.text);q.lessonVersion=VERSION;
   if(e.correction){q.sourceAnswer=q.answer;q.sourceNote=e.correction.note;q.text=e.correction.text;q.options=e.correction.options;q.answer=e.correction.answer;q.optionAdapted=true;}
  }
  if(entries.size!==course.questions.length)throw Error('Lesson count does not match course');
  return course;
 }
 function install(){
  const oldOriginal=K.original;
  K.evidence=(q,r)=>exercise(q,(Math.floor(r()*4294967295)||1),'method');
  K.original=(q,r)=>{
   const draw=r(),seed=Math.floor(draw*4294967296);
   let first=true;
   // Replay the seed draw so the legacy function consumes the same RNG stream.
   const task=oldOriginal(q,()=>{if(first){first=false;return draw}return r()});
   return{...task,choices:QuestChoiceOrder.shuffle(task.choices,seed,q.id,'original'),prompt:q.sourceNote?q.text+'\n\nУчебная поправка: '+q.sourceNote:q.text,guide:get(q).guide,steps:teachingSteps(get(q).solution,get(q).guide),proof:undefined};
  };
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
 globalThis.QuestLessons={register,entries,fmt,steps,teachingSteps,exercise,enrich,install,version:VERSION};
})();
