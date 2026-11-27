/* Reading order only. Keep the same answer, keyboard and account handlers. */
(()=>{
 'use strict';
 const bar=document.querySelector('.account-bar');
 const compactKey='itpec-quest-sidebar-compact-v1';let compact=false;
 try{compact=localStorage.getItem(compactKey)==='1'}catch{}
 let sidebar,navSlot,statusSlot,triggerFocus,gesture,collapse;
 const small=bar?matchMedia('(max-width: 720px), (max-width: 960px) and (max-height: 500px)'):null;
 function archiveText(text,q){
  // Remove an archive's duplicated choices only when every printed value is
  // exactly reproduced by its real answer buttons. B answer tables stay intact.
  const normalize=v=>String(v).trim();
  const labels=[...text.matchAll(/\b([a-i])\)[ \t]*/gi)];
  if(q?.world==='A'&&q.options?.length&&labels.length===q.options.length&&labels.every((m,i)=>{
   const value=text.slice(m.index+m[0].length,labels[i+1]?.index??text.length).replace(/\n\s*-\s*\d+\s*-\s*$/,'');
   return m[1].toLowerCase()===q.letters[i]&&normalize(value)===normalize(q.options[i]);
  }))text=text.slice(0,labels[0].index).trimEnd();
  return text.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g,'\n\n');
 }
 function blocks(text,q){
  const parts=archiveText(String(text).replace(/\r\n?/g,'\n'),q).split(/\n[ \t]*\n+/);
  // A printed page number is metadata, not part of a formula or answer table.
  const page=parts.at(-1)?.match(/^\s*(?:-\s*)?(\d+)(?:\s*-)?\s*$/);
  if(page&&q?.pages?.includes(Number(page[1])))parts.pop();
  const result=[];
  for(const part of parts){
   if(!part.trim())continue;
   // Some PDF fractions are three aligned rows (numerators, labels, denominators).
   // Omit them only after reconstructing every exact value printed on the buttons.
   const rows=part.split('\n').filter(line=>line.trim());
   if(q?.world==='A'&&q.options?.length&&rows.length===3&&/^\s*\d+(?:[ \t]+\d+)*\s*$/.test(rows[0])&&/^\s*\d+(?:[ \t]+\d+)*\s*$/.test(rows[2])){
    const tops=rows[0].trim().split(/\s+/),bottoms=rows[2].trim().split(/\s+/),labels=[...rows[1].matchAll(/([a-i])\)/gi)];
    if(!rows[1].replace(/[a-i]\)/gi,'').trim()&&tops.length===q.options.length&&bottoms.length===tops.length&&labels.length===tops.length&&labels.every((label,i)=>label[1].toLowerCase()===q.letters[i]&&`${tops[i]}/${bottoms[i]}`===q.options[i].trim()))continue;
   }
   // Preserve column spacing, fractions, expressions and pseudocode verbatim.
   const structured=part.split('\n').some(line=>/\S[ \t]{3,}\S/.test(line.trimStart().replace(/^(?:Q\d+\.|\([ivx]+\))[ \t]+/i,''))||/^\s*(?:○|[a-i]\)[ \t]+\S|(?:if|elseif|while|for)\s*\(|(?:else|endif|endwhile|endfor)\s*$|return\s+\S|(?:integer|character|real|boolean)(?:\[\])?:)/i.test(line)||line.includes('←'));
   if(structured){result.push({kind:'pre',text:part});continue}
   const paragraphs=[];let lines=[];
   const flush=()=>{if(lines.length){paragraphs.push(lines.join(' '));lines=[]}};
   for(const line of part.split('\n')){
    if(/^\s*(?:[-•]\s|\([ivx]+\)\s|\d+[.)]\s|\[[^\]]+\]\s*$)/i.test(line))flush();
    // Quoted values retain significant spaces; prose loses PDF margin spaces.
    lines.push(line.trim().replace(/("[^"]*"|“[^”]*”|‘[^’]*’)|[ \t]+/g,(all,quoted)=>quoted||' '));
   }
   flush();for(const p of paragraphs)result.push({kind:'prose',text:p});
  }
  return result;
 }
 function prompt(text,q){return blocks(text,q).map(p=>p.text).join('\n\n')}
 function reading(node,q){
  const wrap=document.createElement('div');wrap.className=node.className;
  for(const block of blocks(node.textContent,q)){
   const el=document.createElement(block.kind==='pre'?'pre':'p');el.className=block.kind==='pre'?'focus-structured':'focus-prose';el.textContent=block.text;wrap.append(el);
  }
  node.replaceWith(wrap);
 }
 function isOpen(){return sidebar?.dataset.open==='true'}
 function compactView(){
  document.body.classList.toggle('sidebar-compact',compact);
  if(collapse){const label=compact?'Развернуть сайдбар':'Свернуть сайдбар';collapse.title=label;collapse.setAttribute('aria-label',label);collapse.setAttribute('aria-expanded',String(!compact))}
 }
 function setOpen(open,restore=true){
  if(!sidebar)return;
  open=!!open&&small.matches;sidebar.dataset.open=String(open);
  sidebar.inert=small.matches&&!open;sidebar.setAttribute('aria-hidden',String(sidebar.inert));
  document.body.classList.toggle('sidebar-open',open);
  document.querySelector('#app').inert=open;
  document.querySelectorAll('.sidebar-trigger').forEach(b=>b.setAttribute('aria-expanded',String(open)));
  if(open){triggerFocus=document.querySelector('.sidebar-trigger');sidebar.querySelector('.sidebar-close').focus({preventScroll:true})}
  else if(restore&&small.matches){(triggerFocus?.isConnected?triggerFocus:document.querySelector('.sidebar-trigger'))?.focus({preventScroll:true})}
 }
 function setupSidebar(){
  if(!bar)return;
  document.body.classList.add('quest-sidebar-layout');
  sidebar=document.createElement('aside');sidebar.id='quest-sidebar';sidebar.setAttribute('aria-label','Меню ITPEC Quest');
  const head=document.createElement('div');head.className='sidebar-brand';
  const brand=bar.querySelector('.quest-brand');brand.title='ITPEC Quest';brand.setAttribute('aria-label','ITPEC Quest');const logo=document.createElement('img');logo.src='/favicon.svg';logo.alt='';logo.width=28;logo.height=28;brand.prepend(logo);head.append(brand);
  const close=document.createElement('button');close.type='button';close.className='sidebar-close';close.setAttribute('aria-label','Закрыть меню');close.textContent='×';head.append(close);
  collapse=document.createElement('button');collapse.type='button';collapse.className='sidebar-collapse';collapse.setAttribute('aria-controls','quest-sidebar');collapse.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 4v16M17 7l-5 5 5 5"/></svg>';head.append(collapse);
  collapse.onclick=()=>{compact=!compact;try{localStorage.setItem(compactKey,compact?'1':'0')}catch{}compactView()};compactView();
  statusSlot=document.createElement('div');statusSlot.className='sidebar-status';
  navSlot=document.createElement('div');navSlot.className='sidebar-navigation';
  sidebar.append(head,statusSlot,navSlot,bar);document.body.prepend(sidebar);
  const skip=document.querySelector('.skip');if(skip)sidebar.before(skip);
  // These buttons' text is refreshed by account/offline code. CSS icons survive
  // those updates; accessible labels and hover hints follow the current text.
  const hints=()=>{
   const account=document.querySelector('#account-button'),offline=document.querySelector('#offline-button'),sync=document.querySelector('#sync-status');
   account.title='Аккаунт · '+account.textContent.trim();account.setAttribute('aria-label',account.title);
   offline.title='Для полёта · '+offline.textContent.trim();offline.setAttribute('aria-label',offline.title);sync.title=sync.textContent;
  };
  hints();new MutationObserver(hints).observe(bar,{childList:true,characterData:true,subtree:true});
  const backdrop=document.createElement('button');backdrop.type='button';backdrop.className='sidebar-backdrop';backdrop.tabIndex=-1;backdrop.setAttribute('aria-label','Закрыть меню');document.body.append(backdrop);
  const edge=document.createElement('div');edge.className='sidebar-edge';edge.setAttribute('aria-hidden','true');document.body.append(edge);
  close.onclick=backdrop.onclick=()=>setOpen(false);
  small.addEventListener('change',()=>setOpen(false,false));setOpen(false,false);
  window.addEventListener('storage',e=>{if(e.key===compactKey){compact=e.newValue==='1';compactView()}});
  document.addEventListener('click',e=>{
   if(e.target.closest('.sidebar-trigger')){setOpen(true);return}
   if(isOpen()&&e.target.closest('#quest-sidebar [data-nav],#quest-sidebar [data-action],#account-button,#offline-button'))setOpen(false,false);
  },true);
  // Menu keys never select or submit the question behind the drawer.
  document.addEventListener('keydown',e=>{
   if(!isOpen()||document.querySelector('dialog[open]'))return;
   e.stopImmediatePropagation();
   if(e.key==='Escape'){e.preventDefault();setOpen(false);return}
   if(e.key==='Tab'){
    const buttons=[...sidebar.querySelectorAll('button:not(:disabled),a[href]')].filter(el=>el.getBoundingClientRect().height>0);
    const first=buttons[0],last=buttons.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
   }
  },true);
  document.addEventListener('pointerdown',e=>{
   gesture=null;
   if(!small.matches||e.pointerType!=='touch'||document.querySelector('dialog[open]')||e.target.closest('input,select,textarea,.original-viewer,[data-visual],.focus-structured,.question-code'))return;
   if((!isOpen()&&e.clientX<=28)||(isOpen()&&sidebar.contains(e.target)))gesture={x:e.clientX,y:e.clientY,open:isOpen(),id:e.pointerId};
  },{passive:true});
  document.addEventListener('pointerup',e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=Math.abs(e.clientY-gesture.y);
   if(Math.abs(dx)>55&&dy<40&&Math.abs(dx)>dy*1.5){if(!gesture.open&&dx>0)setOpen(true);else if(gesture.open&&dx<0)setOpen(false)}
   gesture=null;
  },{passive:true});
  document.addEventListener('pointercancel',()=>gesture=null,{passive:true});
 }
 setupSidebar();
 function shell(s){
  if(!sidebar)return;
  const rail=document.querySelector('#app .rail');
  if(rail){
   rail.querySelector('.rail-logo')?.remove();rail.querySelector('.avatar')?.remove();
   for(const b of rail.querySelectorAll('button')){const label=document.createElement('span');label.textContent=b.getAttribute('aria-label');b.append(label);if(b.classList.contains('active'))b.setAttribute('aria-current','page')}
   navSlot.replaceChildren(rail);
  }
  const status=document.querySelector('#app .top-status');if(status)statusSlot.replaceChildren(status);
  const counts=document.createElement('p');counts.className='sidebar-counts';counts.textContent=`${s.mastered+s.pending} / 400 пройдено · ${s.mastered} закреплено`;statusSlot.append(counts);
  sidebar.querySelector('.quest-brand').title=`ITPEC Quest · ${s.xp} XP · ${counts.textContent}`;
  const trigger=document.createElement('button');trigger.type='button';trigger.className='sidebar-trigger';trigger.textContent='☰';trigger.setAttribute('aria-label','Открыть меню');trigger.setAttribute('aria-controls','quest-sidebar');trigger.setAttribute('aria-expanded',String(isOpen()));
  const header=document.querySelector('#app .question-top');if(header)header.prepend(trigger);else document.querySelector('#main')?.prepend(trigger);
 }
 function render(s){
  document.body.dataset.questView=s.view;
  shell(s);
  if(s.view!=='mission')return;
  const root=document.querySelector('#app'),grid=root?.querySelector('.lesson-grid'),card=grid?.querySelector('.question-card');
  if(!card)return;
  const header=card.querySelector('.question-top'),body=card.querySelector('.question-body'),heading=root.querySelector('.lesson-heading'),title=header.querySelector('h1');
  const q=window.COURSE?.questions.find(q=>q.id===s.active?.qid);
  const tools=document.createElement('section');tools.id='lesson-tools';tools.className='lesson-tools';tools.setAttribute('aria-label','Прогресс и настройки задания');
  const topic=document.createElement('p');topic.className='lesson-topic';topic.textContent=title.textContent;tools.append(topic);
  const label=header.querySelector('.overline');if(label)tools.append(label);
  if(heading){
   const back=heading.querySelector('.back');
   if(back){back.innerHTML='<span aria-hidden="true">←</span>';back.setAttribute('aria-label','На карту · попытка сохранится');back.title='На карту';header.prepend(back)}
   tools.append(heading);
  }
  const steps=root.querySelector('.steps-bar');if(steps)tools.append(steps);
  const aside=grid.querySelector('.mission-aside');
  if(aside){aside.querySelector('.companion')?.remove();tools.append(aside)}
  grid.after(tools);
  if(q){
   title.textContent=s.active.phase==='teach'?'Разбор':`${q.world} · Q${q.number}${s.active.phase==='original'?'':' · Практика'}`;
   title.setAttribute('aria-label',`${title.textContent} · ${q.title}`);
  }
  // Original pages remain one tap away even when the long citation is below.
  const original=body.querySelector('.source-line [data-images]');
  if(original){
   const quick=original.cloneNode(true);quick.className='focus-original';quick.textContent='Оригинал';quick.setAttribute('aria-label','Открыть оригинал: текст, схемы и таблицы');header.append(quick);
  }
  const link=document.createElement('button');link.type='button';link.className='focus-tools-link';link.textContent='⋯';link.setAttribute('aria-label','Прогресс и настройки');link.setAttribute('aria-controls','lesson-tools');link.title='Прогресс и настройки';tools.tabIndex=-1;
  link.onclick=()=>{tools.scrollIntoView({block:'start',behavior:'instant'});tools.focus({preventScroll:true})};header.append(link);
  for(const text of body.querySelectorAll('.original-text'))reading(text,s.active.phase==='original'||(s.active.phase==='teach'&&s.active.teachFrom==='original')?q:null);
  for(const text of body.querySelectorAll('.question-prompt'))reading(text,null);
  // Archive metadata and thumbnail shortcuts must not separate stem and answers.
  const reference=document.createElement('div');reference.className='question-reference';
  for(const node of body.querySelectorAll(':scope > .source-line,:scope > .image-thumbs'))reference.append(node);
  const controls=card.querySelector('.question-footer');
  if(controls){
   const primary=controls.querySelector('.primary');if(primary)controls.prepend(primary);
   if(reference.childNodes.length)card.append(reference);
  }else{
   const labControls=body.querySelector('.lab-controls');
   if(labControls){
    for(const node of body.querySelectorAll(':scope > .notice,:scope > .task-recap,:scope > .trace-launch'))body.append(node);
    if(reference.childNodes.length)body.append(reference);
   }
  }
  const choices=body.querySelector('.choices');
  if(choices){
   const texts=[...choices.querySelectorAll('[data-pick]')].map(b=>b.lastElementChild?.textContent.trim()||'');
   if(texts.length&&texts.every(t=>/^[A-Z]\)$/.test(t)))choices.classList.add('choice-letters');
   else if(texts.length&&texts.every(t=>t.length<=24&&!t.includes('\n')))choices.classList.add('choice-short');
  }
 }
 window.QuestFocus={render,prompt,blocks};
})();
