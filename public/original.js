/* Read-only question photographs. No account, game, storage or progress writes. */
(()=>{
 'use strict';
 const standalone=document.body.hasAttribute('data-original-window');
 const root=document.createElement(standalone?'section':'dialog');
 root.className='original-viewer';
 root.setAttribute('aria-labelledby','original-title');
 root.innerHTML=`<header class="original-head">
  <h2 id="original-title" tabindex="-1">Оригинал</h2>
  <button type="button" data-original-action="move" aria-label="Переместить окно" title="Перетащить или переместить стрелками" hidden><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><circle cx="6" cy="4" r="1.5"/><circle cx="12" cy="4" r="1.5"/><circle cx="6" cy="9" r="1.5"/><circle cx="12" cy="9" r="1.5"/><circle cx="6" cy="14" r="1.5"/><circle cx="12" cy="14" r="1.5"/></svg></button>
  <button type="button" data-original-action="close" aria-label="Закрыть оригинал">×</button>
 </header>
 <div class="original-tools" role="toolbar" aria-label="Просмотр оригинала">
  <button type="button" data-original-action="out" aria-label="Уменьшить">−</button>
  <output class="original-scale" aria-live="polite">100%</output>
  <button type="button" data-original-action="in" aria-label="Увеличить">+</button>
  <button type="button" data-original-action="fit">По ширине</button>
  <button type="button" data-original-action="actual">100%</button>
  <button type="button" data-original-action="pin">Поверх игры</button>
  <button type="button" data-original-action="detach">В отдельное окно ↗</button>
  <button type="button" class="theme-toggle" data-theme-toggle aria-label="Включить тёмную тему" aria-pressed="false"></button>
 </div>
 <p class="original-status" role="status" hidden></p>
 <div class="original-scroll" tabindex="0" role="region" aria-label="Страницы оригинала">
  <div class="original-sheets"></div>
 </div>`;
 document.body.append(root);
 document.dispatchEvent(new Event('quest-theme-controls'));
 const $=s=>root.querySelector(s),button=a=>$(`[data-original-action="${a}"]`);
 const viewport=$('.original-scroll'),sheets=$('.original-sheets'),status=$('.original-status');
 let question=null,mode=standalone?'window':'closed',scale=null,baseWidth=1000,renderWidth=0,trigger=null,generation=0;
 let floatingRect=null,drag=null;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const finite=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
 const anchor=()=>({x:viewport.scrollLeft/(renderWidth||1),y:viewport.scrollTop/(renderWidth||1)});
 function message(text){status.textContent=text;status.hidden=!text;}
 function layout(position=anchor()){
  if(mode==='closed')return;
  renderWidth=scale===null?Math.min(baseWidth,Math.max(100,viewport.clientWidth-32)):baseWidth*scale;
  sheets.style.width=renderWidth+'px';
  $('.original-scale').textContent=Math.round(renderWidth/baseWidth*100)+'%';
  button('fit').setAttribute('aria-pressed',String(scale===null));
  button('actual').setAttribute('aria-pressed',String(scale===1));
  button('out').disabled=renderWidth/baseWidth<=.25;
  button('in').disabled=renderWidth/baseWidth>=4;
  viewport.scrollLeft=position.x*renderWidth;
  viewport.scrollTop=position.y*renderWidth;
 }
 function place(rect){
  const w=clamp(rect.width,Math.min(300,innerWidth-16),innerWidth-16);
  const h=clamp(rect.height,Math.min(230,innerHeight-16),innerHeight-16);
  const x=clamp(rect.left,8,innerWidth-w-8),y=clamp(rect.top,8,innerHeight-h-8);
  Object.assign(root.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
 }
 function rememberRect(){if(mode==='floating')floatingRect=root.getBoundingClientRect().toJSON();}
 function gameFocus(){
  const target=trigger?.isConnected?trigger:document.querySelector('#main');
  target?.focus({preventScroll:true});
 }
 function switchMode(next){
  const position=anchor();rememberRect();
  if(!standalone&&root.open)root.close();
  mode=next;root.dataset.mode=mode;root.removeAttribute('style');
  button('move').hidden=mode!=='floating';
  button('pin').textContent=mode==='floating'?'Развернуть':'Поверх игры';
  root.setAttribute('aria-modal',String(mode==='modal'));
  if(mode==='floating'){
   const width=Math.min(580,innerWidth-16),height=Math.min(620,innerHeight*(innerWidth<600?.44:.72));
   const rect=floatingRect||{left:innerWidth-width-16,top:innerHeight-height-16,width,height};
   place(innerWidth<600?{...rect,height:Math.min(rect.height,innerHeight*.5)}:rect);
   root.show();gameFocus();
  }else if(mode==='modal')root.showModal();
  layout(position);
 }
 function close(){
  if(standalone){window.close();message('Оригинал можно закрыть вместе с этой вкладкой.');return;}
  rememberRect();root.close();mode='closed';gameFocus();
 }
 async function load(q,{zoom=null,x=0,y=0,page=0}={}){
  const ticket=++generation;question=q;scale=zoom;
  root.dataset.question=q.id;
  const title=`Оригинал · ${q.world} · ${q.season} Q${q.number}`;
  $('#original-title').textContent=title;
  if(standalone)document.title=title+' · ITPEC';
  message('');sheets.replaceChildren();renderWidth=0;
  const photos=q.images.map((src,i)=>{
   const figure=document.createElement('figure'),img=document.createElement('img');
   img.alt=`ITPEC ${q.world} ${q.season}, вопрос ${q.number}, страница ${i+1}`;
   img.draggable=false;img.src=src;figure.append(img);
   if(q.images.length>1){const caption=document.createElement('figcaption');caption.textContent=`${i+1} / ${q.images.length}`;figure.append(caption)}
   sheets.append(figure);return img;
  });
  layout({x:0,y:0});
  const results=await Promise.all(photos.map(img=>img.decode().then(()=>true,()=>false)));
  if(ticket!==generation)return;
  baseWidth=Math.max(1,...photos.map(img=>img.naturalWidth));
  if(results.some(ok=>!ok))message('Не удалось загрузить фото. Открой оригинал ещё раз.');
  layout({x,y});
  if(page>0&&photos[page])viewport.scrollTop=photos[page].parentElement.offsetTop-sheets.offsetTop;
 }
 function open(q,options={}){
  trigger=document.activeElement;message('');
  if(question?.id===q.id){
   if(mode==='closed')switchMode('modal');
   if(Number.isInteger(options.page)){const figure=sheets.children[options.page];if(figure)viewport.scrollTop=figure.offsetTop-sheets.offsetTop;}
   return;
  }
  if(mode==='closed')switchMode('modal');
  load(q,options);
 }
 function detach(){
  const p=anchor(),url=new URL('/original',location.origin);
  url.search=new URLSearchParams({q:question.id,zoom:scale===null?'fit':String(scale),x:String(p.x),y:String(p.y)});
  // Open directly in the click handler so browsers can recognize the gesture.
  // The same-origin viewer never loads the game or account synchronizer.
  let popup=null;
  try{popup=window.open(url.href,'_blank','popup,width=760,height=900');}catch{}
  if(popup){try{popup.opener=null;}catch{}close();}
  else{switchMode('floating');message('Браузер заблокировал новое окно. Оригинал открыт поверх игры.');}
 }
 root.addEventListener('click',event=>{
  const action=event.target.closest('[data-original-action]')?.dataset.originalAction;
  if(!action)return;
  if(action==='close')close();
  if(action==='pin')switchMode(mode==='floating'?'modal':'floating');
  if(action==='detach'&&question)detach();
  if(['in','out','fit','actual'].includes(action)){
   const p=anchor();scale=action==='fit'?null:action==='actual'?1:clamp((renderWidth/baseWidth)*(action==='in'?1.25:.8),.25,4);layout(p);
  }
 });
 if(!standalone){
  root.addEventListener('cancel',event=>{event.preventDefault();close()});
  root.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
  });
 }
 const header=$('.original-head');
 header.addEventListener('pointerdown',event=>{
  if(mode!=='floating'||event.button!==0||event.target.closest('button:not([data-original-action="move"])'))return;
  event.preventDefault();const rect=root.getBoundingClientRect();
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,rect};header.setPointerCapture(event.pointerId);
 });
 header.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  place({width:drag.rect.width,height:drag.rect.height,left:drag.rect.left+event.clientX-drag.x,top:drag.rect.top+event.clientY-drag.y});
 });
 header.addEventListener('lostpointercapture',()=>{drag=null;rememberRect()});
 button('move').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
  event.preventDefault();const rect=root.getBoundingClientRect(),step=event.shiftKey?40:10;
  place({width:rect.width,height:rect.height,left:rect.left+({ArrowLeft:-step,ArrowRight:step}[event.key]||0),top:rect.top+({ArrowUp:-step,ArrowDown:step}[event.key]||0)});rememberRect();
 });
 new ResizeObserver(()=>layout()).observe(viewport);
 window.addEventListener('resize',()=>{if(mode==='floating'){place(root.getBoundingClientRect());rememberRect()}layout()});
 if(standalone){
  root.dataset.mode='window';
  for(const action of ['pin','detach','move'])button(action).hidden=true;
  const params=new URLSearchParams(location.search),id=params.get('q');
  message('Загружаем оригинал…');
  fetch('/api/original?q='+encodeURIComponent(id||'')).catch(()=>QuestOffline.original(id)).then(async response=>{
   if(!('ok'in response))return response;
   if(!response.ok)throw Error(response.status===401?'Войди в игру и открой оригинал снова.':'Оригинал не найден.');
   return response.json();
  }).then(q=>load(q,{zoom:params.get('zoom')==='fit'||!params.has('zoom')?null:clamp(finite(params.get('zoom'),1),.25,4),x:clamp(finite(params.get('x')),0,100),y:clamp(finite(params.get('y')),0,100)})).catch(error=>message(error.message||'Не удалось загрузить оригинал.'));
 }else window.QuestOriginal={open,isModal:()=>mode==='modal'};
})();
