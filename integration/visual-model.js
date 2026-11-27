/* Read-only teaching models. Never consume assessment RNG or alter saved state. */
(()=>{
 'use strict';
 const number=s=>Number(String(s).replace(',','.'));
 const fmt=n=>Number(n.toFixed(6)).toString().replace('.',',');
 function graph(edges,start,bfs=false){
  const nodes=[...new Set(edges.flat().map(String))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})),adj=v=>edges.flatMap(([a,b])=>String(a)===v?[String(b)]:String(b)===v?[String(a)]:[]).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  const seen=new Set(),order=[],frames=[{active:null,seen:[],path:[],order:[],text:'Начало: ни одна вершина ещё не посещена.'}];
  const frame=(active,path,text)=>frames.push({active,seen:[...seen],path:[...path],order:[...order],text});
  if(bfs){const queue=[String(start)];seen.add(String(start));frame(null,queue,'Начальную вершину отмечаем и ставим в очередь. Слева — следующая на извлечение.');while(queue.length){const v=queue.shift();order.push(v);const added=[];for(const n of adj(v))if(!seen.has(n)){seen.add(n);queue.push(n);added.push(n)}frame(v,queue,`Извлекли ${v}. Новые соседи: ${added.join(', ')||'нет'}. Очередь: ${queue.join(' → ')||'пуста'}.`)}}
  else{const path=[];function visit(v){seen.add(v);order.push(v);path.push(v);frame(v,path,`Вход в ${v}: записываем её один раз. Соседи: ${adj(v).join(', ')}. Выбираем первого ещё не посещённого.`);for(const n of adj(v))if(!seen.has(n))visit(n);path.pop();frame(path.at(-1)||null,path,`Ветвь ${v} закончилась. ${path.length?'Возвращаемся в '+path.at(-1)+' и продолжаем его список соседей.':'Стек пуст: обход окончен.'} Повторного вывода нет.`)}visit(String(start))}
  return{kind:'graph',title:bfs?'BFS · очередь':'DFS · стек вызовов',nodes,edges:edges.map(e=>e.map(String)),bfs,frames};
 }
 function radix(repr,base){if(!repr)return null;const [whole,fraction='']=repr.split('.'),chars=[...whole,...fraction];if(chars.some(c=>parseInt(c,base)>=base||!Number.isFinite(parseInt(c,base))))return null;return{kind:'radix',title:'Разряды и их вклад',base,repr,items:chars.map((char,i)=>{const exponent=whole.length-1-i;return{char,digit:parseInt(char,base),exponent,weight:base**exponent}})}}
 function lcs(a,b){const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));const frames=[{i:0,j:0,value:0,text:'Пустая строка не содержит общих букв: нулевая строка и столбец равны 0.'}];for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const same=a[i-1]===b[j-1];d[i][j]=same?1+d[i-1][j-1]:Math.max(d[i-1][j],d[i][j-1]);frames.push({i,j,value:d[i][j],same,text:same?`${a[i-1]} = ${b[j-1]}: берём общую букву. 1 + диагональ ${d[i-1][j-1]} = ${d[i][j]}.`:`${a[i-1]} ≠ ${b[j-1]}: пробуем пропуск с каждой стороны. max(сверху ${d[i-1][j]}, слева ${d[i][j-1]}) = ${d[i][j]}.`})}return{kind:'lcs',title:'LCS · заполнение таблицы',a,b,d,frames}}
 function markov(matrix,from,to,days){
  let distribution=[0,0,0];distribution[from]=1;const frames=[{distribution,previous:null}];
  for(let step=0;step<days;step++){const previous=distribution;distribution=[0,1,2].map(j=>previous.reduce((sum,p,i)=>sum+p*matrix[i][j],0));frames.push({distribution,previous})}
  return{kind:'markov',title:'Вероятности · переход за переходом',matrix,from,to,frames};
 }
 function fromTask(q,task){
  const id=q.id,original=task.kind==='original',prompt=task.prompt||'';
  if(id==='A-2024A-16'){
   const wiring=original?['B','¬B']:prompt.match(/MUX: S=A; I₀=(B|¬B|0|1); I₁=(B|¬B|0|1)\./)?.slice(1);
   if(!wiring)return null;
   const value=(wire,b)=>wire==='B'?b:wire==='¬B'?1-b:Number(wire);
   const frames=[0,1,2,3].map(i=>{const a=i>>1,b=i&1,inputs=wiring.map(w=>value(w,b));return{a,b,inputs,selected:a,output:inputs[a]}});
   const candidates=original?['AND','NAND','OR','XOR'].map((gate,i)=>({gate,label:'abcd'[i]+')'})):task.choices.map((choice,i)=>({gate:choice.text,label:String(i+1)}));
   if(candidates.some(c=>!['AND','NAND','OR','NOR','XOR','XNOR'].includes(c.gate)))return null;
   return{kind:'mux',title:'Сигнал на схеме MUX',wiring,frames,candidates,labels:original?['X₁','X₂']:['A','B'],original};
  }
  // Exam completion tasks may use the same words for different code layouts.
  // Their authored trace is the source of truth; never reuse legacy parameters.
  if(task.format==='exam')return null;
  if(['A-2024S-1','A-2026S-2'].includes(id)){const base=id==='A-2024S-1'?16:8,m=prompt.match(/Переведи ([0-9A-F]+\.[0-9A-F]+)/);return radix(original?(base===16?'123.4':'1234.2'):m?.[1]||'',base)}
  if(id==='A-2025S-1'){const m=prompt.match(/байта ([01]{8})₂ сохрани (\d)/);if(original||m)return{kind:'bits',title:'AND · маска очистки',value:original?0b10110110:parseInt(m[1],2),mask:original?240:(255<<(8-Number(m[2])))&255,op:'AND',example:original}}
  if(id==='B-2024S-6'){const m=prompt.match(/byte = ([01]{8})/);if(original||m)return{kind:'popcount',title:'Маска · считаем единицы',value:original?0b11001011:parseInt(m[1],2),frames:Array.from({length:9},(_,i)=>i)}}
  if(id==='A-2025S-6'){const edges=[...prompt.matchAll(/([A-Z])–([A-Z])/g)].map(m=>[m[1],m[2]]);if(edges.length)return graph(edges,'A')}
  if(['B-2024A-9','B-2025A-9'].includes(id)){
   const bfs=id==='B-2025A-9';
   if(original)return graph([[1,2],[1,4],[2,3],[2,5],[5,4]],1,bfs);
   const lines=prompt.split('\n').filter(s=>/^[01](?: [01]){5}$/.test(s));if(lines.length===6){const rows=lines.map(s=>s.split(' ').map(Number)),edges=[];for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)if(rows[i][j])edges.push([i+1,j+1]);return graph(edges,1,bfs)}
  }
  if(id==='B-2024A-7'){const strings=[...prompt.matchAll(/«([^»]+)»/g)].map(m=>m[1]);if(original)return lcs('ABXDZ','ABCD');if(strings.length>=2&&strings[0].length<=10&&strings[1].length<=10)return lcs(strings[0],strings[1])}
  if(id==='B-2024A-15'){
   if(original)return markov([[.3,.4,.3],[.2,.7,.1],[.25,.5,.25]],1,0,3);
   const rows=[...prompt.matchAll(/\{([^}]+)\}/g)].map(m=>m[1].split(';').map(v=>number(v.trim()))),m=prompt.match(/из состояния (\d) в (\d) ровно за (\d) шага/);
   if(rows.length===3&&rows.every(r=>r.length===3)&&m)return markov(rows,Number(m[1])-1,Number(m[2])-1,Number(m[3]));
  }
  return null;
 }
 function model(q,task,step,index,steps){
  const specific=fromTask(q,task),anchor=steps.findIndex(s=>s.table);
  // MUX is pinned above the explanation so its wiring stays visible at every step.
  if(specific?.kind==='mux')return null;
  if(specific&&index===(anchor>=0?anchor:Math.min(2,steps.length-1)))return specific;
  if(step.table&&step.table.rows.length>1&&step.table.rows.length<=16)return{kind:'trace',title:'Проследить изменения',columns:step.table.columns,rows:step.table.rows,text:step.text};
  return null;
 }
 globalThis.QuestVisual={graph,radix,lcs,markov,fromTask,model,fmt,number};
})();
