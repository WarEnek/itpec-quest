// Recommendation order only. Credit, spacing and mastery rules remain in GameEngine.
(()=>{
 const stage=(s,q)=>s.records[q.id]?.stage||0;
 function progress(s,questions,chapter){
  const qs=chapter?questions.filter(q=>q.chapter===chapter):questions;
  return{total:qs.length,passed:qs.filter(q=>stage(s,q)>0).length,mastered:qs.filter(q=>stage(s,q)===2).length,pending:qs.filter(q=>stage(s,q)===1).length};
 }
 function learn(s,questions,chapters,chapter=s.chapter){
  if(s.settings?.studyMode==='free')return questions.find(q=>q.world===s.world&&q.chapter===chapter&&stage(s,q)===0)||null;
  const route=chapters.filter(c=>c.world===s.world&&questions.some(q=>q.chapter===c.id));
  const at=Math.max(0,route.findIndex(c=>c.id===chapter));
  for(const c of [...route.slice(at),...route.slice(0,at)]){
   const q=questions.find(q=>q.chapter===c.id&&stage(s,q)===0);if(q)return q;
  }
  return null;
 }
 function status(s,questions,chapter){
  const st=progress(s,questions,chapter),state=st.total&&st.mastered===st.total?'mastered':st.total&&st.passed===st.total?'passed':st.passed?'started':'new';
  return{...st,state,label:({mastered:'Закреплён',passed:'Пройден',started:'В процессе',new:'Не начат'})[state],remaining:st.total-st.passed};
 }
 function review(s,questions,chapter=s.chapter){
  const qs=questions.filter(q=>q.world===s.world&&(s.settings?.studyMode!=='free'||q.chapter===chapter)),waiting=qs.filter(q=>stage(s,q)===1);
  const due=q=>stage(s,q)===1&&s.records[q.id].after.length>=3;
  return qs.find(q=>q.chapter===chapter&&due(q))||qs.find(due)||qs.find(q=>stage(s,q)===2&&waiting.some(w=>!s.records[w.id].after.includes(q.id)))||null;
 }
 globalThis.QuestRoute={learn,review,progress,status};
})();
