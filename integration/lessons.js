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
 function exercise(q,seed,role='transfer',format='exam'){
  const entry=get(q),r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1),int=(a,b)=>a+Math.floor(r()*(b-a+1)),pick=a=>a[int(0,a.length-1)];
  const practice=format==='practice',exam=q.world==='B'&&(practice||format==='exam')&&entry.examGenerate;
  if(practice&&typeof entry.practiceGenerate!=='function')throw Error('Missing independent practice: '+q.id);
  const raw=(practice?entry.practiceGenerate:exam||entry.generate)({r,int,pick,role,seed,q}),answer=String(raw.answer);
  if(!raw.title||!raw.prompt||!raw.steps?.length||!raw.wrong?.length||raw.answer==null||(typeof raw.answer==='number'&&!Number.isFinite(raw.answer)))throw Error('Incomplete exercise: '+q.id+' '+role);
  const values=[...new Set([answer,...raw.wrong.map(String)])];
  if(values.length<3)throw Error('Insufficient authored choices: '+q.id);
  if(exam&&(!raw.code&&!raw.prompt.includes('___')||raw.format!=='exam'||values.length<4))throw Error('Incomplete exam-style exercise: '+q.id);
  const choices=QuestChoiceOrder.shuffle(values.slice(0,exam?9:4).map((text,i)=>({id:'o'+i,text,correct:i===0})),seed,q.id,role);
  const ownSteps=exam?raw.steps.map(step=>step.table?{...step,table:{...step.table,rows:step.table.rows.map(row=>row.map(cell=>typeof cell==='boolean'?String(cell):cell))}}:step):raw.steps;
  // The original guide can prescribe the old answer (e.g. OR vs AND or ARP
  // broadcast vs unicast). A changed condition needs its own worked reasoning.
  const guide=raw.guide||(practice?null:entry.guide);
  return{...raw,answer:undefined,wrong:undefined,choices,guide,steps:teachingSteps(ownSteps,guide),kind:'exercise',family:entry.mechanism||q.id,origin:q.id,seed,role,signature:K.hash(raw.prompt+'|'+(raw.code||'')+'|'+answer)};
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
  K.evidence=(q,r,format='exam')=>{
   const seed=Math.floor(r()*4294967295)||1;
   return format==='practice'?independent(q,seed,'method',[],originalAnswer(q)):exercise(q,seed,'method',format);
  };
  K.original=(q,r)=>{
   const draw=r(),seed=Math.floor(draw*4294967296);
   let first=true;
   // Replay the seed draw so the legacy function consumes the same RNG stream.
   const task=oldOriginal(q,()=>{if(first){first=false;return draw}return r()});
   return{...task,choices:QuestChoiceOrder.shuffle(task.choices,seed,q.id,'original'),prompt:q.sourceNote?q.text+'\n\nУчебная поправка: '+q.sourceNote:q.text,guide:get(q).guide,steps:teachingSteps(get(q).solution,get(q).guide),proof:undefined};
  };
  K.transfer=(q,course,seed,avoid='',format='exam')=>{
   const method=K.evidence(q,K.rng(seed+37),format);
   if(format==='practice'){
    const task=independent(q,seed,'transfer',[method],originalAnswer(q),avoid);
    const proof=independent(q,(seed+104729)>>>0||1,'proof',[method,task],'',avoid);
    return {...task,proof};
   }
   let task=exercise(q,seed,'transfer',format);
   for(let i=1;(task.signature===avoid||task.signature===method.signature)&&i<128;i++)task=exercise(q,(seed+i*2654435761)>>>0||1,'transfer',format);
   let proof=exercise(q,(seed+104729)>>>0||1,'proof',format);
   for(let i=1;(proof.signature===task.signature||proof.signature===method.signature)&&i<128;i++)proof=exercise(q,(seed+104729+i*2654435761)>>>0||1,'proof',format);
   if(proof.signature===task.signature||proof.signature===method.signature||task.signature===method.signature)throw Error('Exercise has no independent variation: '+q.id);
   return{...task,proof};
  };
 }
 const answerKey=s=>String(s??'').normalize('NFKC').trim().replace(/[−–]/g,'-').replace(/\s+/g,' ').replace(/(\d),(?=\d)/g,'$1.');
 const correct=task=>answerKey(task.choices.find(c=>c.correct)?.text);
 function originalAnswer(q){
  const index=typeof q.answer==='number'?q.answer:String(q.answer).toLowerCase().charCodeAt(0)-97;
  return q.options?.[index]||'';
 }
 function independent(q,seed,role,exclude=[],preferAvoid='',signatureAvoid=''){
  const answers=new Set(exclude.map(correct)),signatures=new Set(exclude.map(t=>t.signature));if(signatureAvoid)signatures.add(signatureAvoid);
  let fallback=null;
  for(let i=0;i<256;i++){
   const candidate=exercise(q,(seed+Math.imul(i,2654435761))>>>0||1,role,'practice');
   if(answers.has(correct(candidate))||signatures.has(candidate.signature))continue;
   if(!fallback)fallback=candidate;
   if(correct(candidate)!==answerKey(preferAvoid))return candidate;
  }
  if(fallback)return fallback;
  throw Error('No different independent answer: '+q.id+' '+role);
 }
 globalThis.QuestLessons={register,entries,fmt,steps,teachingSteps,exercise,enrich,install,answerKey,correct,version:VERSION};
})();
