// Inside the game closure. Exploration never calls save() or changes an answer.
const visualStates=new Map();
function visualState(key,model){
 if(!visualStates.has(key)){if(visualStates.size>=80)visualStates.delete(visualStates.keys().next().value);visualStates.set(key,{model,position:0,value:model.value,mask:model.mask,target:model.to})}
 return visualStates.get(key);
}
function visualStep(q,task,step,index,steps){
 const model=QuestVisual.model(q,task,step,index,steps);if(!model)return '';
 const key=q.id+':'+(task.signature||'original')+':'+index,st=visualState(key,model);
 return `<section class="quest-visual" data-visual="${esc(key)}" aria-label="${esc(model.title)}">${visualContent(st)}</section>`;
}
function visualControls(position,total){return `<div class="visual-controls"><button type="button" class="secondary" data-viz="prev" aria-label="Предыдущее состояние" ${position===0?'disabled':''}>←</button><output>${position+1} / ${total}</output><button type="button" class="secondary" data-viz="next" aria-label="Следующее состояние" ${position>=total-1?'disabled':''}>→</button><button type="button" class="quiet" data-viz="reset">Сначала</button></div>`}
function visualContent(st){
 const m=st.model,p=st.position,head=`<div class="visual-heading"><strong>${esc(m.title)}</strong><span>Интерактивно</span></div>`;
 if(m.kind==='mux')return muxDiagramMarkup(m,st);
 if(m.kind==='bits'){
  const bitrow=(label,value,editable)=>`<div class="visual-bit-row"><span>${label}</span><div class="visual-bits">${Array.from({length:8},(_,i)=>{const shift=7-i,on=(value>>shift)&1;return editable?`<button type="button" data-viz="bit" data-row="${editable}" data-bit="${shift}" class="${on?'on':''}" aria-label="${label}, бит ${shift}: ${on}" aria-pressed="${!!on}">${on}</button>`:`<span class="${on?'on':''}">${on}</span>`}).join('')}</div></div>`;
  return head+`<p class="visual-hint">${m.example?'Иллюстративный байт. ':''}Нажми на бит входа или маски: результат пересчитывается.</p>`+bitrow('Вход',st.value,'value')+bitrow('Маска',st.mask,'mask')+bitrow('AND',st.value&st.mask,false)+`<p class="visual-readout" role="status">${st.value.toString(2).padStart(8,'0')} AND ${st.mask.toString(2).padStart(8,'0')} = ${(st.value&st.mask).toString(2).padStart(8,'0')}. 1 в маске сохраняет вход, 0 очищает.</p><button type="button" class="quiet" data-viz="reset">Вернуть условие</button>`;
 }
 if(m.kind==='radix'){
  const selected=m.items[p],sum=m.items.reduce((n,item)=>n+item.digit*item.weight,0);
  return head+`<div class="visual-places">${m.items.map((item,i)=>`<button type="button" data-viz="position" data-position="${i}" aria-pressed="${i===p}" class="${i===p?'current':''}"><b>${esc(item.char)}</b><span>${m.base}<sup>${item.exponent}</sup></span></button>`).join('')}</div><p class="visual-readout" role="status">${esc(selected.char)}${selected.digit>=10?' = '+selected.digit:''}: вес ${m.base}<sup>${selected.exponent}</sup> = ${QuestVisual.fmt(selected.weight)}. Вклад ${selected.digit} × ${QuestVisual.fmt(selected.weight)} = ${QuestVisual.fmt(selected.digit*selected.weight)}.</p><div class="visual-sum">${m.items.map((item,i)=>`<span class="${i===p?'current':''}">${QuestVisual.fmt(item.digit*item.weight)}</span>`).join(' + ')} = <b>${QuestVisual.fmt(sum)}</b></div>`+visualControls(p,m.items.length);
 }
 if(m.kind==='graph'){
  const f=m.frames[p],positions=Object.fromEntries(m.nodes.map((v,i)=>[v,{x:180+125*Math.cos(-Math.PI/2+2*Math.PI*i/m.nodes.length),y:130+95*Math.sin(-Math.PI/2+2*Math.PI*i/m.nodes.length)}]));
  const edges=m.edges.map(([a,b])=>{const u=positions[a],v=positions[b],hot=!m.bfs&&f.path.some((x,i)=>i&&((x===a&&f.path[i-1]===b)||(x===b&&f.path[i-1]===a)));return `<line x1="${u.x}" y1="${u.y}" x2="${v.x}" y2="${v.y}" class="${hot?'active-edge':''}"/>`}).join('');
  const nodes=m.nodes.map(v=>{const n=positions[v];return `<g class="${v===f.active?'active-node':f.seen.includes(v)?'visited-node':''}"><circle cx="${n.x}" cy="${n.y}" r="21"/><text x="${n.x}" y="${n.y+5}">${esc(v)}</text></g>`}).join('');
  return head+`<svg class="visual-graph" viewBox="0 0 360 260" role="img" aria-label="${esc('Текущая вершина: '+(f.active||'нет')+'; посещены: '+f.seen.join(', '))}">${edges}${nodes}</svg><div class="visual-memory"><span>${m.bfs?'Очередь · первый слева':'Стек · текущий справа'}<b>${esc(f.path.join(' → ')||'∅')}</b></span><span>Вывод<b>${esc(f.order.join(' → ')||'∅')}</b></span></div><p class="visual-readout" role="status">${esc(f.text)}</p>`+visualControls(p,m.frames.length);
 }
 if(m.kind==='lcs'){
  const f=m.frames[p];let grid='<span>∅</span><span>∅</span>'+[...m.b].map(c=>`<span>${esc(c)}</span>`).join('');
  for(let i=0;i<=m.a.length;i++){grid+=`<span>${esc(i?m.a[i-1]:'∅')}</span>`;for(let j=0;j<=m.b.length;j++){const revealed=i===0||j===0||((i-1)*m.b.length+j)<=p,active=i===f.i&&j===f.j,dependency=f.i&&f.j&&(f.same?i===f.i-1&&j===f.j-1:(i===f.i-1&&j===f.j)||(i===f.i&&j===f.j-1));grid+=`<button type="button" data-viz="cell" data-i="${i}" data-j="${j}" class="${active?'current':dependency?'dependency':''}" aria-label="Первые ${i} и ${j} букв${revealed?', длина '+m.d[i][j]:', ещё не вычислено'}">${revealed?m.d[i][j]:'·'}</button>`}}
  return head+`<div class="visual-grid-scroll"><div class="visual-lcs" style="grid-template-columns:repeat(${m.b.length+2}, minmax(30px,1fr))">${grid}</div></div><p class="visual-readout" role="status">d[${f.i},${f.j}]: ${esc(f.text)}</p>`+visualControls(p,m.frames.length);
 }
 if(m.kind==='markov'){
  const f=m.frames[p],t=st.target,percent=n=>QuestVisual.fmt(n*100),labels=['1','2','3'];
  return head+`<p class="visual-hint">Строка матрицы — откуда, столбец — куда. Нажми на состояние, чтобы увидеть его вклады.</p><div class="visual-probabilities">${labels.map((label,i)=>`<button type="button" data-viz="target" data-target="${i}" class="${i===t?'current':''}" aria-pressed="${i===t}"><span>В ${label}</span><b>${percent(f.distribution[i])}%</b><i style="--probability:${f.distribution[i]*100}%"></i></button>`).join('')}</div><p class="visual-readout" role="status">${p===0?`До переходов мы точно в ${m.from+1}: вероятность 1 (100%).`:`Шаг ${p}, в состояние ${t+1}: ${f.previous.map((v,i)=>`${QuestVisual.fmt(v)} × ${QuestVisual.fmt(m.matrix[i][t])}`).join(' + ')} = ${QuestVisual.fmt(f.distribution[t])}. Первый множитель — шанс оказаться в промежуточном состоянии, второй — переход из него в ${t+1}.`}</p><p class="visual-hint">Сумма вероятностей: ${QuestVisual.fmt(f.distribution.reduce((a,b)=>a+b,0))}. Требуется ${m.frames.length-1} перехода из ${m.from+1} в ${m.to+1}.</p>`+visualControls(p,m.frames.length);
 }
 if(m.kind==='popcount'){
  const count=Array.from({length:p},(_,i)=>(st.value>>i)&1).reduce((a,b)=>a+b,0),mask=p?1<<(p-1):0;
  return head+`<p class="visual-hint">Считаем справа налево: разряды 0…7. Вход можно менять нажатием.</p><div class="visual-bits">${Array.from({length:8},(_,i)=>{const shift=7-i,on=(st.value>>shift)&1;return `<button type="button" data-viz="bit" data-row="value" data-bit="${shift}" class="${shift<p?'scanned':''} ${shift===p-1?'current':''}" aria-label="Вход, бит ${shift}: ${on}" aria-pressed="${!!on}">${on}</button>`}).join('')}</div><p class="visual-readout" role="status">${p===0?'До цикла r=0. Ни один бит ещё не проверен.':`Итерация i=${p}: сдвиг i−1=${p-1}, маска ${mask.toString(2).padStart(8,'0')}. AND = ${(st.value&mask).toString(2).padStart(8,'0')}: ${(st.value&mask)?'ненулевой, прибавляем 1':'нулевой, счётчик не меняется'}. Проверено ${p} битов, r=${count}.`}</p>`+visualControls(p,9);
 }
 const row=m.rows[p],previous=p?m.rows[p-1]:null;
 return head+`<div class="visual-registers">${row.map((value,i)=>`<div class="${previous&&String(previous[i])!==String(value)?'changed':''}"><span>${esc(m.columns[i])}</span><b>${esc(value)}</b>${previous&&String(previous[i])!==String(value)?`<small>Было: ${esc(previous[i])}</small>`:''}</div>`).join('')}</div><p class="visual-readout" role="status">Состояние ${p+1} из ${m.rows.length}.${previous?' Выделены значения, изменившиеся с предыдущей строки.':' Начальная строка показанной трассировки.'} Порядок соответствует таблице выше.</p>`+visualControls(p,m.rows.length);
}
function visualPaint(root,focusSelector){
 const state=visualStates.get(root.dataset.visual);if(!state)return;
 if(state.model.kind==='mux')state.tableOpen=!!root.querySelector('.mux-table')?.open;
 root.innerHTML=visualContent(state);
 const table=root.previousElementSibling;if(state.model.kind==='trace'&&table?.classList.contains('explanation-table'))table.querySelectorAll('tbody tr').forEach((row,i)=>row.classList.toggle('visual-current-row',i===state.position));
 if(focusSelector)root.querySelector(focusSelector)?.focus({preventScroll:true});
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-viz]'),root=button?.closest('[data-visual]');if(!root||button.disabled)return;
 const st=visualStates.get(root.dataset.visual),m=st.model,action=button.dataset.viz,total=m.frames?.length||m.items?.length||m.rows?.length;
 if(action==='next')st.position=Math.min(total-1,st.position+1);
 if(action==='prev')st.position=Math.max(0,st.position-1);
 if(action==='reset'){st.position=0;st.value=m.value;st.mask=m.mask;st.target=m.to}
 if(action==='position')st.position=Number(button.dataset.position);
 if(action==='bit')st[button.dataset.row]^=1<<Number(button.dataset.bit);
 if(action==='cell'){const i=Number(button.dataset.i),j=Number(button.dataset.j);st.position=i&&j?(i-1)*m.b.length+j:0}
 if(action==='target')st.target=Number(button.dataset.target);
 if(action==='mux-bit')st.position^=button.dataset.input==='a'?2:1;
 if(action==='mux-pair')st.position=Number(button.dataset.position);
 const selector=action==='mux-bit'?`[data-viz="mux-bit"][data-input="${button.dataset.input}"]`:action==='mux-pair'?`[data-viz="mux-pair"][data-position="${button.dataset.position}"]`:action==='bit'?`[data-viz="bit"][data-row="${button.dataset.row}"][data-bit="${button.dataset.bit}"]`:action==='position'?`[data-position="${button.dataset.position}"]`:action==='cell'?`[data-i="${button.dataset.i}"][data-j="${button.dataset.j}"]`:`[data-viz="${action}"]:not(:disabled),[data-viz="reset"]`;
 visualPaint(root,selector);
});
document.addEventListener('keydown',event=>{
 const root=event.target.closest?.('[data-visual]');if(!root||event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;
 if(['ArrowRight','ArrowLeft','Home','End'].includes(event.key)){
  const st=visualStates.get(root.dataset.visual),m=st.model,total=m.frames?.length||m.items?.length||m.rows?.length;if(!total)return;
  event.preventDefault();event.stopPropagation();st.position=event.key==='Home'?0:event.key==='End'?total-1:Math.max(0,Math.min(total-1,st.position+(event.key==='ArrowRight'?1:-1)));visualPaint(root,'[data-viz="reset"]');
 }
});
