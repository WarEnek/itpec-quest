function routeStartButton(c,next){
 if(s.settings.studyMode==='free'&&!next&&!(s.active&&byId[s.active.qid]?.chapter===c.id))return `<button class="primary wide" data-action="island-list">Повторить вопрос этого модуля ${icon('arrow')}</button><button class="quiet book-link" data-nav="journal">К закреплению →</button>`;
 const active=s.active&&!s.active.review&&(s.records[s.active.qid]?.stage||0)===0&&byId[s.active.qid]?.chapter===c.id;
 const repeat=s.active&&(s.active.review||(s.records[s.active.qid]?.stage||0)>0)?`<button class="quiet book-link" data-start="${s.active.qid}">Продолжить повторение</button>`:'';
 const resume=active?s.active.qid:null;
 if(resume)return`<button class="primary wide" data-start="${resume}">Продолжить задачу ${icon('arrow')}</button>`;
 if(next)return`<button class="primary wide" data-start="${next.id}">${next.chapter===c.id?'Новый вопрос':'Следующая глава'} ${icon('arrow')}</button>${next.chapter!==c.id?`<p class="quest-next-label">${esc(byChapter[next.chapter].title)}</p>`:''}${repeat}`;
 if(s.settings.studyMode==='free')return `<button class="primary wide" data-action="island-list">Повторить вопрос этого модуля ${icon('arrow')}</button><button class="quiet book-link" data-nav="journal">К закреплению →</button>`;
 const done=R.progress(s,C.questions.filter(q=>q.world===s.world)).pending===0;
 return`<button class="primary wide" data-nav="${done?'trophy':'journal'}">${done?'К достижениям':'К закреплению'} ${icon('arrow')}</button><p class="quest-next-label">Новые вопросы Subject ${s.world} пройдены</p>${repeat}`;
}
function nextReviewQuestion(){return R.review(s,C.questions)||(s.settings.studyMode==='free'?null:R.review({...s,world:s.world==='A'?'B':'A'},C.questions))}
function nextByResult(){return lastResult?.routeReview?nextReviewQuestion():R.learn(s,C.questions,C.chapters)}
function routeResultActions(r,q){
 const st=R.progress(s,C.questions,q.chapter),next=nextByResult();
 const completed=st.passed===st.total;
 let action;
 if(next){
  const label=r.routeReview?(E.due(s,next.id)?'Следующее закрепление':'Повторить другую задачу'):(next.chapter===q.chapter?'Следующий вопрос':'Следующая глава');
  action=`<button class="primary" data-action="next">${label} ${icon('arrow')}</button>`;
 }else action=!r.routeReview&&s.settings.studyMode==='free'?'<button class="primary" data-nav="map">Модуль пройден · выбрать другой</button>':r.routeReview?`<button class="primary" data-nav="${R.progress(s,C.questions).pending?'map':'trophy'}">${R.progress(s,C.questions).pending?'Пройти новые вопросы':'К достижениям'}</button>`:'<button class="primary" data-nav="journal">К закреплению</button>';
 return`<div class="quest-result-progress"><b>${completed?'Глава пройдена':'Прогресс главы'} · ${st.passed}/${st.total}</b><span>Закреплено ${st.mastered}/${st.total}</span></div>${next&&next.chapter!==q.chapter?`<p class="quest-next-label">Далее: ${esc(byChapter[next.chapter].title)}</p>`:''}<div class="result-actions">${action}<button class="secondary" data-nav="${!next||r.routeReview?'map':'journal'}">${!next?'На карту':r.routeReview?'К новым вопросам':'К закреплению'}</button></div>`;
}
function routeReviewButton(){
 const next=nextReviewQuestion();
 return next?`<button class="primary" data-action="review-next">${E.due(s,next.id)?'Начать закрепление':'Повторить другую задачу'} ${icon('arrow')}</button>`:'<button class="primary" data-nav="map">К новым вопросам</button>';
}
