/* Presentation only. GSAP is local, pinned, and optional; game logic never awaits motion. */
(()=>{
 'use strict';
 const G=window.gsap,$=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
 let ctx=null,entryCtx=null,last=null,state=null,particles=[];
 const enabled=()=>!!G&&!reduced.matches&&state?.settings?.motion!==false&&!document.hidden;
 function flags(){document.documentElement.dataset.questMotion=enabled()?'on':'off';}
 function clearParticles(){particles.forEach(p=>{G?.killTweensOf(p);p.remove()});particles=[];}
 function beforeRender(){window.QuestBits?.beforeRender();ctx?.revert();ctx=null;clearParticles();}
 function animate(fn){if(!enabled())return;if(ctx)ctx.add(fn);else if(entryCtx)entryCtx.add(fn);}
 const text=(selector,value,root=document)=>{const node=$(selector,root);if(node)node.textContent=value;};
 const remove=(selector,root=document)=>all(selector,root).forEach(n=>n.remove());

 function simplify(s){
  const root=$('#app');if(!root)return;
  remove('.breadcrumb,.level-pill,.kbd-tip',root);
  text('.wordmark','ITPEC / '+({map:'Карта',mission:'Практика',result:'Результат',journal:'Повторение',library:'Учебники',island:'Задания',trophy:'Достижения',bossResult:'Финал'}[s.view]||'Карта'),root);
  if(s.view==='map'){
   text('.map-heading h1','Твой архипелаг',root);
   text('.map-heading .overline','SUBJECT '+s.world,root);
   remove('.map-heading .subtitle,.mission-card .description,.mission-meta,.route-section .section-head small',root);
   text('.map-caption>span','',root);text('[data-action="how"]','Правила игры ↗',root);
   const mascot=$('.mentor-card .tanuki',root),card=$('.mission-card',root);
   if(mascot&&card){const badge=document.createElement('div');badge.className='quest-mascot';badge.setAttribute('aria-hidden','true');badge.append(mascot);card.prepend(badge)}
   remove('.mentor-card',root);
   const eyebrow=$('.mission-card .eyebrow',root);if(eyebrow&&!$('.module-controls',root))for(const n of eyebrow.childNodes)if(n.nodeType===3)n.textContent='ГЛАВА';
   if(!$('.module-controls',root))text('[data-action="island-list"]','Выбрать вопрос ↗',root);
   const strip=$('.principle-strip',root);if(strip){strip.className='quest-overview';strip.innerHTML=`<div><b>${s.mastered+s.pending}</b><span>из 400 пройдено</span></div><div><b>${s.mastered}</b><span>закреплено</span></div><button class="quiet" data-nav="journal">К закреплению${s.pending?' · '+s.pending:''} ↗</button>`;}
   remove('.bottom-note>span',root);
   if(!$('.module-controls',root))text('.route-section .section-head h3','Все главы',root);
   const boat=$('.boat',root);if(boat){const sail=document.createElementNS('http://www.w3.org/2000/svg','g');sail.classList.add('quest-boat-sail');while(boat.firstChild)sail.append(boat.firstChild);boat.append(sail)}
  }
  if(s.view==='mission'){
   remove('.companion p,.aside-log',root);
   const companion=$('.companion',root);if(companion){const caption=document.createElement('span');caption.className='quest-stage-caption';caption.textContent=s.active?.review?'Без подсказок':s.active?.phase==='teach'?'Разбор':'Шаг '+(({original:1,method:2,transfer:3,proof:4})[s.active?.phase]||1)+' / 4';companion.append(caption)}
   const notice=$('.notice',root);if(notice)notice.textContent=s.active?.review?'После разбора понадобится новый самостоятельный повтор.':s.active?.mistake?'Разберём ошибку.':'Разбор по шагам.';
   const stepTitle=$('.lab-frame h3',root);if(stepTitle&&/^Шаг\s+\d+$/.test(stepTitle.textContent))stepTitle.remove();
  }
  if(s.view==='result')text('.result>p:not(.overline)',s.result?.review?'Знание закреплено.':s.result?.retry?'Пройденное сохранено. Для закрепления нужен самостоятельный повтор.':s.result?.practice?'Тренировка завершена. Повторный зачёт не начисляется.':'Вопрос пройден. Закрепление — отдельно, после трёх других задач.',root);
  if(['island','library','journal'].includes(s.view))remove('.journal-header>p:not(.overline)',root);
  if(s.view==='library')text('.journal-header h1','Учебники A + B',root);
  if(s.view==='journal')text('.journal-header h1','Повторение',root);
  const xp=$('.top-status>span:first-child',root);if(xp){for(const n of [...xp.childNodes])if(n.nodeType===3&&n.textContent.trim()){const span=document.createElement('span');span.className='quest-xp';span.textContent=s.xp.toLocaleString('ru');n.replaceWith(span)}}
 }
 function render(s){
  state=s;flags();simplify(s);window.QuestFocus?.render(s);window.QuestBits?.render(s);
  const prior=last;last={xp:s.xp,phase:s.active?.phase,pick:s.active?.pick,qid:s.active?.qid};
  if(!enabled())return;
  ctx=G.context(()=>{
   // Reading surfaces stay fully visible on navigation, answer submission,
   // laboratory steps and remote sync. Only direct feedback is animated.
   if(s.active?.pick&&(s.active.pick!==prior?.pick||s.active.qid!==prior?.qid)){
    const pick=$('.choice.selected .key');if(pick)G.fromTo(pick,{scale:.72},{scale:1,duration:.28,ease:'back.out(2.4)',clearProps:'transform'});
    const submit=$('[data-action="submit"]');if(submit)G.fromTo(submit,{scale:.975},{scale:1,duration:.25,ease:'power2.out',clearProps:'transform'});
   }
   if(prior&&s.xp>prior.xp){const n=$('.quest-xp'),count={value:prior.xp};G.to(count,{value:s.xp,duration:.65,ease:'power2.out',onUpdate:()=>{if(n)n.textContent=Math.round(count.value).toLocaleString('ru')}})}
  },$('#app'));
 }
 function dialog(){/* Open reading and account dialogs without hiding their contents. */}
 function celebrate(){
  if(!enabled())return;clearParticles();const reward=$('.reward,.result h1');if(!reward)return;
  const box=reward.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
  if(window.QuestBits)window.QuestBits.celebrate();
  else for(let i=0;i<16;i++){const spark=document.createElement('i'),angle=Math.PI*2*i/16,distance=35+Math.random()*55;spark.className='quest-spark';spark.setAttribute('aria-hidden','true');spark.style.left=cx+'px';spark.style.top=cy+'px';document.body.append(spark);particles.push(spark);G.fromTo(spark,{x:0,y:0,scale:.3,opacity:1},{x:Math.cos(angle)*distance,y:Math.sin(angle)*distance-18,scale:0,rotation:i*32,opacity:0,duration:.65+Math.random()*.25,ease:'power2.out',onComplete:()=>spark.remove()});}
  animate(()=>G.fromTo(reward,{scale:.9},{scale:1,duration:.55,ease:'back.out(2)',clearProps:'transform'}));
 }
 function message(t){return /^(Ответ принят\.|Верно\. Проверим перенос|Ответ верный\. Осталось|Теперь самостоятельная задача\.|Вернись к условию и примени)/.test(t)?'':t;}
 const hoverTarget=e=>e.target instanceof Element?e.target.closest('.map-node,button:not(:disabled),a.quest-primary'):null;
 function hover(e,inside){if(!fine.matches||!enabled())return;const target=hoverTarget(e);if(!target||target.contains(e.relatedTarget))return;const island=target.matches('.map-node'),node=island?$('.island-body',target):target;animate(()=>G.to(node,{y:inside?(island?-7:target.matches('.choice')?0:-2):0,scale:inside&&island?1.025:1,duration:inside?.24:.32,ease:inside?'power2.out':'back.out(1.5)',overwrite:'auto',...(inside?{}:{clearProps:'transform'})}));}
 document.addEventListener('pointerover',e=>hover(e,true));document.addEventListener('pointerout',e=>hover(e,false));
 document.addEventListener('pointerdown',e=>{if(!enabled())return;const target=hoverTarget(e);if(!target||target.matches('.map-node'))return;animate(()=>G.to(target,{scale:.97,y:0,duration:.09,overwrite:'auto'}));});
 for(const event of ['pointerup','pointercancel'])document.addEventListener(event,()=>{if(!enabled())return;animate(()=>{all('button,a.quest-primary').filter(n=>G.isTweening(n)||n.style.transform).forEach(n=>G.to(n,{scale:1,y:0,duration:.25,ease:'back.out(1.5)',overwrite:'auto',clearProps:'transform'}))});});
 function stop(){window.QuestBits?.stop();ctx?.revert();entryCtx?.revert();ctx=entryCtx=null;clearParticles();flags();}
 reduced.addEventListener('change',()=>{stop();if(state)last=null;window.QuestBits?.refresh();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{flags();window.QuestBits?.refresh()}});
 window.QuestMotion={beforeRender,render,dialog,celebrate,message,version:'1.3.0',enabled};
 flags();
 if($('.entry-page')){
  remove('.entry-caption,.entry-footnote,#auth-forms>.quest-eyebrow,.entry-footer');
  text('.entry-story>.quest-eyebrow','ITPEC · SUBJECT A + B');text('.entry-lead','400 вопросов. Разборы. Прогресс на любом устройстве.');
  text('#auth-forms>.privacy-note','Без email и подтверждений.');
  if(G)entryCtx=G.context(()=>{},document.body);
  const title=$('#form-title');if(title)new MutationObserver(()=>{const hint=$('#form-hint');if(hint)hint.textContent=$('#recovery-field')?.hidden===false?'Резервный код и новый пароль.':$('#register-tab').classList.contains('active')?'Логин: от 3 символов. Пароль: от 8.':'Продолжи с сохранённого места.';}).observe(title,{childList:true});
  text('#form-hint','Продолжи с сохранённого места.');
 }
})();
