/* Learning progression is independent of presentation. Saved attempts never earn credit twice. */
(()=>{
const VERSION=1;
function fresh(){return{version:VERSION,world:'A',chapter:'A-basis',records:{},history:[],bosses:{A:false,B:false},xp:0,settings:{sound:false,motion:true},active:null,started:Date.now()}}
function record(s,id){return s.records[id]||(s.records[id]={stage:0,errors:0,attempts:0,lastSignature:'',after:[],reviewErrors:0})}
function due(s,id){const r=record(s,id);return r.stage===1&&r.after.length>=3}
function mastered(s,world){return Object.entries(s.records).filter(([id,r])=>r.stage===2&&(!world||id.startsWith(world+'-'))).length}
function eligible(s,id){const r=record(s,id);return r.stage===0||due(s,id)||r.stage===2}
function credit(s,id,signature,review=false){
 const r=record(s,id),old=r.stage;
 if(review&&!due(s,id))return false;
 if(review){r.stage=2;s.xp+=120;r.reviewed=Date.now()}
 else if(old===0){r.stage=1;r.after=[];s.xp+=40}
 r.lastSignature=signature;r.attempts++;r.solved=Date.now();
 for(const [other,r2] of Object.entries(s.records))if(other!==id&&r2.stage===1&&!r2.after.includes(id))r2.after.push(id);
 s.history=[{id,at:Date.now(),review,first:old===0},...s.history].slice(0,120);
 s.active=null;
 return true;
}
function error(s,id,review=false){const r=record(s,id);r.errors++;if(review){r.reviewErrors++;r.after=[]}return r}
function clean(input,questions){
 if(!input||input.version!==VERSION||typeof input.records!=='object'||Array.isArray(input.records))throw Error('Это не сохранение «Архипелага» версии 1.');
 const s=fresh(),ids=new Set(questions.map(q=>q.id));
 s.world=['A','B'].includes(input.world)?input.world:'A';
 s.chapter=questions.some(q=>q.chapter===input.chapter)?input.chapter:'A-basis';
 s.settings={sound:!!input.settings?.sound,motion:input.settings?.motion!==false};
 for(const [id,r]of Object.entries(input.records))if(ids.has(id)&&r&&[0,1,2].includes(r.stage)){
  s.records[id]={stage:r.stage,errors:Math.max(0,Math.min(99999,Number(r.errors)||0)),attempts:Math.max(0,Math.min(99999,Number(r.attempts)||0)),lastSignature:String(r.lastSignature||'').slice(0,300),after:[...new Set((Array.isArray(r.after)?r.after:[]).filter(x=>ids.has(x)&&x!==id))].slice(0,400),reviewErrors:Math.max(0,Number(r.reviewErrors)||0)};
 }
 s.xp=Object.values(s.records).reduce((n,r)=>n+(r.stage===2?160:r.stage===1?40:0),0);
 for(const w of ['A','B'])s.bosses[w]=!!input.bosses?.[w]&&mastered(s,w)===questions.filter(q=>q.world===w).length;
 s.history=(Array.isArray(input.history)?input.history:[]).filter(x=>x&&ids.has(x.id)).slice(0,120).map(x=>({id:x.id,review:!!x.review,at:Number(x.at)||0}));
 return s;
}
function next(s,questions,chapter){
 const available=questions.filter(q=>q.world===s.world);
 const waiting=available.filter(q=>record(s,q.id).stage===1);
 const usefulPractice=available.find(q=>record(s,q.id).stage===2&&waiting.some(w=>w.id!==q.id&&!record(s,w.id).after.includes(q.id)));
 return available.find(q=>due(s,q.id))||available.find(q=>q.chapter===chapter&&record(s,q.id).stage===0)||available.find(q=>record(s,q.id).stage===0)||usefulPractice||available.find(q=>record(s,q.id).stage===2)||available[0];
}
globalThis.GameEngine={fresh,record,due,mastered,eligible,credit,error,clean,next};
})();
