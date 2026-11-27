// Additional learning sandbox: no assessment RNG, answer or progress mutations.
let traceSession=null;
function traceReference(){if(s.active?.phase!=='teach'&&view!=='result'&&(s.active?.review&&!s.active.reviewFailed||boss&&!boss.failed))markReference()}
function traceButtons(q){
 if(q.world!=='B')return '';
 const related=[...QuestTrace.registry.values()].filter(t=>t.methods.includes(q.method));
 if(!related.length)return '';
 return `<div class="trace-launch"><strong>Понять выполнение кода</strong>${related.map(t=>`<button type="button" class="secondary" data-trace-open="${esc(t.id)}">${esc(t.title)} →</button>`).join('')}<button type="button" class="quiet" data-trace-catalog>Все тренажёры B</button></div>`;
}
function traceCatalog(){
 traceReference();
 modal('B · Тренажёры псевдокода',`<p>Учебные примеры с выполнением каждой строки. Отдельная практика: она не заменяет экзаменационные задания и не начисляет прохождение.</p><div class="trace-catalog">${[...QuestTrace.registry.values()].map(t=>`<button type="button" class="secondary" data-trace-open="${esc(t.id)}">${esc(t.title)} →</button>`).join('')}</div>`,'trace-dialog');
}
function traceOpen(id){
 const spec=QuestTrace.registry.get(id);if(!spec)return;
 traceReference();
 traceSession={spec,example:0,position:0,panel:'code',predict:false,accepted:false,feedback:'',trace:QuestTrace.run(spec,0)};
 modal(spec.title,`<section data-trace tabindex="0" aria-label="Пошаговое выполнение псевдокода">${traceMarkup()}</section>`,'trace-dialog');
 document.querySelector('[data-trace]')?.focus({preventScroll:true});
}
function traceQuestion(){
 const st=traceSession,next=st.trace.frames[st.position+1];if(!next)return null;
 let expected,previous,title;
 if(typeof next.decision==='boolean')return{title:'Каков результат проверки в строке '+next.line+'?',expected:String(next.decision),options:st.position%2?['true','false']:['false','true'],line:next.line};
 const changed=Object.keys(next.vars).find(k=>JSON.stringify(next.vars[k])!==JSON.stringify(next.before[k]));
 if(!changed||next.kind!=='set')return null;
 expected=next.vars[changed];previous=next.before[changed];title='Каким станет '+changed+' после строки '+next.line+'?';
 let values=[expected,previous];
 if(typeof expected==='number')values.push(expected+1,expected-1,0);
 else if(typeof expected==='boolean')values=[expected,!expected];
 else if(Array.isArray(expected))values.push([...expected].reverse(),[...expected,0],[]);
 else values.push('',next.before[changed]===undefined?'не задано':null,'другое значение');
 const options=[...new Map(values.map(v=>[QuestTrace.value(v),QuestTrace.value(v)])).values()].slice(0,4);
 // Correct answer rotates; unlike assessments these local checks have no saved IDs.
 const shift=(st.position+st.example+st.spec.id.length)%options.length;
 return{title,expected:QuestTrace.value(expected),options:options.slice(shift).concat(options.slice(0,shift)),line:next.line};
}
function traceMarkup(){
 const st=traceSession,t=st.trace,f=t.frames[st.position],previous=f.before,question=st.predict&&!st.accepted?traceQuestion():null;
 const show=v=>esc(QuestTrace.value(v)),vars=Object.entries(f.vars),upcoming=t.source.find(row=>row.line===(question?.line||f.line));
 const arrays=(name,a,old)=>`<div class="trace-array"><strong>${esc(name)} · индексы от 1</strong><div class="trace-cells">${a.map((v,i)=>`<span class="${JSON.stringify(v)!==JSON.stringify(old?.[i])?'changed':''}"><small>${i+1}</small><b>${show(v)}</b></span>`).join('')}</div></div>`;
 const registers=vars.filter(([,v])=>!Array.isArray(v)).map(([name,v])=>`<div class="${JSON.stringify(v)!==JSON.stringify(previous[name])?'changed':''}"><small>${esc(name)}</small><b>${show(v)}</b>${JSON.stringify(v)!==JSON.stringify(previous[name])?`<small>Было: ${show(previous[name])}</small>`:''}</div>`).join('');
 return `<div class="trace-scroll">
 <div class="trace-toolbar"><label>Пример <select data-trace-example>${st.spec.examples.map((e,i)=>`<option value="${i}" ${i===st.example?'selected':''}>${esc(e.label)}</option>`).join('')}</select></label><label class="trace-mode"><input type="checkbox" data-trace-predict ${st.predict?'checked':''}>Предсказывать значения</label></div>
 <p class="trace-sample">Учебный пример, не текущий оригинал. Прогресс не меняется.</p>
 <div class="trace-panel-switch" role="group" aria-label="Вид тренажёра"><button type="button" data-trace-panel="code" aria-pressed="${st.panel==='code'}">Код</button><button type="button" data-trace-panel="memory" aria-pressed="${st.panel==='memory'}">Память · ${vars.length}</button></div>
 <div class="trace-workspace" data-trace-panel-view="${st.panel}">
 <div class="trace-code" aria-label="Исполняемый псевдокод">${t.source.map(row=>`<div class="trace-line ${row.line===f.line?'executed':''} ${row.line===question?.line?'pending':''}" ${row.line===f.line?'aria-current="step"':''}><span>${row.line}</span><code>${esc(row.text)}</code></div>`).join('')}</div>
 <div class="trace-memory"><h3>Память после шага ${st.position+1}</h3><div class="trace-registers">${registers||'<span>Локальных переменных пока нет.</span>'}</div>${vars.filter(([,v])=>Array.isArray(v)).map(([name,v])=>arrays(name,v,previous[name])).join('')}
 <details class="trace-stack" ${f.stack.length>1?'open':''}><summary>Стек вызовов · ${f.stack.length}</summary>${f.stack.map((call,i)=>`<div>${i+1}. <b>${esc(call.name)}</b>(${Object.entries(call.vars).filter(([,v])=>!Array.isArray(v)).map(([k,v])=>esc(k)+' = '+show(v)).join(', ')})</div>`).join('')}</details><p class="trace-output">Вывод: <b>${show(f.output)}</b></p></div></div>
 <div class="trace-glance" aria-label="Текущие значения">${vars.filter(([,v])=>!Array.isArray(v)).map(([k,v])=>`<span><b>${esc(k)}</b> = ${show(v)}</span>`).join('')}${vars.filter(([,v])=>Array.isArray(v)).map(([k,v])=>`<span><b>${esc(k)}</b>[${v.length}] · вкладка «Память»</span>`).join('')}</div>
 <div class="trace-explanation" role="status" aria-live="polite"><b>Строка ${f.line} · ${st.position+1} / ${t.frames.length}</b><p>${esc(f.why)}</p></div>
 ${question?`<section class="trace-prediction"><h3>${esc(question.title)}</h3><div class="trace-current"><small>Ещё не выполнено · строка ${question.line}</small><code>${esc(upcoming?.text||'')}</code></div><div class="trace-options">${question.options.map((v,i)=>`<button type="button" class="secondary" data-trace-answer="${i}">${i+1}. ${esc(v)}</button>`).join('')}</div><p role="status">${esc(st.feedback)}</p><button type="button" class="quiet" data-trace-action="reveal">Выполнить и объяснить</button></section>`:''}
 ${st.position===t.frames.length-1?`<p class="trace-finish">Результат: <b>${show(t.result)}</b>. Попробуй другой вход и предскажи его шаги.</p>`:''}
 <details class="trace-pattern"><summary>Как узнать похожую задачу</summary><p>${esc(st.spec.pattern)}</p></details><p class="trace-keys">← / → — шаг; пробел — дальше; Home — сначала; 1–4 — ответ; Esc — закрыть.</p></div>
 <div class="trace-controls"><button type="button" class="secondary" data-trace-action="prev" ${st.position===0?'disabled':''}>← Назад</button><output>${st.position+1} / ${t.frames.length}</output><button type="button" class="primary" data-trace-action="next" ${st.position===t.frames.length-1||question?'disabled':''}>Далее →</button><button type="button" class="quiet" data-trace-action="reset" aria-label="Начать тренажёр сначала">↺</button></div>`;
}
function tracePaint(focusSelector){
 const root=document.querySelector('[data-trace]');if(!root||!traceSession)return;
 const scroll=root.querySelector('.trace-scroll')?.scrollTop||0,codeTop=root.querySelector('.trace-code')?.scrollTop||0,codeLeft=root.querySelector('.trace-code')?.scrollLeft||0;
 root.innerHTML=traceMarkup();root.querySelector('.trace-scroll').scrollTop=scroll;
 (focusSelector?root.querySelector(focusSelector):root)?.focus({preventScroll:true});
 const code=root.querySelector('.trace-code'),active=code?.querySelector('.pending')||code?.querySelector('.executed');
 if(code){code.scrollTop=codeTop;code.scrollLeft=codeLeft;if(active&&code.clientHeight){const a=active.getBoundingClientRect(),c=code.getBoundingClientRect();if(a.top<c.top)code.scrollTop-=c.top-a.top;else if(a.bottom>c.bottom)code.scrollTop+=a.bottom-c.bottom}}
}
function traceMove(action){const st=traceSession;if(!st)return;
 if(action==='next'&&st.predict&&!st.accepted&&traceQuestion())return;
 if(action==='next'||action==='reveal')st.position=Math.min(st.trace.frames.length-1,st.position+1);
 if(action==='prev')st.position=Math.max(0,st.position-1);
 if(action==='reset')st.position=0;
 st.accepted=false;st.feedback='';tracePaint();
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 if(button.hasAttribute('data-trace-catalog')){traceCatalog();return}
 if(button.dataset.traceOpen){traceOpen(button.dataset.traceOpen);return}
 if(button.dataset.tracePanel){traceSession.panel=button.dataset.tracePanel;tracePaint('[data-trace-panel="'+traceSession.panel+'"]');return}
 if(button.dataset.traceAction){traceMove(button.dataset.traceAction);return}
 if(button.dataset.traceAnswer!==undefined){const q=traceQuestion();if(!q)return;const yes=q.options[Number(button.dataset.traceAnswer)]===q.expected;if(yes){traceMove('reveal')}else{traceSession.feedback='Пока неверно. Сначала вычисли правую часть по текущим значениям.';tracePaint()}}
});
document.addEventListener('change',event=>{
 if(event.target.hasAttribute('data-trace-example')){const st=traceSession;st.example=Number(event.target.value);st.trace=QuestTrace.run(st.spec,st.example);st.position=0;st.accepted=false;st.feedback='';tracePaint()}
 if(event.target.hasAttribute('data-trace-predict')){traceSession.predict=event.target.checked;traceSession.accepted=false;tracePaint()}
});
document.addEventListener('keydown',event=>{
 if(!document.querySelector('#dialog[open] [data-trace]')||event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.repeat)return;
 if(event.target.closest('input,select,textarea'))return;
 const key=event.key,native=event.target.closest('button,a,summary');if((key===' '||key==='Enter')&&native)return;
 let action=key==='ArrowLeft'||key==='Backspace'?'prev':key==='ArrowRight'||key===' '||key==='Enter'?'next':key==='Home'?'reset':null;
 if(/^[1-4]$/.test(key)){event.preventDefault();document.querySelector('[data-trace-answer="'+(Number(key)-1)+'"]')?.click();return}
 if(action){event.preventDefault();traceMove(action)}
});
