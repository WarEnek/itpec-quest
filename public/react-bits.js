/* React Bits SpotlightCard + ClickSpark, adapted for ITPEC Quest's DOM renderer.
 * Copyright (c) 2026 David Haz. MIT + Commons Clause; see /react-bits.LICENSE.txt.
 * Upstream: DavidHDev/react-bits @ 382dc89411ce8446ef2b2ed99e352c44a53a1b54.
 * No React runtime, ambient loops, page transitions or assessment-state writes.
 */
(()=>{
 'use strict';
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const ease=t=>1-Math.pow(1-t,3);
 const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
 let state=null,cards=[],bursts=[],sparkFrame=0,feedback=[],decorations=[],dockCleanup=null;
 const progressValues=new Map();
 const enabled=()=>state?.settings?.motion!==false&&!reduced.matches&&!document.hidden&&window.QuestMotion?.enabled();

 // SpotlightCard's sampled soft falloff and time-based exponential smoothing.
 function falloff(color,softness){
  const soft=clamp(softness,0,1),core=(1-soft)**1.5*.85;
  const stop=(alpha,at)=>`color-mix(in srgb, ${color} ${(alpha*100).toFixed(2)}%, transparent) ${(at*100).toFixed(2)}%`;
  const list=[stop(1,0)];
  for(let i=0;i<=14;i++){
   const t=core+(1-core)*i/14,g=(t-core)/(1-core),smooth=1-g*g*(3-2*g),glow=Math.exp(-4.6*g*g)*(1-g**6);
   list.push(stop(smooth+(glow-smooth)*soft,t));
  }
  return list.join(', ');
 }
 const fill=falloff('#91b86b',.7),edge=falloff('#668f52',1);
 function spotlight(root){
  root.classList.add('rb-spotlight');
  const light=document.createElement('span'),rim=document.createElement('span');
  light.className='rb-spotlight-light';rim.className='rb-spotlight-edge';
  for(const el of [light,rim]){el.setAttribute('aria-hidden','true');root.append(el)}
  let frame=0,last=0,alive=true,focus=null,pointer=null;
  const drawn={x:0,y:0,presence:0};
  function reset(){cancelAnimationFrame(frame);frame=0;drawn.presence=0;light.style.opacity=rim.style.opacity='0'}
  function tick(now){
   frame=0;if(!alive||!enabled()){reset();return}
   const rect=root.getBoundingClientRect(),dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;
   let tx=drawn.x,ty=drawn.y,target=0;
   if(focus&&root.contains(focus)){
    const box=focus.getBoundingClientRect();tx=box.left+box.width/2-rect.left;ty=box.top+box.height/2-rect.top;target=1;
   }else if(pointer&&fine.matches){tx=pointer.x-rect.left;ty=pointer.y-rect.top;target=1}
   if(drawn.presence<.02&&target>0){drawn.x=tx;drawn.y=ty}
   const follow=1-Math.exp(-dt/(.015+.3*.22));
   drawn.x+=(tx-drawn.x)*follow;drawn.y+=(ty-drawn.y)*follow;
   drawn.presence+=(target-drawn.presence)*(1-Math.exp(-dt/(target>drawn.presence ? .1 : .32)));
   if(Math.abs(target-drawn.presence)<.002)drawn.presence=target;
   const at=`${drawn.x.toFixed(1)}px ${drawn.y.toFixed(1)}px`;
   light.style.background=`radial-gradient(circle 240px at ${at}, ${fill})`;
   rim.style.background=`radial-gradient(circle 144px at ${at}, ${edge})`;
   light.style.opacity=String(drawn.presence*.22);rim.style.opacity=String(drawn.presence*.5);
   if(Math.abs(tx-drawn.x)>.1||Math.abs(ty-drawn.y)>.1||drawn.presence!==target)frame=requestAnimationFrame(tick);
  }
  function wake(){if(!frame&&alive&&enabled()){last=performance.now();frame=requestAnimationFrame(tick)}}
  function move(e){if(e.pointerType==='mouse'&&fine.matches){pointer={x:e.clientX,y:e.clientY};wake()}}
  function leave(){pointer=null;wake()}
  function focusIn(e){if(e.target.matches(':focus-visible')){focus=e.target;wake()}}
  function focusOut(e){focus=root.contains(e.relatedTarget)?e.relatedTarget:null;wake()}
  // Only local listeners. No per-card global mouse/scroll or idle RAF work.
  root.addEventListener('pointermove',move);root.addEventListener('pointerleave',leave);
  root.addEventListener('focusin',focusIn);root.addEventListener('focusout',focusOut);
  return {reset,pending:()=>!!frame,destroy(){alive=false;reset();root.removeEventListener('pointermove',move);root.removeEventListener('pointerleave',leave);root.removeEventListener('focusin',focusIn);root.removeEventListener('focusout',focusOut);light.remove();rim.remove();root.classList.remove('rb-spotlight')}};
 }

 // ClickSpark's cropped DPR-capped canvases, eased radial lines and lifetime fade.
 function remove(burst){burst.canvas.remove();const i=bursts.indexOf(burst);if(i>=0)bursts.splice(i,1)}
 function frame(now){
  sparkFrame=0;if(!enabled()){clearSparks();return}
  for(const b of [...bursts]){
   const p=(now-b.start)/b.duration,ctx=b.ctx;
   if(p>=1){remove(b);continue}
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,b.canvas.width,b.canvas.height);
   ctx.setTransform(b.ratio,0,0,b.ratio,-b.left*b.ratio,-b.top*b.ratio);
   const distance=b.radius*ease(p),length=9*Math.pow(1-p,1.6);
   ctx.globalAlpha=1-smoothstep(.55,1,p);ctx.lineWidth=1.8;ctx.lineCap='round';
   for(const spark of b.sparks){
    const dx=Math.cos(spark.angle),dy=Math.sin(spark.angle);ctx.strokeStyle=spark.color;
    ctx.beginPath();ctx.moveTo(b.x+dx*distance,b.y+dy*distance);ctx.lineTo(b.x+dx*(distance+length),b.y+dy*(distance+length));ctx.stroke();
   }
   ctx.globalAlpha=1;
  }
  if(bursts.length)sparkFrame=requestAnimationFrame(frame);
 }
 function spark(x,y,{reward=false}={}){
  if(!enabled())return;
  const radius=reward?46:24,reach=radius+20,left=Math.max(x-reach,0),top=Math.max(y-reach,0),right=Math.min(x+reach,innerWidth),bottom=Math.min(y+reach,innerHeight);
  if(right-left<1||bottom-top<1)return;
  const ratio=Math.min(devicePixelRatio||1,2),canvas=document.createElement('canvas');
  canvas.className='rb-click-spark';canvas.setAttribute('aria-hidden','true');
  canvas.width=Math.ceil((right-left)*ratio);canvas.height=Math.ceil((bottom-top)*ratio);
  Object.assign(canvas.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
  const ctx=canvas.getContext('2d');if(!ctx)return;document.body.append(canvas);
  const count=reward?12:6,colors=['#668f52','#a1b96e','#598b7c'];
  const sparks=Array.from({length:count},(_,i)=>({angle:-Math.PI/2+Math.PI*2*i/count,color:colors[i%colors.length]}));
  bursts.push({x,y,start:performance.now(),sparks,radius,duration:reward?560:380,canvas,ctx,ratio,left,top});
  while(bursts.length>4)remove(bursts[0]);
  if(!sparkFrame)sparkFrame=requestAnimationFrame(frame);
 }
 function clearSparks(){cancelAnimationFrame(sparkFrame);sparkFrame=0;for(const b of [...bursts])remove(b)}
 function clearFeedback(){for(const a of feedback)a.cancel();feedback=[];for(const el of decorations)el.remove();decorations=[]}
 function animate(el,frames,options){
  if(!enabled()||!el?.animate)return;
  const a=el.animate(frames,{duration:450,easing:'cubic-bezier(.2,.7,.25,1)',...options});feedback.push(a);
  a.onfinish=()=>{a.cancel();feedback=feedback.filter(x=>x!==a)};
  return a;
 }
 function mapFeedback(previous,s){
  const next=new Map();
  for(const bar of document.querySelectorAll('#app .module-progress[data-progress-module]')){
   const key=bar.dataset.progressModule,values=[...bar.children].map(el=>parseFloat(el.style.width)||0),old=progressValues.get(key);
   next.set(key,values);
   if(old)for(const [i,el]of [...bar.children].entries())if(old[i]!==values[i])animate(el,[{width:old[i]+'%'},{width:values[i]+'%'}],{duration:550});
  }
  for(const [key,value]of next)progressValues.set(key,value);
  // Only an explicit change of selection gets a short locator ripple.
  if(previous?.view!=='map'||previous.world!==s.world||previous.chapter===s.chapter||!enabled())return;
  const island=document.querySelector('#app .map-node[aria-pressed="true"]');
  if(island){
   const ring=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
   for(const [key,value]of Object.entries({cy:16,rx:77,ry:43,fill:'none',stroke:'#739b5c','stroke-width':2,'aria-hidden':'true'}))ring.setAttribute(key,value);
   ring.classList.add('rb-island-ripple');island.prepend(ring);decorations.push(ring);
   const a=animate(ring,[{transform:'scale(1)',opacity:.8},{transform:'scale(1.24)',opacity:0}],{duration:520});
   if(a)a.onfinish=()=>{a.cancel();ring.remove();feedback=feedback.filter(x=>x!==a);decorations=decorations.filter(x=>x!==ring)};
  }
  const card=document.querySelector('#app .mission-card');
  if(card){const shadow=getComputedStyle(card).boxShadow;animate(card,[{boxShadow:'0 0 0 3px #a9c38b66'},{boxShadow:shadow}],{duration:500})}
 }
 function actionDock(s){
  if(s.view!=='mission')return;
  const original=document.querySelector('#app .question-footer,#app .lab-controls');if(!original)return;
  const dock=document.createElement('div');dock.className='quest-action-dock';dock.hidden=true;dock.setAttribute('role','group');dock.setAttribute('aria-label','Действия с текущим вопросом');
  const buttons=[...original.querySelectorAll('button[data-action]')];
  for(const button of buttons){
   const copy=document.createElement('button');copy.type='button';copy.className=button.className;copy.innerHTML=button.innerHTML;copy.disabled=button.disabled;copy.dataset.questDock=button.dataset.action;dock.append(copy);
  }
  document.body.append(dock);
  const small=matchMedia('(max-width: 720px), (max-width: 960px) and (max-height: 500px)');let inView=false;
  const update=()=>{dock.hidden=!small.matches||inView||document.hidden};
  const nav=document.querySelector('#app .mobile-nav'),inset=nav&&getComputedStyle(nav).display!=='none'?76:8;
  // A clipped footer is not an available action. Keep the proxy until all of
  // the real controls fit; the focused task has no bottom navigation strip.
  let observer;
  const observe=()=>{
   observer?.disconnect();
   observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting&&entries[0].intersectionRatio>=.999;update()},{rootMargin:`0px 0px -${inset}px 0px`,threshold:[0,1]});observer.observe(original);
  };
  observe();window.addEventListener('resize',observe);
  const click=event=>{const b=event.target.closest('[data-quest-dock]');if(b&&!b.disabled)buttons.find(x=>x.dataset.action===b.dataset.questDock)?.click()};
  dock.addEventListener('click',click);small.addEventListener('change',update);update();
  dockCleanup=()=>{observer.disconnect();window.removeEventListener('resize',observe);small.removeEventListener('change',update);dock.remove();dockCleanup=null};
 }
 function beforeRender(){dockCleanup?.();for(const c of cards)c.destroy();cards=[];clearSparks();clearFeedback()}
 function render(s){
  const previous=state;state=s;actionDock(s);
  if(s.view==='map'){
   mapFeedback(previous,s);
   if(enabled())cards=[...document.querySelectorAll('#app .mission-card,#app .module-row')].map(spotlight);
  }
 }
 function stop(){beforeRender()}
 function refresh(){stop();if(state)render(state)}
 function celebrate(){const reward=document.querySelector('.reward,.result h1');if(!reward)return;const b=reward.getBoundingClientRect();spark(b.left+b.width/2,b.top+b.height/2,{reward:true})}
 // Capture geometry before the game replaces its DOM; feedback follows the action.
 document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target.closest('.map-node[data-island],.module-row[data-island]'):null;
  if(!target||state?.view!=='map'||!enabled())return;
  const b=target.getBoundingClientRect(),x=event.detail===0?b.left+b.width/2:event.clientX,y=event.detail===0?b.top+b.height/2:event.clientY;
  setTimeout(()=>{if(state?.view==='map')spark(x,y)},0);
 },true);
 // QuestMotion owns OS/visibility changes, so flags and cleanup happen in order.
 fine.addEventListener('change',refresh);
 window.QuestBits={beforeRender,render,stop,refresh,celebrate,version:'1.1.0',
  diagnostics:()=>({cards:cards.length,spotlightFrames:cards.filter(c=>c.pending()).length,bursts:bursts.length,sparkFrame:!!sparkFrame,feedback:feedback.length,dock:!!dockCleanup})};
})();
