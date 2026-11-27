/* Authored, bounded execution models. No eval, network, imported code or account writes. */
(()=>{
 'use strict';
 const registry=new Map(),clone=x=>structuredClone(x);
 const value=x=>x===undefined?'не задано':typeof x==='string'?JSON.stringify(x):JSON.stringify(x);
 function register(spec){
  if(registry.has(spec.id)||!spec.examples?.length||!spec.functions?.main)throw Error('Invalid trainer '+spec.id);
  registry.set(spec.id,spec);
 }
 function compile(spec){
  let line=0;const source=[],blocks=new WeakMap();
  function add(text,indent){source.push({line:++line,text:'  '.repeat(indent)+text});return line}
  function block(nodes,indent){for(const node of nodes){
   const record={line:add(node.text,indent)};blocks.set(node,record);
   if(node.op==='if'){block(node.then||[],indent+1);if(node.else?.length){record.other=add('else',indent);block(node.else,indent+1)}record.end=add('endif',indent)}
   if(node.op==='while'||node.op==='for'){block(node.body,indent+1);record.end=add(node.op==='while'?'endwhile':'endfor',indent)}
  }}
  const functions=new Map();for(const [name,fn] of Object.entries(spec.functions)){const start=add('○ '+name+'('+fn.params.join(', ')+')',0);functions.set(name,start);block(fn.body,1)}
  return{source,blocks,functions};
 }
 function run(spec,exampleIndex=0,{limit=2500}={}){
  const example=spec.examples[exampleIndex];if(!example)throw Error('Unknown example');
  const code=compile(spec),frames=[],stack=[];let ticks=0;
  const current=()=>stack.at(-1)?.vars||{};
  function frame(line,kind,why,before=current()){
   if(++ticks>limit)throw Error('Пример превышает безопасный предел шагов');
   frames.push({line,kind,why,before:clone(before),vars:clone(current()),stack:stack.map(s=>({name:s.name,vars:clone(s.vars)})),output:clone(output)});
  }
  const output=[];
  function inputs(node,vars){const names=node.reads||[];return names.map(k=>k+' = '+value(vars[k])).join('; ')}
  function execute(nodes){for(const node of nodes){const v=current(),n=code.blocks.get(node),before=clone(v);
   if(node.op==='set'){
    const result=node.value(v);if(node.index){const i=node.index(v);if(!Array.isArray(v[node.name])||!Number.isInteger(i)||i<1||i>v[node.name].length)throw Error('Array index out of range');v[node.name][i-1]=clone(result)}else v[node.name]=clone(result);
    const target=node.name+(node.index?'['+node.index(before)+']':'');
    frame(n.line,'set',(node.why?node.why(before,v):'Сначала считаем правую часть: '+(inputs(node,before)||'значение задано в строке')+'. '+(node.expr||node.text.split('←')[1]?.trim()||'Выражение')+' даёт '+value(result)+'. Записываем '+target+' = '+value(result)+'.')+' ← — запись, а не сравнение.',before);
   }else if(node.op==='if'){
    const yes=!!node.test(v);frame(n.line,'condition',(node.why?node.why(v,yes):'Подставляем '+inputs(node,v)+'. Условие '+(node.expr||node.text)+' — '+(yes?'true (истина)':'false (ложь)')+'.')+' '+(yes?'Выполняем ветку if.':'Ветку if пропускаем'+(node.else?.length?', выполняем else.':'.')),before);frames.at(-1).decision=yes;
    const result=execute(yes?node.then||[]:node.else||[]);if(result?.returned)return result;
   }else if(node.op==='while'){
    while(true){const yes=!!node.test(v);frame(n.line,'condition',(node.why?node.why(v,yes):'Проверка цикла: '+inputs(node,v)+'. '+(node.expr||node.text)+' — '+(yes?'true':'false'))+'. '+(yes?'Входим в тело цикла.':'Выходим: тело больше не выполняется.'));frames.at(-1).decision=yes;if(!yes)break;const result=execute(node.body);if(result?.returned)return result}
   }else if(node.op==='for'){
    const from=node.from(v),to=node.to(v),step=node.step?node.step(v):1;if(!Number.isInteger(from)||!Number.isInteger(to)||!Number.isInteger(step)||!step)throw Error('Invalid for');
    for(let i=from;step>0?i<=to:i>=to;i+=step){const old=clone(v);v[node.name]=i;frame(n.line,'loop',node.name+' = '+i+'. Границы '+from+'…'+to+' включены; шаг '+step+'. Выполняем тело цикла.',old);const result=execute(node.body);if(result?.returned)return result}
    frame(n.line,'condition','Все значения '+node.name+' в диапазоне '+from+'…'+to+' проверены. Цикл завершён.');
   }else if(node.op==='call'){
    const args=node.args.map(a=>a(v));frame(n.line,'call','Вызываем '+node.fn+'('+args.map(value).join(', ')+'). Текущий вызов ждёт результата; его переменные не меняются.');
    const result=invoke(node.fn,args);const old=clone(v);if(node.into)v[node.into]=clone(result);frame(n.line,'resume','Возвращаемся в '+stack.at(-1).name+'. '+(node.into?'Записываем результат '+value(result)+' в '+node.into+'.':'Вызов завершён.'),old);
   }else if(node.op==='output'){
    const result=node.value(v);output.push(clone(result));frame(n.line,'output','Выводим '+value(result)+'. Вывод сохраняется отдельно от переменных.',before);
   }else if(node.op==='return'){
    const result=node.value(v);frame(n.line,'return',(node.why?node.why(v):'Возвращаем '+value(result)+'. Этот вызов завершён; следующие строки в нём не выполняются.'),before);return{returned:true,value:clone(result)};
   }else throw Error('Unsupported authored instruction '+node.op);
  }}
  function invoke(name,args){const fn=spec.functions[name];if(!fn||stack.length>=40)throw Error('Invalid/deep call');const vars=Object.fromEntries(fn.params.map((p,i)=>[p,clone(args[i])]));stack.push({name,vars});frame(code.functions.get(name),'enter','Начинаем '+name+'. Входные значения: '+Object.entries(vars).map(([k,v])=>k+' = '+value(v)).join('; ')+'. Индексы массивов в этом коде начинаются с 1.');const result=execute(fn.body)?.value;stack.pop();return result}
  const result=invoke('main',example.args);return{source:code.source,frames,result,output,example};
 }
 globalThis.QuestTrace={registry,register,run,value};
})();
