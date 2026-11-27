(()=>{
 'use strict';
 const PROFILE='itpec-offline-user-v1';
 let registration,promptEvent;
 const supported=window.isSecureContext&&'serviceWorker'in navigator&&'caches'in window;
 async function worker(){
  if(!supported)throw Error('Для офлайн-режима открой игру напрямую в обычном браузере, не в приватном режиме.');
  if(!registration){
   registration=await navigator.serviceWorker.getRegistration('/');
   if(!registration)registration=await navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'});
  }
  if(!registration.active)registration=await navigator.serviceWorker.ready;
  return registration.active;
 }
 async function message(type,onProgress){
  const target=await worker();
  return new Promise((resolve,reject)=>{
   const channel=new MessageChannel();let timeout;
   const reset=()=>{clearTimeout(timeout);timeout=setTimeout(()=>{channel.port1.close();reject(Error('Загрузка не завершена. Проверь связь и повтори.'))},120000)};reset();
   channel.port1.onmessage=({data})=>{reset();if(data.progress){onProgress?.(data);return}clearTimeout(timeout);channel.port1.close();if(data.error)reject(Error(data.error));else resolve(data.result)};
   target.postMessage({type},[channel.port2]);
  });
 }
 function profile(){try{return JSON.parse(localStorage.getItem(PROFILE)||'null')}catch{return null}}
 function snapshot(id){try{return JSON.parse(localStorage.getItem('itpec-quest:'+id+':cloud')||'null')}catch{return null}}
 function remember(user,revision,updatedAt,state){
  localStorage.setItem('itpec-quest:'+user.id+':cloud',JSON.stringify({user,revision,updatedAt,state}));
 }
 function enable(user){localStorage.setItem(PROFILE,JSON.stringify(user))}
 function disable(id){if(!id||profile()?.id===id)localStorage.removeItem(PROFILE)}
 async function resume(){
  const user=profile(),saved=user&&snapshot(user.id);
  if(!saved?.state||saved.user.id!==user.id||!(await message('STATUS')).ready)return null;
  return saved;
 }
 async function original(id){
  if(!profile()||!(await message('STATUS')).ready)throw Error('Сначала скачай курс для полёта в меню аккаунта.');
  if(!window.COURSE)await new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src='/course.js';tag.onload=resolve;tag.onerror=()=>reject(Error('Офлайн-копия курса недоступна.'));document.head.append(tag)});
  const q=window.COURSE.questions.find(q=>q.id===id);if(!q)throw Error('Оригинал не найден.');
  return {...q,images:q.images.map(key=>window.COURSE.images[key])};
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;window.dispatchEvent(new Event('quest-installable'))});
 window.QuestOffline={supported,profile,snapshot,remember,enable,disable,resume,original,
  status:()=>message('STATUS'),prepare:callback=>message('PREPARE',callback),
  canInstall:()=>!!promptEvent,install:async()=>{if(promptEvent){await promptEvent.prompt();promptEvent=null}},
 };
 // Registration alone downloads no course and caches no authenticated data.
 if(supported&&navigator.onLine)worker().catch(()=>{});
})();
