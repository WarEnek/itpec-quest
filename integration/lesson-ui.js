// Runs inside the game closure. A worked example is followed by fresh inputs.
function retryLesson(){
 const a=s.active,q=byId[a.qid],worked=teachingTask(),previous=worked.signature,answer=worked.choices?.find(c=>c.correct)?.text;
 if(a.teachFrom==='original'){a.phase='original';return}
 // A worked method example is supervised learning. Follow it with two fresh
 // independent tasks, without asking the learner to repeat that worked case.
 const phase='transfer',old=a.seed;
 for(let i=1;i<=128;i++){
  const seed=(old+i*2654435761)>>>0||1;
  const format=typeof exerciseFormat==='function'?exerciseFormat():'exam';
  // Validate the ordinary persisted route, not a temporary avoidance override:
  // activeTask() and a second device must reconstruct exactly these tasks.
  const route=K.transfer(q,C,seed,'',format),key=text=>QuestLessons.answerKey(text);
  const freshAnswers=format!=='practice'||[route,route.proof].every(t=>key(t.choices.find(c=>c.correct)?.text)!==key(answer));
  if(freshAnswers&&route.signature!==previous&&route.proof.signature!==previous){a.seed=seed;a.phase=phase;taskCache=null;return}
 }
 throw Error('No fresh exercise for '+q.id);
}
