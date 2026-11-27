/* Optional practice-only overlay. Load after lessons-z-b-exam-alg-early.js.
 * Nothing selects this route here: legacy and exam-v1 retain their identities.
 * Audit is an explicitly versioned, local schema, NOT the exam audit contract. */
(()=>{
 'use strict';
 const entries=QuestLessons.entries;
 const role={method:0,transfer:1,proof:2};
 const variant=c=>(((Number(c.seed)%3)+3)%3+(role[c.role]||0))%3;
 const list=a=>'{'+a.join(', ')+'}';
 const combo=a=>Array.isArray(a)?a.map((x,i)=>String.fromCharCode(65+i)+' = '+x).join('; '):String(a);
 const notation='Индексы массивов начинаются с 1; границы for включены. ← — присваивание, mod — остаток, ÷ — целое частное. При начальной границе за конечной цикл пуст. and/or/not — И/ИЛИ/НЕ. Сдвиги bit8 логические, выпавшие биты теряются.';
 function audit(c,mechanism,inputs,candidates,source='new-program'){
  return {schema:'itpec.practice.early.v1',origin:c.q.id,mode:variant(c),role:c.role,mechanism,inputs,candidates,source};
 }
 function attach(id,fn){
  const e=entries.get(id);
  if(!e||typeof e.examGenerate!=='function')throw Error('Early exam overlay must load first: '+id);
  if(e.practiceGenerate)throw Error('Duplicate early practice origin: '+id);
  e.practiceGenerate=fn;
 }
 function task(c,mechanism,title,prompt,code,candidates,teach,rows,rejections,inputs={}){
  const choices=candidates.map(combo);
  if(choices.length<4||new Set(choices).size!==choices.length)throw Error('Practice choice collision: '+c.q.id);
  if(rejections.length!==choices.length-1)throw Error('Practice counterexamples missing: '+c.q.id);
  return {title,prompt:prompt+'\n\n'+notation,code,answer:choices[0],wrong:choices.slice(1),format:'exam',
   steps:[
    {title:'Что восстанавливаем',text:teach[0]},
    {title:'Состояние и смысл символов',text:teach[1]},
    {title:'Вывод пропусков',text:teach[2]},
    {title:'Проверка на маленьком примере',text:teach[3],table:{columns:['Шаг / вход','Состояние / результат'],rows}},
    {title:'Границы и остановка',text:teach[4]},
    ...rejections.map((text,i)=>({title:'Проверка неверной комбинации '+(i+1),text:'«'+choices[i+1]+'»: '+text})),
    {title:'Итог',text:'Нужная комбинация: '+choices[0]+'. Проверяй смысл пропуска, а не знакомое место ответа.'}
   ],audit:audit(c,mechanism,inputs,candidates)};
 }

 // These ten exams already have three substantive solutions (different
 // operands, indexing, branch order, graph or operation schedule). Adapt only
 // the metadata, explicitly selecting every input used by our independent tests.
 const reusable={
  'B-2024S-2':['discount',['young','old','normal','cheap','member','inverse']],
  'B-2024S-3':['filter',['m','rem','lo','hi']],
  'B-2024S-4':['digits',['base','n']],
  'B-2024S-6':['popcount',['start','end','exp','byte']],
  'B-2024S-11':['selection',['ascending','data','reverseScan']],
  'B-2024A-2':['coupon',['digit','group','prod','quantity']],
  'B-2024A-8':['priority',['higher','ops']],
  'B-2024A-9':['dfs',['graph','start','descending']],
  'B-2025S-1':['leap',['branch']],
  'B-2025S-3':['gcdTrace',['x','y']]
 };
 for(const [id,[mechanism,keys]]of Object.entries(reusable)){
  const exam=entries.get(id)?.examGenerate;
  attach(id,c=>{
   const {audit:original,...raw}=exam(c),inputs={};
   for(const key of keys){
    if(!(key in original))throw Error('Exam adapter input missing: '+id+'/'+key);
    inputs[key]=original[key];
   }
   return {...raw,audit:audit(c,mechanism,inputs,original.options,'explicit-exam-adapter')};
  });
 }

 attach('B-2024S-1',c=>{
  const v=variant(c),lo=[42,55,63][v],hi=[76,84,91][v];
  const choices=v===0?[['≥','"P"','"F"'],['>','"P"','"F"'],['≥','"F"','"P"'],['=','"P"','"F"']]:v===1?[['<','"P"','"D"'],['≤','"P"','"D"'],['<','"D"','"P"'],['=','"P"','"D"']]:[[String(hi),String(lo),'"P"'],[String(lo),String(hi),'"P"'],[String(hi+1),String(lo),'"P"'],[String(hi),String(hi),'"P"']];
  const code=v===2?`○ character: grade(integer: score)\n  if (score ≥ ___A___)\n    return "D"\n  elseif (score ≥ ___B___)\n    return ___C___\n  else\n    return "F"\n  endif`:v===1?`○ character: grade(integer: score)\n  if (score ___A___ ${lo})\n    return "F"\n  elseif (score ___A___ ${hi})\n    return ___B___\n  else\n    return ___C___\n  endif`:`○ character: grade(integer: score)\n  if (score ___A___ ${hi})\n    return "D"\n  elseif (score ___A___ ${lo})\n    return ___B___\n  else\n    return ___C___\n  endif`;
  return task(c,'grade','Оценки: границы и первая истинная ветвь',`Для любого целого score=0…100 нужны F до ${lo}, P от ${lo} до ${hi-1}, D от ${hi}. Заполните A,B,C; одинаковая буква означает одинаковый пропуск.`,code,choices,[
   'Восстанавливаем программу для всех баллов, а не оценку одного ученика.',
   'В if/elseif выполняется первая истинная ветвь; return немедленно завершает функцию.',
   v===2?`Верхний порог ${hi} проверяется первым: он входит в D. Во второй ветви score уже меньше ${hi}, поэтому нижний порог ${lo} оставляет ровно диапазон P.`:v===1?'При движении от меньших баллов проверяем строгий верхний край диапазона. Равенство должно попасть в следующий диапазон.':'При движении от больших баллов проверяем включённый нижний край диапазона. После отказа верхней проверки остаются P и F.',
   `Соседи порогов отличают включённую границу от строгой: ${lo-1} ещё F, а ${lo} уже P.`,
   `Проверяем также ${hi-1} и ${hi}; ни один из трёх диапазонов не пропущен. Циклов нет.`
  ],[[lo-1,'F'],[lo,'P'],[hi-1,'P'],[hi,'D']],v===2?[
   `При score=${lo} первая ветвь вернёт D вместо P: нижний порог нельзя проверять как верхний.`,
   `При score=${hi} первая ветвь ложна и вернётся P вместо D: равенство верхнему порогу потеряно.`,
   `При score=${lo} обе проверки ложны, получится F вместо P: средний диапазон исчезает.`
  ]:[
   `При score=${v===1?lo:hi} строгий и включённый знаки дают разные результаты: нужна ${v===1?'P':'D'}.`,
   `При score=${lo} должен возвращаться P, а перестановка меток даст ${v===1?'D':'F'}.`,
   `При score=${v===1?lo+1:hi+1} знак равенства не охватывает весь диапазон, вернётся ${v===1?'D':'F'} вместо ${v===1?'P':'D'}.`
  ],{lo,hi});
 });

 attach('B-2024S-5',c=>{
  const v=variant(c),input=[7314,10859,86399][v];
  const choices=v===0?[
   ['modulus(division(input, 60), 60)','division(input, 3600)'],
   ['division(modulus(input, 60), 60)','division(input, 3600)'],
   ['division(input, 60)','division(input, 3600)'],
   ['modulus(division(input, 60), 60)','modulus(input, 3600)']
  ]:v===1?[
   ['division(input, 3600)','modulus(input, 60)'],
   ['division(input, 60)','modulus(input, 60)'],
   ['division(input, 3600)','division(input, 60)'],
   ['modulus(input, 3600)','modulus(input, 60)']
  ]:[
   ['division(input - hour × 3600, 60)','input - hour × 3600 - minute × 60'],
   ['division(input, 60)','input - hour × 3600 - minute × 60'],
   ['division(input - hour × 3600, 60)','input - minute × 60'],
   ['division(input - hour × 3600, 60)','input - hour × 3600 - minute']
  ];
  const body=v===0?'  second ← modulus(input, 60)\n  minute ← ___A___\n  hour ← ___B___':v===1?'  minute ← division(modulus(input, 3600), 60)\n  hour ← ___A___\n  second ← ___B___':'  hour ← division(input, 3600)\n  minute ← ___A___\n  second ← ___B___';
  return task(c,'time','Часы, минуты и оставшиеся секунды',`convert должен разложить любой input от 0 до 86399 секунд на hour,minute,second; последние два поля 0…59. division — целое деление, modulus — остаток. Заполните A,B. Пример input=${input}.`,`○ convert(integer: input)\n  integer: hour, minute, second\n${body}\n  output hour, minute, second`,choices,[
   'Заполняем поля времени в программе, а не выбираем только время примера.',
   'Один час содержит 3600 секунд, одна минута 60. Целое деление считает полные блоки, остаток сохраняет то, что не вошло в них.',
   v===2?'Сначала вычтем hour×3600. Из остатка целым делением получим minute. Затем вычтем ещё minute×60: останется second.':v===1?'Часы — полные блоки input÷3600. Секунды — остаток по 60; вычисленная выше minute уже не содержит полных часов.':'Полные минуты input÷60 берём по mod 60, чтобы убрать часы; hour=input÷3600.',
   'Например, 7314=2×3600+1×60+54. Восстановление суммы независимо проверяет все три поля.',
   'При 0 все поля нулевые; при 3599 ещё 0 часов, при 3600 уже 1 час и 0 минут. Циклов нет.'
  ],[[60,'0, 1, 0'],[3600,'1, 0, 0'],[7314,'2, 1, 54']],v===0?[
   'При input=60 остаток по 60 равен 0, и деление его на 60 даст minute=0 вместо 1.',
   'При input=3600 получит minute=60 вместо 0; это полные минуты, а не поле внутри часа.',
   'При input=3600 остаток по 3600 равен 0, но hour должен быть 1.'
  ]:v===1?[
   'При input=3600 деление на 60 даст hour=60 вместо 1.',
   'При input=60 деление на 60 даст second=1 вместо 0.',
   'При input=3600 остаток по 3600 даст hour=0 вместо 1.'
  ]:[
   'При input=3600 минут получится 60 вместо 0; вычитание полного часа необходимо.',
   'При input=3600 second=3600 вместо 0, потому что полные часы не удалены.',
   'При input=60 minute=1, но second=59 вместо 0: одна минута означает 60 секунд, не одну.'
  ],{input});
 });

 attach('B-2024S-7',c=>{
  const v=variant(c),first=v;
  const choices=v===0?[
   ['(n = 1) or (n = 2)','fibo(n - 1) + fibo(n - 2)'],
   ['n = 1','fibo(n - 1) + fibo(n - 2)'],
   ['(n = 1) or (n = 2)','fibo(n - 1) + 1'],
   ['n > 1','fibo(n - 1) + fibo(n - 2)']
  ]:v===1?[
   ['n','fibo(n - 1) + fibo(n - 2)'],
   ['n - 1','fibo(n - 1) + fibo(n - 2)'],
   ['n','fibo(n - 1) + 1'],
   ['n','fibo(n + 1) + fibo(n - 2)']
  ]:[['2','3'],['3','2'],['1','2'],['2','2']];
  const code=v===2?'○ integer: fibo(integer: n)\n  if (n = 1)\n    return ___A___\n  elseif (n = 2)\n    return ___B___\n  else\n    return fibo(n - 1) + fibo(n - 2)\n  endif':`○ integer: fibo(integer: n)\n  if (${v===0?'___A___':'n ≤ 2'})\n    return ${v===0?'n - 1':'___A___'}\n  else\n    return ___B___\n  endif`;
  const seq=[first,first+1];while(seq.length<7)seq.push(seq.at(-1)+seq.at(-2));
  return task(c,'fibonacci','Рекурсивная последовательность: база и сумма',`fibo(n) возвращает позицию n≥1 последовательности, начинающейся ${first}, ${first+1}. Каждый следующий элемент равен сумме двух предыдущих. Заполните A,B для всех n.`,code,choices,[
   'Тип вопроса — восстановить рекурсивную функцию. Исходная пара задаётся условием и меняет саму последовательность.',
   'n обозначает позицию от 1. Для двух первых позиций нужны готовые значения; на них рекурсии быть не должно.',
   v===2?'Две отдельные базовые ветви возвращают соответственно 2 и 3; общая ветвь уже складывает две предыдущие позиции.':v===1?'На позициях 1,2 требуются 1,2: формула n подходит только для базы. Дальше складываем fibo(n−1) и fibo(n−2).':'База включает обе позиции 1,2. Формула n−1 даёт 0,1; далее сумма двух рекурсивных вызовов.',
   `Третье значение ${first}+${first+1}=${seq[2]}; четвёртое ${first+1}+${seq[2]}=${seq[3]}.`,
   'Для n≥3 оба аргумента положительны и меньше n, поэтому достигают базы. Вызова позиции 0 не должно быть.'
  ],seq.map((x,i)=>[i+1,x]),v===0?[
   'При n=2 рекурсия вызовет fibo(0); одной базовой позиции недостаточно для шага n−2.',
   'При n=3 получится fibo(2)+1=2 вместо 1; постоянная 1 не заменяет второй предшественник.',
   'При n=1 условие ложно и вызовет fibo(0); аргументы уйдут ниже базы и функция не завершится.'
  ]:v===1?[
   'При n=1 вернёт 0 вместо заданного 1; изменена исходная последовательность.',
   'При n=4 вернёт 3+1=4 вместо 2+3=5; второй предшественник уже не равен 1.',
   'При n=3 вызывает fibo(4), затем fibo(5) и далее: первый аргумент растёт, остановки нет.'
  ]:[
   'При n=1 вернёт 3 вместо 2; исходные позиции перепутаны.',
   'При n=1 вернёт 1 вместо 2: это другая начальная пара и другая последовательность.',
   'При n=2 вернёт 2 вместо 3; дальше третья позиция тоже станет неверной: 4 вместо 5.'
  ],{first});
 });

 attach('B-2024S-8',c=>{
  const v=variant(c),max=5,initial=v===0?1:v===1?0:max;
  const good=v===0?['index > max','index + 1','index - 1']:v===1?['index = max','index + 1','index - 1']:['index < 1','index - 1','index + 1'];
  const choices=[good,[v===0?'index ≥ max':v===1?'index ≥ max - 1':'index ≤ 1',good[1],good[2]],[good[0],v===2?'index + 1':'index - 1',good[2]],[good[0],good[1],v===2?'index - 1':'index + 1']];
  const push=v===1?'    index ← ___B___\n    content[index] ← value':'    content[index] ← value\n    index ← ___B___';
  const pop=v===1?'    integer: value ← content[index]\n    index ← ___C___\n    return value':'    index ← ___C___\n    return content[index]';
  return task(c,'stack','Стек с заданным смыслом указателя',`content[1…${max}] хранит положительные числа. index — ${v===0?'следующая свободная ячейка, стек растёт к большим индексам':v===1?'последняя занятая ячейка, стек растёт к большим индексам':'следующая свободная ячейка, стек растёт от max к 1'}. Пустой index=${initial}. Заполните A,B,C; запрещены обращения вне массива.`,
   `global: integer[]: content ← {undefined, undefined, undefined, undefined, undefined}\nglobal: integer: max ← ${max}\nglobal: integer: index ← ${initial}\n○ boolean: full()\n  return ___A___\n○ boolean: empty()\n  return index = ${initial}\n○ boolean: push(integer: value)\n  if (not full())\n${push}\n    return true\n  endif\n  return false\n○ integer: pop()\n  if (not empty())\n${pop}\n  endif\n  return -1`,choices,[
    'Восстанавливаем полноту и движение указателя так, чтобы pop возвращал последний push.',
    v===2?'Записи идут в ячейки 5,4,3,2,1. index указывает на ещё свободную ячейку, не на вершину.':'Различаем занятую вершину и следующую свободную ячейку: порядок движения перед чтением зависит от этого смысла.',
    v===2?'После push свободный индекс уменьшается. Перед pop увеличиваем его на 1 и читаем последнюю занятую ячейку. После записи в 1 свободный index=0: стек полон.':v===1?'push сначала поднимает index, затем пишет. pop сначала читает, затем уменьшает. Полнота наступает при index=max.':'push пишет, затем поднимает index. pop сначала уменьшает, затем читает. Полнота наступает, когда index>max.',
    'После push(17), push(29) первым снимается 29, вторым 17, затем pop возвращает −1.',
    `После ${max} записей следующая запись отклоняется. После ${max} снятий index снова ${initial}; пустой pop массив не читает.`
   ],[['пустой',initial],['push(17)',initial+(v===2?-1:1)],['push(29)',initial+(v===2?-2:2)],['pop()',29]],[
    'После четырёх записей остаётся пятая свободная ячейка, но этот знак уже объявляет стек полным.',
    v===2?'После первого push index=6; следующая запись обращается к content[6] вне массива.':v===1?'Первый push переводит index в −1 и пишет за границей массива.':'После первого push index=0; следующая запись content[0] запрещена.',
    v===2?'После одного push index=4; pop понизит его до 3 и прочитает пустую ячейку вместо вершины content[5].':v===1?'После одного pop index=2 вместо 0; следующий pop читает пустую ячейку.':'После одного push index=2; pop поднимет его до 3 вместо возврата к content[1].'
   ],{max,initial});
 });

 attach('B-2024S-9',c=>{
  const v=variant(c),leftFirst=v!==1,free=v===2,good=[free?'sp > 1':'sp > 0',leftFirst?'v.right':'v.left',leftFirst?'v.left':'v.right'];
  const choices=[good,[free?'sp ≥ 1':'sp ≥ 0',good[1],good[2]],[good[0],good[2],good[1]],[good[0],good[1],good[1]]];
  const take=free?'    sp ← sp - 1\n    v ← stack[sp]':'    v ← stack[sp]\n    sp ← sp - 1';
  const put=x=>free?`      stack[sp] ← ___${x}___\n      sp ← sp + 1`:`      sp ← sp + 1\n      stack[sp] ← ___${x}___`;
  return task(c,'preorder','Preorder: стек и порядок поддеревьев',`У Node есть info,left,right; ребёнка может не быть. Нужно печатать корень, затем ${leftFirst?'левое и правое':'правое и левое'} поддеревья рекурсивно. root определён. stack[1…20] достаточен; sp обозначает ${free?'следующую свободную ячейку (1 при пустоте)':'занятую вершину (0 при пустоте)'}. Заполните A,B,C.`,
   `○ preorder(Node: root)\n  Node[]: stack ← {undefined, …, undefined} // 20 cells\n  Node: v\n  integer: sp ← ${free?2:1}\n  stack[1] ← root\n  while (___A___)\n${take}\n    output v.info\n    if (___B___ is not undefined)\n${put('B')}\n    endif\n    if (___C___ is not undefined)\n${put('C')}\n    endif\n  endwhile`,choices,[
    'Заполняем обход через стек; порядок посещения не надо подменять порядком помещения детей.',
    'Стек LIFO снимает последнего добавленного первым. В примере 10 имеет детей 20 и 30, а у 20 есть левый 40.',
    `${free?'При свободном sp сначала уменьшаем его и только потом читаем; непустота sp>1.':'При занятом sp читаем вершину и уменьшаем; непустота sp>0.'} Чтобы первым посетить ${leftFirst?'левого':'правого'}, его помещают вторым.`,
    `Получаем ${leftFirst?'10,20,40,30':'10,30,20,40'}: ребёнок проходит полностью до возврата к соседнему поддереву.`,
    'Узел-лист не добавляет детей. После последнего снятия стек пуст; следующая проверка запрещает чтение пустой ячейки.'
   ],[['снять корень',10],['следующий узел',leftFirst?20:30],['полный вывод',leftFirst?'10,20,40,30':'10,30,20,40']],[
    `На дереве из одного узла после его печати sp=${free?1:0}; неверная проверка ещё разрешает чтение пустого стека.`,
    `После корня верхним станет ${leftFirst?30:20}, а требуется ${leftFirst?20:30}: порядок push перепутан.`,
    `Дважды добавляется один ребёнок, а другой теряется: корень с детьми 20 и 30 не будет обработан правильно.`
   ],{leftFirst,free});
 });

 attach('B-2024S-10',c=>{
  const v=variant(c),choices=v===2?[['newNode','listHead'],['listHead','listHead'],['newNode','newNode'],['newNode','tmp']]:[[v===1?'tail':'listHead','tmp.next'],['newNode','tmp.next'],[v===1?'tail':'listHead','listHead'],[v===1?'tail':'listHead','listHead.next']];
  const scan=v===2?'    while (tmp.next is not listHead)\n      tmp ← tmp.next\n    endwhile\n    tmp.next ← ___A___\n    newNode.next ← ___B___':`    while (${v===1?'tmp':'tmp.next'} is not ___A___)\n      tmp ← ___B___\n    endwhile\n    tmp.next ← newNode\n    newNode.next ← listHead`;
  return task(c,'circular','Кольцевой список: поиск и сшивание хвоста',`Insert добавляет newItem в конец кольцевого списка, сохраняя каждый старый узел. Последний next указывает на listHead; пустая голова undefined. ${v===1?'tail заранее указывает на последний узел непустого кольца.':'Отдельной ссылки на хвост нет.'} Заполните A,B для пустого, одноузлового и длинного кольца.`,
   `global: ListElement: listHead${v===1?'\nglobal: ListElement: tail':''}\n○ Insert(integer: newItem)\n  ListElement: tmp, newNode\n  newNode ← ListElement(newItem)\n  if (listHead is undefined)\n    listHead ← newNode\n    newNode.next ← newNode${v===1?'\n    tail ← newNode':''}\n  else\n    tmp ← listHead\n${scan}${v===1?'\n    tail ← newNode':''}\n  endif`,choices,[
    'Восстанавливаем поиск последнего узла или две ссылки вставки. Кольцо должно вернуться к исходной голове.',
    'tmp — текущий старый узел, newNode — новый, ещё не достижимый из головы. next — ссылка на узел, не его значение.',
    v===2?'Когда tmp.next=head, tmp уже хвост. Его next направляем на newNode, а newNode.next на голову.':v===1?'Ищем tmp=tail, переходя tmp.next. Ссылка tail существует в исходном кольце.':'Хвост узнаём по tmp.next=listHead. Переход tmp.next движется от текущего узла, а не от головы.',
    'Для 11→28→36→11 вставка 47 меняет только 36.next=47 и 47.next=11: порядок 11,28,36,47.',
    'Пустой случай создаёт самокольцо; одноузловый случай не требует шага поиска. В непустом конечном кольце хвост обязательно достижим.'
   ],[['до','11→28→36→11'],['после','11→28→36→47→11']],v===2?[
    'Старый хвост остаётся направлен на голову; новый узел никогда не становится достижимым из списка.',
    'Новый узел указывает на себя: при обходе 11,28,36,47 далее повторяется 47, возврата к голове нет.',
    'На 11→28→36→11 новый узел указывает на 36: получается цикл 36↔47 вместо возврата к 11.'
   ]:[
    'newNode ещё не входит в старое кольцо; поиск его не встретит и не закончится.',
    'На 11→28→36→11 tmp постоянно сбрасывается на 11 и не достигает хвоста 36.',
    'На 11→28→36→11 listHead.next постоянно равен 28, поэтому tmp застревает на 28.'
   ],{});
 });

 attach('B-2024S-13',c=>{
  const v=variant(c),closeIndex=v===2?1:2,openIndex=3-closeIndex,pairs=v===2?[[')', '('],[']','['],['}','{']]:[['(',')'],['[',']'],['{','}']];
  const choices=v===1?[
   ['getClosing(c)','stack.isEmpty()'],['c','stack.isEmpty()'],['getClosing(c)','not stack.isEmpty()'],['getClosing(c)','true']
  ]:[['≠ c','stack.isEmpty()',`chars[${closeIndex}]`],['= c','stack.isEmpty()',`chars[${closeIndex}]`],['≠ c','not stack.isEmpty()',`chars[${closeIndex}]`],['≠ c','stack.isEmpty()',`chars[${openIndex}]`]];
  const code=`global: character[][]: brackets ← {${pairs.map(p=>list(p.map(x=>'"'+x+'"'))).join(', ')}}\n○ boolean: balanced(character[]: expr)\n  Stack: stack ← Stack()\n  character: c, top\n  for (c in expr)\n    if (isOpening(c))\n      stack.push(${v===1?'___A___':'c'})\n    else\n      if (stack.isEmpty())\n        return false\n      endif\n      top ← stack.pop()\n      if (${v===1?'top ≠ c':'getClosing(top) ___A___'})\n        return false\n      endif\n    endif\n  endfor\n  return ___B___\n○ boolean: isOpening(character: c)\n  character[]: chars\n  for (chars in brackets)\n    if (chars[${openIndex}] = c)\n      return true\n    endif\n  endfor\n  return false\n○ character: getClosing(character: c)\n  character[]: chars\n  for (chars in brackets)\n    if (chars[${openIndex}] = c)\n      return ${v===1?`chars[${closeIndex}]`:'___C___'}\n    endif\n  endfor\n  return undefined`;
  return task(c,'brackets','Скобки: что хранит стек',`balanced должна принять ровно правильно вложенные и полностью закрытые строки из (),[],{}. В таблице открывающие находятся в столбце ${openIndex}, закрывающие в ${closeIndex}. Стек хранит ${v===1?'ожидаемые закрывающие':'незакрытые открывающие'}. Заполните пропуски программы.`,code,choices,[
   'Восстанавливаем проверку вложенности, а не только число открытий и закрытий.',
   'Закрывающая должна соответствовать последней открывающей. Пустой стек в конце означает, что ни одна пара не осталась незакрытой.',
   v===1?'При открытии кладём getClosing(c), то есть ожидаемый знак. При закрытии top сравнивается напрямую с c. Итог true только при пустом стеке.':`При закрытии находим getClosing(top); несовпадение с c даёт отказ. getClosing берёт столбец ${closeIndex}, а не ${openIndex}.`,
   v===1?'Для ([ ]) стек ожиданий меняется: ) затем )], затем ), затем пусто.':'Для ([]) стек открытий меняется: (, затем ([, затем (, затем пусто.',
   'Пустая строка верна. Закрытие при пустом стеке отвергается до pop; одиночная открывающая в конце даёт false.'
  ],[['(',v===1?')':'('],['[',v===1?')]':'(['],[']',v===1?')':'('],[')','∅']],v===1?[
   'Для () в стеке окажется (, а при закрытии ожидается ); правильная строка будет отвергнута.',
   'Строка ( оставляет ожидание ) в стеке, но неверное отрицание вернёт true; пустая строка вернёт false.',
   'Строка ( ни разу не закрывается; безусловное true после цикла ошибочно принимает её.'
  ]:[
   'На () ожидаемая ) совпала с c; знак = вызовет отказ именно для правильной пары.',
   'На строке ( стек непуст, но отрицание пустоты вернёт true. Пустая правильная строка даст false.',
   'На () helper вернёт открывающую ( вместо закрывающей ); правильная пара будет отвергнута.'
  ],{pairs,openIndex,closeIndex});
 });

 attach('B-2024A-3',c=>{
  const v=variant(c),data=[8,26,14,35,31,19];
  const choices=v===0?[
   ['array[i] > max1','max2 ← array[i]'],['array[i] > max2','max2 ← array[i]'],['array[i] > max1','max1 ← array[i]'],['array[i] < max1','max2 ← array[i]']
  ]:v===1?[
   ['array[i] > max2','array[i]'],['array[i] > max1','array[i]'],['array[i] > max2','max2'],['array[i] < max2','array[i]']
  ]:[
   ['max2 ← max1','max2 ← array[i]'],['max1 ← max2','max2 ← array[i]'],['max2 ← max1','max1 ← array[i]'],['max2 ← array[i]','max2 ← array[i]']
  ];
  const init=v===2?'  integer: max1, max2\n  if (array[1] > array[2])\n    max1 ← array[1]\n    max2 ← array[2]\n  else\n    max1 ← array[2]\n    max2 ← array[1]\n  endif':'  integer: max1 ← -∞\n  integer: max2 ← -∞';
  const body=v===1?'    if (___A___)\n      if (array[i] > max1)\n        max2 ← max1\n        max1 ← ___B___\n      else\n        max2 ← array[i]\n      endif\n    endif':`    if (${v===0?'___A___':'array[i] > max1'})\n      ${v===0?'max2 ← max1':'___A___'}\n      max1 ← array[i]\n    elseif (array[i] > max2)\n      ___B___\n    endif`;
  return task(c,'secondMax','Два лучших значения: сохранение прежнего чемпиона','Для любого array из не менее двух различных целых без повторов вернуть второй по величине элемент, включая отрицательные массивы. Заполните A,B. −∞ меньше всех целых.',
   `○ integer: secondMax(integer[]: array)\n${init}\n  integer: i\n  for (increase i from ${v===2?3:1} to the number of elements in array by 1)\n${body}\n  endfor\n  return max2`,choices,[
    'max1 — наибольшее, max2 — второе среди просмотренных. Новый максимум не должен уничтожить прежний.',
    v===2?'Первые два уже распределены по двум местам, поэтому цикл начинается с третьего.':v===1?'Сначала отсекаем числа, не улучшающие второе место; только потом решаем, побит ли чемпион.':'Начальное −∞ означает отсутствие кандидатов, а не настоящий элемент массива.',
    v===2?'При новом чемпионе сначала max2←max1, потом max1←array[i]. Если улучшено только второе место, меняем только max2.':v===1?'Внешний порог — max2. При побитом max1 переносим его в max2, а текущий array[i] становится новым max1.':'Первое сравнение идёт с max1; иначе при улучшении max2 записываем текущий элемент только туда.',
    'На 8,3,9 пары: (8,−∞), (8,3), (9,8). Прежний чемпион 8 становится вторым.',
    'После полного прохода оба места существуют. Для двух элементов и отрицательных чисел правило также работает.'
   ],[['8','max1=8, max2=−∞'],['3','max1=8, max2=3'],['9','max1=9, max2=8']],v===0?[
    'На 9,3 число 3 больше −∞ и ошибочно становится max1; max2=9 вместо второго 3.',
    'На 9,3 второй элемент перезапишет max1, оставляя max2=−∞ вместо 3.',
    'Ни один элемент не меньше −∞; max1 никогда не обновится, на 9,3 получится второе место 9 вместо 3.'
   ]:v===1?[
    'На 9,3 число 3 не побьёт max1, но должно заполнить max2. Оно отсеется и результат останется −∞.',
    'На 9,3 первый элемент присвоит max1=−∞; затем результат max2 также останется −∞ вместо 3.',
    'Ни один элемент не меньше −∞; внешняя ветвь не выполнится и max2 останется −∞.'
   ]:[
    'На 8,3,9 новый чемпион не перенесёт 8 во второе место; результат останется 3 вместо 8.',
    'На 9,1,5 число 5 должно улучшить только max2. Этот вариант перезапишет max1, а результат останется 1 вместо 5.',
    'На 8,3,9 оба места станут 9; второе место должно быть 8, а не повтор чемпиона.'
   ],{data});
 });

 attach('B-2024A-4',c=>{
  const v=variant(c),n=[180,252,198][v];
  const choices=v===0?[
   ['num mod i = 0','num > 1'],['num mod i ≠ 0','num > 1'],['num mod i = 0','num ≥ 1'],['num > 1','num mod i = 0']
  ]:v===1?[
   ['i','num ÷ i'],['num','num ÷ i'],['i','num mod i'],['i','num ÷ (i + 1)']
  ]:[
   ['num mod i = 0','i + 1'],['num mod i ≠ 0','i + 1'],['num mod i = 0','i - 1'],['num > 1','i + 1']
  ];
  const body=v===2?'    while (___A___)\n      output i\n      num ← num ÷ i\n      if (num > 1)\n        output "×"\n      endif\n    endwhile\n    i ← ___B___':`    if (${v===0?'___A___':'num mod i = 0'})\n      ${v===0?'num ← num ÷ i\n      output i':'output ___A___\n      num ← ___B___'}\n      if (${v===0?'___B___':'num > 1'})\n        output "×"\n      endif\n    else\n      i ← i + 1\n    endif`;
  return task(c,'factors','Простые множители с повторениями',`Для любого num>1 программа должна печатать простые множители по возрастанию с повторениями, через × без последнего разделителя. Заполните A,B. Пример num=${n}.`,
   `○ primeFactors(integer: num)\n  integer: i ← 2\n  while (${v===0?'___B___':'num > 1'})\n${body}\n  endwhile`,choices,[
    'Точное деление извлекает множитель, а не округлённое частное. Все повторения делителя должны быть извлечены.',
    'num хранит ещё не разложенный остаток числа. i — текущий делитель; при нулевом mod деление не теряет информацию.',
    v===2?'Внутренний цикл извлекает все повторения i; после него увеличиваем i на 1. Проверка num>1 убирает последний ×.':v===1?'Печатаем найденный i, а остаток num делим именно на i. Пока деление успешно, этот i не меняется.':'A проверяет нулевой остаток, B проверяет num>1 и для продолжения, и для разделителя.',
    'Для 12: 12÷2=6, 6÷2=3, затем 3÷3=1. Полная печать 2×2×3.',
    'Каждое успешное деление уменьшает num. Пробные i растут при отказе; простой остаток в конце разделится на самого себя.'
   ],[['12, i=2','2; остаток 6'],['6, i=2','2; остаток 3'],['3, i=3','3; остаток 1, конец']],v===0?[
    'Для 12 отказ от делимости на 2 доведёт i до 5; деление 12÷5 потеряет остаток и напечатает 5, которого в разложении нет.',
    'После остатка 1 печатается лишний × и цикл не заканчивается: никакой i≥2 не делит 1.',
    'Для 5 первая ветвь печатает 2 после округлённого 5÷2, хотя 2 не делит 5.'
   ]:v===1?[
    'Для 12 первая печать будет 12 вместо простого множителя 2.',
    'Для 12 остаток num mod 2 равен 0 вместо 6; цикл сразу закончится после одного 2.',
    'Для 12 после первого 2 остаток станет 12÷3=4 вместо 6; разложение потеряет множитель 3.'
   ]:[
    'Для 12 с i=2 внутренний цикл пропускается; затем ошибочно делит при ненулевом остатке. Точные множители теряются.',
    'Для 3 после отказа i=2 становится 1. Деление на 1 оставляет num=3: внутренний цикл никогда не закончится.',
    'Для 3 без проверки делимости сразу печатает 2, хотя 2 не делит 3.'
   ],{n});
 });

 attach('B-2024A-10',c=>{
  const v=variant(c),choices=v===0?[['prev.next'],['listHead.next'],['prev.next.next'],['prev']]:v===1?[['pos - 2'],['pos - 1'],['pos - 3'],['pos']]:[['pos - 1'],['pos'],['pos - 2'],['size']];
  const scan=v===2?'    for (increase i from 1 to ___A___ by 1)\n      if (i > 1)\n        prev ← prev.next\n      endif\n    endfor':v===1?'    i ← 0\n    while (i < ___A___)\n      prev ← prev.next\n      i ← i + 1\n    endwhile':'    for (increase i from 2 to pos - 1 by 1)\n      prev ← prev.next\n    endfor';
  const join=v===0?'    newNode.next ← prev.next\n    ___A___ ← newNode':'    newNode.next ← prev.next\n    prev.next ← newNode';
  return task(c,'insertList','Односвязный список: вставка без потери хвоста','addNode вставляет val в позицию pos=1…длина+1, сохраняя старые узлы. listHead может быть undefined; последний next=undefined. Заполните A. ListNode() создаёт узел с next=undefined.',
   `global: ListNode: listHead\n○ addNode(integer: pos, character: val)\n  ListNode: prev, newNode\n  integer: i, size ← the number of elements in the list\n  newNode ← ListNode()\n  newNode.val ← val\n  if (pos = 1)\n    newNode.next ← listHead\n    listHead ← newNode\n  else\n    prev ← listHead\n${scan}\n${join}\n  endif`,choices,[
    'Восстанавливаем вставку в произвольную позицию, а не только примерный список.',
    'prev должен попасть в позицию pos−1; newNode.next сохраняет весь старый хвост от позиции pos.',
    v===0?'После сохранения хвоста меняем именно поле prev.next. Изменение локального prev не меняет связей списка.':v===1?'От головы в позиции 1 до предшественника в позиции pos−1 нужно (pos−1)−1=pos−2 переходов. Счётчик i начинает с 0 и считает уже выполненные переходы.':'Цикл от 1 до pos−1 совершает переходы только при i>1: их pos−2. Ровно столько надо от головы до предшественника.',
    'Для A→B→C и pos=2 должны получиться A→X→B→C; для pos=4 — A→B→C→X.',
    'При pos=1 отдельная ветвь меняет голову. При pos=2 переходов нет. В конце разрешено сохранять undefined как старого преемника.'
   ],[['pos=1','X→A→B→C'],['pos=2','A→X→B→C'],['pos=4','A→B→C→X']],v===0?[
    'На A→B→C→D, pos=4 изменение listHead.next потеряет B и C из достижимого списка.',
    'На A→B→C, pos=2 присваивание B.next=X после X.next=B создаёт цикл B↔X.',
    'Локальная переменная prev меняется, но исходящая ссылка старого узла нет: X не достижим от головы.'
   ]:v===1?[
    'На A→B→C, pos=2 выполняется один переход вместо нуля: X будет вставлен после B вместо после A.',
    'На A→B→C, pos=3 выполняется ноль переходов вместо одного: X будет вставлен после A вместо после B.',
    'На A→B→C, pos=2 выполняется два перехода вместо нуля: X будет вставлен в конец вместо позиции 2.'
   ]:[
    'На A→B→C, pos=2 выполнится один лишний переход: X окажется после B вместо после A; в конце prev уйдёт в undefined.',
    'На A→B→C, pos=3 переходов не будет: X окажется после A вместо после B.',
    'На A→B→C, pos=2 граница длина=3 даёт два перехода: X окажется в конце, а не в позиции 2.'
   ],{});
 });

 attach('B-2024A-11',c=>{
  const v=variant(c),data=[8,3,7,1,5];
  const choices=v===0?[
   ['swap A[k] and A[k - 1]','k ← k - 1'],['A[k] ← A[k - 1]','k ← k - 1'],['swap A[i] and A[i - 1]','k ← k - 1'],['swap A[k] and A[k - 1]','k ← k + 1']
  ]:v===1?[
   ['A[k]','k - 1'],['key','k - 1'],['A[k + 1]','k - 1'],['A[k]','k + 1']
  ]:[
   ['A[k]','k + 1'],['key','k + 1'],['A[k - 1]','k + 1'],['A[k]','k - 1']
  ];
  const body=v===0?'  for (increase i from 2 to size by 1)\n    k ← i\n    while (k > 1)\n      if (A[k - 1] ≤ A[k])\n        exit the while block\n      endif\n      ___A___\n      ___B___\n    endwhile\n  endfor':v===1?'  for (increase i from 2 to size by 1)\n    key ← A[i]\n    k ← i - 1\n    while (k ≥ 1 and A[k] > key)\n      A[k + 1] ← ___A___\n      k ← ___B___\n    endwhile\n    A[k + 1] ← key\n  endfor':'  for (decrease i from size - 1 to 1 by 1)\n    key ← A[i]\n    k ← i + 1\n    while (k ≤ size and A[k] < key)\n      A[k - 1] ← ___A___\n      k ← ___B___\n    endwhile\n    A[k - 1] ← key\n  endfor';
  return task(c,'insertionSort','Insertion sort: обмен или свободное место','sort должна упорядочить любой массив целых по возрастанию, сохранив все повторы. Заполните A,B. and проверяется слева направо, правая часть не читается при ложной левой.',
   `○ sort(integer[]: A)\n  integer: size ← the number of elements in A\n  integer: i, k, key\n${body}\n  output A`,choices,[
    'Это сортировка вставками: добавляем один элемент в уже упорядоченную часть массива.',
    v===0?'k — текущая позиция двигающегося элемента, i — неподвижный край префикса. Обмен сохраняет оба значения.':'key сохраняет вставляемое значение. Сдвигаем соседей в свободное место, затем записываем key ровно один раз.',
    v===0?'При нарушении порядка меняем A[k] с A[k−1], затем уменьшаем k. Следующее сравнение относится к тому же элементу.':v===1?'Упорядочен префикс слева. Большой A[k] сдвигается вправо, k уменьшается; key в конце занимает A[k+1].':'Упорядочен суффикс справа. Малый A[k] сдвигается влево, k увеличивается; key в конце занимает A[k−1].',
    v===2?'На 3,1,2 суффикс 1,2 уже упорядочен. Сдвигаем 1 и 2 влево, key=3 ставим справа: 1,2,3.':'На 3,2,1 вторая вставка требует два шага влево; нельзя использовать неподвижный i вместо k.',
    'Проверка границы стоит перед чтением массива; пустой массив и один элемент не выполняют внешний цикл. Равные элементы не теряются.'
   ],[['до','3,2,1'],['первая вставка',v===2?'3,1,2':'2,3,1'],['итог','1,2,3']],v===0?[
    'На 7,2 копирование вместо обмена создаст 7,7 и потеряет 2.',
    'На 3,2,1 второй проход требует два разных соседних обмена; фиксированная пара i,i−1 вернёт 1 назад и оставит 2,3,1.',
    'На 7,2 после первого обмена k станет 3; следующий шаг прочитает A[3] за границей.'
   ]:v===1?[
    'На 7,2 запись key=2 на место A[2] не сохранит вытесняемую 7; итог 2,2.',
    'На 7,2 чтение A[k+1] копирует текущую 2 вместо 7; итог 2,2, число 7 потеряно.',
    'На 7,2 k растёт до 2, а запись key затем идёт в A[3] за границей массива.'
   ]:[
    'На 7,2 запись key=7 на место A[1] не сохранит 2; итог 7,7.',
    'На 7,2 чтение A[k−1] копирует 7 вместо 2; итог 7,7.',
    'На 7,2 k уменьшится до 1, затем key будет записан в A[0] за границей массива.'
   ],{data});
 });

 attach('B-2025S-2',c=>{
  const v=variant(c),n=[28,12,6][v];
  const choices=v===0?[
   ['n mod k = 0','sum ← sum + k'],['n mod k ≠ 0','sum ← sum + k'],['n mod k = 0','sum ← sum + 1'],['n mod k ≠ 0','sum ← sum + 1']
  ]:v===1?[
   ['n mod k ≠ 0','sum + k'],['n mod k = 0','sum + k'],['n mod k ≠ 0','sum + 1'],['n mod k ≠ 0','sum + n']
  ]:[
   ['n ÷ k','sum + partner'],['n mod k','sum + partner'],['n ÷ k','sum + k'],['n ÷ k','sum + partner + 1']
  ];
  const body=v===2?'  integer: k ← 1\n  integer: partner\n  while (k × k ≤ n)\n    if (n mod k = 0)\n      if (k < n)\n        sum ← sum + k\n      endif\n      partner ← ___A___\n      if (partner < n and partner ≠ k)\n        sum ← ___B___\n      endif\n    endif\n    k ← k + 1\n  endwhile':`  integer: k\n  for (${v===1?'decrease k from n ÷ 2 to 1':'increase k from 1 to n ÷ 2'} by 1)\n    if (${v===1?'not (___A___)':'___A___'})\n      ${v===1?'sum ← ___B___':'___B___'}\n    endif\n  endfor`;
  return task(c,'perfect','Совершенное число: собственные делители','isPerfect(n), n≥1, возвращает true ровно тогда, когда сумма положительных делителей, кроме самого n, равна n. Заполните A,B. Порядок и способ перечисления делителей задаются программой.',
   `○ boolean: isPerfect(integer: n)\n  integer: sum ← 0\n${body}\n  return sum = n`,choices,[
    'Суммируем значения собственных делителей, не их количество. Само n не входит в сумму.',
    v===2?'Если k делит n, парный делитель partner=n÷k. До квадратного корня встречаем каждую такую пару один раз.':'Нулевой остаток означает делитель. Для n≥2 любой собственный делитель не больше n÷2.',
    v===2?'К каждой паре добавляем k и partner, но исключаем n. При квадрате partner=k: вторую копию нельзя добавлять.':v===1?'В условии уже стоит not: внутрь вставляем проверку ненулевого остатка. Отрицание принимает ровно делители. Прибавляем k.':'Условие выбирает нулевой остаток, обновление прибавляет сам k.',
    'Для 6 собственные делители 1,2,3, сумма 6. Для 9 это 1,3, сумма 4; квадратный делитель 3 учитывается один раз.',
    'При n=1 сумма 0: false. В парном обходе k растёт, а условие k×k≤n ограничивает число шагов.'
   ],[[1,'сумма 0; false'],[6,'1+2+3=6; true'],[9,'1+3=4; false']],v===0?[
    'Для 6 все k=1,2,3 — делители, поэтому выбор неделителей даст сумму 0 вместо 6.',
    'Для 6 три приращения по 1 дадут 3 вместо 1+2+3=6.',
    'Для 6 нет неделителей до n÷2, поэтому получится 0, а не 6.'
   ]:v===1?[
    'Снаружи стоит not: отрицание равенства выберет неделители. Для 6 сумма станет 0.',
    'Для 6 счётчик делителей даст 3 вместо суммы 6.',
    'Для 6 три прибавления n дадут 18 вместо 6: прибавлять надо k.'
   ]:[
    'Для 6 на k=2 парный делитель должен быть 3, но остаток равен 0. Сумма станет 3 вместо 6.',
    'Для 6 вместо пары 2 и 3 прибавит 2 дважды: сумма 5 вместо 6.',
    'Для 6 к парному делителю 3 добавит лишнюю единицу: сумма 7 вместо 6.'
   ],{n});
 });

 attach('B-2025S-4',c=>{
  const v=variant(c),radix=v===1?3:2,input=v===1?120102:101101;
  const choices=v===2?[
   ['decimal × 2 + remainder','divisor ÷ 10'],['decimal × 10 + remainder','divisor ÷ 10'],['decimal + remainder','divisor ÷ 10'],['decimal × 2 + remainder','divisor mod 10']
  ]:[
   ['remainder × place',`${radix} × place`],[`${radix} × place`,`${radix} × place`],['n × place',`${radix} × place`],['remainder × place','10 × place']
  ];
  const body=v===2?'  integer: divisor ← 1\n  while (divisor × 10 ≤ number)\n    divisor ← divisor × 10\n  endwhile\n  while (divisor > 0)\n    remainder ← n ÷ divisor\n    n ← n mod divisor\n    decimal ← ___A___\n    divisor ← ___B___\n  endwhile':'  integer: place ← 1\n  while (n > 0)\n    remainder ← n mod 10\n    n ← n ÷ 10\n    decimal ← decimal + ___A___\n    place ← ___B___\n  endwhile';
  return task(c,'encoded','Основание записи: веса справа или сборка слева',`number — неотрицательное десятичное целое с цифрами 0…${radix-1}; его запись надо трактовать как число основания ${radix}. Заполните A,B в convert. Пример number=${input}. Основание хранения записи — 10, её числовой смысл — ${radix}.`,
   `○ integer: convert(integer: number)\n  integer: decimal ← 0\n  integer: n ← number\n  integer: remainder\n${body}\n  return decimal`,choices,[
    'Восстанавливаем преобразование для всех допустимых записей, не только вычисляем пример.',
    v===2?'divisor — десятичный вес самой левой ещё не прочитанной цифры. decimal — значение уже прочитанного префикса.':'place — вес текущего разряда в смысловом основании; remainder — снятая справа десятичная цифра.',
    v===2?'При добавлении цифры справа старое двоичное значение удваивается, затем прибавляется цифра. Чтобы перейти к следующей хранимой цифре, divisor делим на 10.':`Вклад цифры равен remainder×place. Каждый следующий вес умножается на ${radix}; удаляем хранимую цифру делением n на 10.`,
    v===2?'Для записи 101: префиксы 1→2→5. Нулевая средняя цифра всё равно удваивает предыдущий префикс.':`Запись 10: младшая цифра 0 даёт 0, старшая 1 имеет вес ${radix}, итог ${radix}.`,
    'Запись 0 даёт значение 0. При движении справа n уменьшается; слева divisor последовательно становится в 10 раз меньше, пока не достигнет 0.'
   ],v===2?[['1','1'],['10','2'],['101','5']]:[['1',1],['10',radix],['11',radix+1]],v===2?[
    'Запись 10 даст десятичное 10 вместо двоичного значения 2: масштаб старого префикса неверен.',
    'Запись 10 даст 1 вместо 2: нулевая цифра требует сдвига, даже если ничего не прибавляет.',
    'Для записи 10 после первой цифры divisor=10 mod 10=0; младшая цифра не обработана, итог 1 вместо 2.'
   ]:[
    `Для записи 1 прибавляет основание ${radix} вместо цифры 1.`,
    'Для записи 1 после снятия цифры n=0, поэтому вклад 0 вместо 1.',
    `Для записи 10 старший вес 10 вместо ${radix}: итог 10 вместо ${radix}.`
   ],{radix,input});
 });

 attach('B-2025S-6',c=>{
  const v=variant(c),choices=v===0?[
   ['>>','y ^ z'],['<<','y ^ z'],['>>','y | z'],['>>','y & z']
  ]:v===1?[
   ['y ^ (y >> shift)','shift × 2'],['y | (y >> shift)','shift × 2'],['y ^ (x >> shift)','shift × 2'],['y ^ (y >> shift)','shift + 2']
  ]:[
   ['parity ^ digit','(y << 1) | parity'],['parity | digit','(y << 1) | parity'],['parity ^ digit','(y >> 1) | parity'],['parity ^ digit','(y << 1) | digit']
  ];
  const body=v===0?'  bit8: y ← x\n  bit8: z ← x\n  while (z ≠ 00000000)\n    z ← z ___A___ 1\n    y ← ___B___\n  endwhile':v===1?'  bit8: y ← x\n  integer: shift ← 1\n  while (shift < 8)\n    y ← ___A___\n    shift ← ___B___\n  endwhile':'  bit8: y ← 00000000\n  integer: parity ← 0\n  integer: digit, i\n  for (decrease i from 7 to 0 by 1)\n    digit ← (x >> i) & 00000001\n    parity ← ___A___\n    y ← ___B___\n  endfor';
  return task(c,'gray','Код Грея: накопление чётности',`GrayBiCon принимает любой восьмибитный код Грея x. Каждый двоичный бит равен XOR всех битов Грея от старшего до этой позиции. &,|,^ — побитовые AND,OR,XOR. Заполните A,B.`,
   `○ bit8: GrayBiCon(bit8: x)\n${body}\n  return y`,choices,[
    'Восстанавливаем преобразование Грея в двоичный код. XOR вычисляет чётность: два одинаковых бита взаимно гасятся.',
    v===0?'y уже содержит исходный x, z — его сдвигаемая копия.':v===1?'y сначала содержит один исходный бит на позицию. shift будет 1,2,4: удваиваем размер охваченного префикса.':'parity — XOR уже прочитанных старших битов; y — собранный двоичный префикс.',
    v===0?'Сдвиг вправо доставляет старшие биты к младшим. Через XOR добавляем каждую сдвинутую копию один раз.':v===1?'После шага 1 y=x XOR (x>>1). Шаг 2 добавляет копию этого y на две позиции: получаем вклады сдвигов 0,1,2,3. Шаг 4 добавляет сдвиги 4,5,6,7. Поэтому сдвиги удваиваются.':'Новый бит меняет parity через XOR. Добавляя полученную parity справа, сдвигаем y влево и соединяем через OR.',
    'Для x=00000011 двоичный результат 00000010: старшие нули, затем чётности 1 и 0.',
    v===0?'Правый сдвиг обнулит z не позднее восьми шагов.':v===1?'После shift=4 следующий shift=8 останавливает цикл.':'Ровно восемь проходов, от позиции 7 до 0. Каждая входная позиция прочитана один раз.'
   ],[['Грей 00000001','двоичный 00000001'],['Грей 00000010','двоичный 00000011'],['Грей 00000011','двоичный 00000010']],v===0?[
    'Для x=00000010 левые сдвиги накопят 11111110 вместо 00000011: вклад идёт в другую сторону.',
    'Для x=00000011 OR оставит 00000011, но XOR двух единиц младшего бита должен дать 0: ответ 00000010.',
    'Для x=00000001 последний AND с нулём уничтожит единицу: результат 0 вместо 1.'
   ]:v===1?[
    'Для x=00000011 OR оставляет 3 вместо 2: совпавшие единицы должны погаситься.',
    'Для x=00001000 после шага 2 получится 14 вместо 15: нужны также вклады ранее накопленного y, не только x.',
    'Для x=00000100 шаги 1,3,5,7 пропустят вклад сдвига 2: получится 6 вместо 7.'
   ]:[
    'Для x=00000011 OR сохраняет parity=1 при второй единице: получится 3 вместо 2.',
    'Для x=00000010 сдвиг вправо потеряет уже собранный префикс: получится 1 вместо 3.',
    'Для x=00000010 сборка входных digit вернёт исходное 2, а требуются чётности и результат 3.'
   ],{});
 });
})();
