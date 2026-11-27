/* Run in the head before styles/paint. Theme is a device preference, never a
   learning-progress edit; it survives offline reopening and account changes. */
(()=>{
 'use strict';
 const KEY='itpec-quest-theme-v1',root=document.documentElement,system=matchMedia('(prefers-color-scheme: dark)');
 let preference=null;
 try{const saved=localStorage.getItem(KEY);if(saved==='dark'||saved==='light')preference=saved}catch{}
 const isDark=()=>root.dataset.theme==='dark';
 function controls(){
  document.querySelectorAll('[data-theme-toggle]').forEach(button=>{
   const dark=isDark(),label=dark?'Включить светлую тему':'Включить тёмную тему';
   button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',String(dark));
   button.innerHTML=dark?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/></svg>';
  });
 }
 function apply(){
  const dark=preference?preference==='dark':system.matches;root.dataset.theme=dark?'dark':'light';root.style.colorScheme=dark?'dark':'light';
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?'#050908':'#163238';
  controls();
 }
 apply();
 document.addEventListener('DOMContentLoaded',controls);
 document.addEventListener('quest-theme-controls',controls);
 document.addEventListener('click',event=>{if(!event.target.closest?.('[data-theme-toggle]'))return;
  preference=isDark()?'light':'dark';try{localStorage.setItem(KEY,preference)}catch{}apply();
 });
 window.addEventListener('storage',event=>{if(event.key!==KEY&&event.key!==null)return;preference=event.newValue==='dark'||event.newValue==='light'?event.newValue:null;apply()});
 system.addEventListener('change',()=>{if(!preference)apply()});
})();
