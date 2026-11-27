// A separate deterministic stream: generating a problem cannot bias its answers.
(()=>{
 'use strict';
 function shuffle(choices,seed,...context){
  let state=2166136261;
  const key=JSON.stringify(['answer-order-v1',Number(seed)>>>0,...context]);
  for(let i=0;i<key.length;i++)state=Math.imul(state^key.charCodeAt(i),16777619);
  function random(){
   state=(state+0x6d2b79f5)|0;
   let t=Math.imul(state^(state>>>15),1|state);
   t^=t+Math.imul(t^(t>>>7),61|t);
   return((t^(t>>>14))>>>0)/4294967296;
  }
  // Canonical IDs, not current position or correctness, identify each answer.
  const out=[...choices].sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0);
  for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out;
 }
 function book(q,chapter,index,seed){
  return shuffle(q.options.map((text,i)=>({id:String(i),text,correct:i===q.answer})),seed,'book',chapter,index);
 }
 globalThis.QuestChoiceOrder={shuffle,book};
})();
