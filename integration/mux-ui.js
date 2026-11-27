// The same wiring in the question and laboratory. Exploration is local only.
function muxGateValue(gate,a,b){
 const and=a&b,or=a|b,xor=a^b;
 return({AND:and,NAND:1-and,OR:or,NOR:1-or,XOR:xor,XNOR:1-xor})[gate];
}
function muxWire(d,value,active=true){
 return `<path d="${d}" class="mux-wire ${value===null?'':value?'signal-one':'signal-zero'} ${active?'':'unselected'}"/>`;
}
function muxGateSymbol(gate){
 const neg=['NAND','NOR','XNOR'].includes(gate),and=['AND','NAND'].includes(gate),xor=['XOR','XNOR'].includes(gate);
 const body=and?'M 76 34 H 98 A 26 26 0 0 1 98 86 H 76 Z':'M 74 34 Q 110 32 128 60 Q 110 88 74 86 Q 92 60 74 34 Z';
 return `<path class="mux-component" d="${body}"/>${xor?'<path class="mux-component mux-open" d="M 66 34 Q 84 60 66 86"/>':''}${neg?'<circle class="mux-component" cx="136" cy="60" r="5"/>':''}`;
}
function muxCircuitSvg(m,f=null){
 const interactive=!!f,wireLabel=w=>w==='B'?m.labels[1]:w==='¬B'?'¬'+m.labels[1]:w;
 const wireValue=(w)=>!f?null:w==='B'?f.b:w==='¬B'?1-f.b:Number(w);
 const b=f?.b??null,out=f?.output??null;
 // One source splits into a direct wire and a branch through the NOT triangle.
 // Constants are separate inputs, not connected to B.
 const shared=m.wiring.every(w=>w==='B'||w==='¬B');
 const branches=(shared?muxWire('M 112 70 H 150',b):'')+m.wiring.map((w,i)=>{
  const y=70+i*80,val=wireValue(w),selected=!f||f.selected===i;
  if(w==='0'||w==='1')return `<text x="108" y="${y-12}" class="mux-label">${w} (константа)</text>${muxWire(`M 112 ${y} H 242`,val,selected)}`;
  let path=muxWire(`M ${shared?150:112} ${shared?70:y}${shared&&i?' V 150':''} H ${w==='¬B'?174:242}`,b,selected);
  if(w==='¬B')path+=`<path d="M 174 ${y-14} L 174 ${y+14} L 198 ${y} Z" class="mux-component"/><circle cx="203" cy="${y}" r="5" class="mux-component"/>${muxWire(`M 208 ${y} H 242`,val,selected)}<text x="174" y="${y+30}" class="mux-small">НЕ</text>${f?`<text x="153" y="${y-8}" class="mux-small">${b}</text><text x="215" y="${y-8}" class="mux-small">${val}</text>`:''}`;
  return path;
 }).join('');
 const leftSource=m.wiring.some(w=>w==='B'||w==='¬B');
 const inside=interactive?muxWire(`M 242 ${f.selected?150:70} L 316 109 H 349`,out,true):'';
 return `<svg class="mux-circuit" viewBox="0 0 450 244" role="img" aria-label="${esc(`MUX: S=${m.labels[0]}, I₀=${wireLabel(m.wiring[0])}, I₁=${wireLabel(m.wiring[1])}${f?`; ${m.labels[0]}=${f.a}, ${m.labels[1]}=${f.b}, выбран I${f.selected}, Y=${out}`:''}`)}">
  ${leftSource?`<text x="34" y="${m.wiring[0]==='0'||m.wiring[0]==='1'?156:76}" class="mux-label">${esc(m.labels[1])}${f?' = '+b:''}</text>`:''}
  ${branches}
  ${m.wiring.every(w=>w==='B'||w==='¬B')?'<circle cx="150" cy="70" r="4" class="mux-junction"/>':''}
  <path d="M 242 44 L 316 62 V 157 L 242 176 Z" class="mux-component mux-body"/>
  <text x="251" y="64" class="mux-small">I₀</text><text x="251" y="164" class="mux-small">I₁</text><text x="256" y="32" class="mux-label">MUX</text>
  ${inside}${muxWire('M 316 109 H 364',out)}
  <text x="374" y="115" class="mux-label">Y${f?' = '+out:''}</text>
  ${muxWire('M 278 213 V 167',f?.a??null)}<text x="217" y="238" class="mux-label">S = ${esc(m.labels[0])}${f?' = '+f.a:''}</text>
  <text x="108" y="21" class="mux-small">I₀ = ${esc(wireLabel(m.wiring[0]))}${f?' = '+f.inputs[0]:''}</text>
  <text x="108" y="196" class="mux-small">I₁ = ${esc(wireLabel(m.wiring[1]))}${f?' = '+f.inputs[1]:''}</text>
 </svg>`;
}
function muxCandidateSvg(c,m,f=null){
 const out=f?muxGateValue(c.gate,f.a,f.b):null,neg=['NAND','NOR','XNOR'].includes(c.gate),xor=['XOR','XNOR'].includes(c.gate),and=['AND','NAND'].includes(c.gate);
 return `<svg viewBox="0 0 204 122" role="img" aria-label="${esc(c.label+' '+c.gate+(f?', выход '+out:''))}">
  <text x="6" y="48" class="mux-small">${esc(m.labels[0])}${f?'='+f.a:''}</text><text x="6" y="83" class="mux-small">${esc(m.labels[1])}${f?'='+f.b:''}</text>
  ${muxWire(`M 45 44 H ${and?76:xor?75:81}`,f?.a??null)}${muxWire(`M 45 76 H ${and?76:xor?75:81}`,f?.b??null)}${muxGateSymbol(c.gate)}${muxWire(`M ${neg?141:and?124:128} 60 H 168`,out)}
  <text x="173" y="66" class="mux-small">Y${f?'='+out:''}</text>
 </svg>`;
}
function muxDiagramMarkup(m,st=null){
 const f=st?m.frames[st.position]:null;
 const candidates=`<div class="mux-candidates">${m.candidates.map(c=>`<figure><figcaption>${esc(c.label)} ${esc(c.gate)}</figcaption>${muxCandidateSvg(c,m,f)}${f?`<p class="mux-match ${muxGateValue(c.gate,f.a,f.b)===f.output?'same':'different'}">${muxGateValue(c.gate,f.a,f.b)===f.output?'Совпадает':'Не совпадает'} при ${f.a}${f.b}</p>`:''}</figure>`).join('')}</div>`;
 if(!f)return `<section class="mux-static" aria-label="Схемы из условия">${muxCircuitSvg(m)}${candidates}</section>`;
 const wire=m.wiring[f.selected],value=wire==='B'?`${m.labels[1]}=${f.b}`:wire==='¬B'?`¬${m.labels[1]}=¬${f.b}=${1-f.b}`:`константа ${wire}`;
 const readout=`S=${m.labels[0]}=${f.a} → выбран I${f.selected} → ${value} → Y=${f.output}. Другая ветвь не подключена к выходу.`;
 return `<div class="visual-heading"><strong>Та же схема · путь сигнала</strong><span>Интерактивно</span></div>
  <div class="mux-inputs"><button type="button" data-viz="mux-bit" data-input="a" aria-label="Изменить ${esc(m.labels[0])}">${esc(m.labels[0])} = ${f.a}</button><button type="button" data-viz="mux-bit" data-input="b" aria-label="Изменить ${esc(m.labels[1])}">${esc(m.labels[1])} = ${f.b}</button><span>Нажми, чтобы сменить 0 ↔ 1</span></div>
  ${muxCircuitSvg(m,f)}<p class="mux-legend"><span class="signal-zero">0</span><span class="signal-one">1</span>приглушённый провод — не выбран</p>
  <div class="mux-pairs" role="group" aria-label="Пары входов">${m.frames.map((row,i)=>`<button type="button" data-viz="mux-pair" data-position="${i}" aria-pressed="${st.position===i}">${row.a}${row.b}</button>`).join('')}</div>
  <p class="visual-readout mux-readout" role="status">${esc(readout)}</p>${candidates}
  <details class="mux-table" ${st.tableOpen?'open':''}><summary>Сравнить все четыре строки</summary><div class="explanation-table mux-comparison" tabindex="0" role="region" aria-label="Сравнение всех схем на четырёх входах"><table><thead><tr><th>${esc(m.labels[0])}${esc(m.labels[1])}</th><th>MUX</th>${m.candidates.map(c=>`<th>${esc(c.label)} ${esc(c.gate)}</th>`).join('')}</tr></thead><tbody>${m.frames.map((row,i)=>`<tr class="${st.position===i?'visual-current-row':''}"><th scope="row">${row.a}${row.b}</th><td>${row.output}</td>${m.candidates.map(c=>{const val=muxGateValue(c.gate,row.a,row.b);return `<td class="${val===row.output?'same':'different'}">${val}${val===row.output?' ✓':' ≠'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div></details>
  <p class="mux-conclusion">Совпасть должны все четыре строки: ${m.candidates.filter(c=>m.frames.every(row=>muxGateValue(c.gate,row.a,row.b)===row.output)).map(c=>esc(c.label+' '+c.gate)).join(', ')}.</p>${visualControls(st.position,4)}`;
}
function muxQuestionDiagram(q,task){const m=QuestVisual.fromTask(q,task);return m?.kind==='mux'?muxDiagramMarkup(m):''}
function muxTeachingDiagram(q,task){
 const m=QuestVisual.fromTask(q,task);if(m?.kind!=='mux')return '';
 const key=q.id+':'+(task.signature||'original')+':mux',st=visualState(key,m);
 return `<section class="quest-visual mux-visual" data-visual="${esc(key)}" aria-label="Схема мультиплексора">${muxDiagramMarkup(m,st)}</section>`;
}
