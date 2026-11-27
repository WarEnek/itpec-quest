function moduleStatus(c){return R.status(s,C.questions,c.id)}
function moduleBadge(c){const st=moduleStatus(c);return `<span class="module-status ${st.state}">${st.state==='mastered'?'✓ ':st.state==='passed'?'✓ ':''}${st.label}</span>`}
function moduleProgress(c){
 const st=moduleStatus(c);
 return `<div class="module-counts"><span>Пройдено <b>${st.passed}/${st.total}</b></span><span>Закреплено <b>${st.mastered}/${st.total}</b></span></div><div class="module-progress" data-progress-module="${c.id}" aria-label="Пройдено ${st.passed} из ${st.total}, закреплено ${st.mastered}"><i style="width:${st.passed/st.total*100}%"></i><b style="width:${st.mastered/st.total*100}%"></b></div>`;
}
function informativeWorldMap(list,c,w){
 let svg=A.worldMap(list,c.id,stats,w);
 if(w==='B')svg=svg.replace('viewBox="0 0 1100 670"','viewBox="0 0 1100 700"').replaceAll('height="670"','height="700"');
 for(const [i,module] of list.entries()){
  const st=moduleStatus(module),color=({mastered:'#315f4a',passed:'#807034',started:'#456b83',new:'#667b70'})[st.state];
  // Keep the original map and positions. Add a compact numerical label to each island.
  svg=svg.replace(`data-island="${module.id}" role=`,`data-island="${module.id}" data-module-status="${st.state}" aria-pressed="${module.id===c.id}" role=`);
  const title=module.title.replace(/"/g,'&quot;');
  svg=svg.replace(`aria-label="${title}: закреплено ${st.mastered} из ${st.total}"`,`aria-label="${title}: ${st.label.toLowerCase()}, пройдено ${st.passed} из ${st.total}, закреплено ${st.mastered}"`);
  const number=String(i+1).padStart(2,'0');
  svg=svg.replace(`font-weight="700">${number}</text></g></g>`,`font-weight="700">${number}</text></g><g class="map-progress-label" transform="translate(0 90)"><rect x="-54" y="-9" width="108" height="20" rx="7" fill="${color}"/><text text-anchor="middle" y="5" fill="white" font-size="12" font-family="Arial">${st.state==='mastered'?'✓ Закреплён':st.state==='passed'?'✓ Пройден':st.passed+'/'+st.total+' пройдено'}</text></g></g>`);
 }
 return svg;
}
function mapView(){
 const c=selected(),st=moduleStatus(c),list=chapterList(),index=list.indexOf(c)+1,w=s.world,free=s.settings.studyMode==='free',next=R.learn(s,C.questions,C.chapters,c.id);
 const all=R.progress(s,C.questions.filter(q=>q.world===w)),statuses=list.map(moduleStatus),passedIslands=statuses.filter(x=>x.passed===x.total).length,masteredIslands=statuses.filter(x=>x.mastered===x.total).length;
 const active=s.active&&byId[s.active.qid],current=active?.chapter===c.id;
 return `<section class="map-heading"><div><p class="overline">SUBJECT ${w}</p><h1>Твой архипелаг</h1></div><div class="world-switch" aria-label="Выбор части экзамена"><button data-world="A" class="${w==='A'?'active':''}"><b>A</b> Мир систем</button><button data-world="B" class="${w==='B'?'active':''}"><b>B</b> Мир алгоритмов</button></div></section>
 <section class="module-controls" aria-label="Режим подготовки"><div class="study-mode" role="group" aria-label="Порядок прохождения"><button data-study-mode="route" aria-pressed="${!free}">По маршруту</button><button data-study-mode="free" aria-pressed="${free}">Свободный выбор</button></div><label for="module-picker">Модуль<select id="module-picker">${list.map((m,i)=>`<option value="${m.id}" ${m.id===c.id?'selected':''}>${String(i+1).padStart(2,'0')} · ${esc(m.title)} · ${moduleStatus(m).label}</option>`).join('')}</select></label><p class="module-mode-hint">${free?'Проходи выбранный модуль. Переход в другой — только по твоему выбору.':'Новые вопросы выбранного модуля, затем следующий модуль. Закрепление — отдельно.'}</p></section>
 <section class="module-overview" aria-label="Прогресс части ${w}"><div><b>${passedIslands}/${list.length}</b><span>островов пройдено</span></div><div><b>${masteredIslands}/${list.length}</b><span>островов закреплено</span></div><div><b>${all.passed}/${all.total}</b><span>вопросов пройдено</span></div></section>
 <div class="game-grid"><div class="map-left"><section class="map-panel"><div class="map-topline"><span class="region-tag">МИР ${w}</span><span>${list.length} модулей</span></div>${informativeWorldMap(list,c,w)}<div class="map-legend module-legend"><span><i class="module-new"></i>Не начат</span><span><i class="module-started"></i>В процессе</span><span><i class="module-passed"></i>Пройден</span><span><i class="module-mastered"></i>Закреплён</span></div></section><p class="module-status-help">Пройден — решены все вопросы острова. Закреплён — все повторены самостоятельно после других задач.</p></div>
 <aside class="mission-side"><section class="mission-card"><div class="eyebrow"><span class="chapter-number">${String(index).padStart(2,'0')}</span> ВЫБРАННЫЙ МОДУЛЬ</div><h2>${esc(c.title)}</h2>${moduleBadge(c)}${moduleProgress(c)}<p class="module-remaining">${st.remaining?'Осталось новых вопросов: '+st.remaining:st.state==='mastered'?'Все вопросы пройдены и закреплены.':'Все вопросы пройдены. Для полного освоения осталось закрепить '+st.pending+'.'}</p>
 ${routeStartButton(c,next)}<button class="secondary wide" data-action="island-list">Выбрать конкретный вопрос</button><button class="quiet book-link" data-book="${c.id}">${icon('book')} Учебник модуля</button>
 ${s.active?`<div class="module-resume"><span>Незавершённая задача${current?' в этом модуле':': '+esc(byChapter[active.chapter].title)}</span><button class="quiet" data-action="resume">Продолжить сохранённую попытку →</button></div>`:''}${free&&st.pending?'<p class="module-status-help">Закрепление открывается после трёх других вопросов. Их можно пройти в любом модуле.</p>':''}</section></aside></div>
 <section class="route-section"><div class="section-head"><h3>Все модули · Subject ${w}</h3><button class="quiet" data-nav="library">Вводные разделы и учебники ↗</button></div><div class="module-list">${list.map((m,i)=>`<button class="module-row ${m.id===c.id?'active':''}" data-island="${m.id}" aria-pressed="${m.id===c.id}"><span class="chapter-number">${String(i+1).padStart(2,'0')}</span><div><b>${esc(m.title)}</b>${moduleProgress(m)}</div>${moduleBadge(m)}</button>`).join('')}</div></section>`;
}
document.addEventListener('change',event=>{
 if(event.target.id!=='module-picker'||!byChapter[event.target.value])return;
 s.chapter=event.target.value;s.world=byChapter[s.chapter].world;view='map';save();render(false);$('module-picker')?.focus({preventScroll:true});
});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-study-mode]');if(!button||!['route','free'].includes(button.dataset.studyMode))return;
 s.settings.studyMode=button.dataset.studyMode;save();render(false);document.querySelector(`[data-study-mode="${s.settings.studyMode}"]`)?.focus({preventScroll:true});
});
