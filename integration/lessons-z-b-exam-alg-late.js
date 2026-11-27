/* Parallel Subject B examinations. Legacy generate and authored guides stay intact. */
(()=>{
 'use strict';
 const entries=QuestLessons.entries;
 const roleIndex={method:0,transfer:1,proof:2};
 const variant=c=>((Number(c.seed)-1)%3+3+(roleIndex[c.role]||0))%3;
 const offset=c=>3*(roleIndex[c.role]||0)+3*(Math.floor((Number(c.seed)-1)/3)%5);
 const arr=a=>'{'+a.join(', ')+'}';
 const combo=p=>p.map((x,i)=>String.fromCharCode(65+i)+' = '+x).join('; ');
 const row=(text,columns,rows)=>({text,table:{columns,rows}});
 const attach=(id,fn)=>{if(!entries.has(id))throw Error('Missing original '+id);entries.get(id).examGenerate=fn;};
 function finish(c,kind,title,prompt,code,parts,bad,explain,input,extra={}){
  const answer=Array.isArray(parts)?combo(parts):String(parts);
  const candidates=[{text:answer,parts:Array.isArray(parts)?parts:null}];
  const wrong=bad.map(([p,reason])=>{
   const text=Array.isArray(p)?combo(p):String(p);
   candidates.push({text,parts:Array.isArray(p)?p:null});
   explain.push({title:'Проверяем неверную комбинацию',text:`«${text}»: ${reason}`});
   return text;
  });
  if(new Set([answer,...wrong]).size!==wrong.length+1||wrong.length<3||wrong.length>7)throw Error('Choices '+c.q.id);
  explain.push({title:'Итог',text:`Итак, ${answer}. Подставляем весь ответ: отдельная верная часть не спасает комбинацию с другой ошибочной частью.`});
  return{title,prompt,code,answer,wrong,format:'exam',steps:explain.map((s,i)=>typeof s==='string'?{title:'Шаг '+(i+1),text:s}:{title:'Шаг '+(i+1),...s}),audit:{kind,variant:variant(c),role:c.role,input,candidates,...extra}};
 }
 const notation=' Индексы массивов начинаются с 1, если явно не сказано иначе. mod — остаток, ÷ — целое деление неотрицательных чисел; ← — присваивание, undefined — отсутствующая ссылка. Все границы for включены; пустой диапазон не выполняется.';
 const fill=' Выберите комбинацию для пропусков, которая выполняет указанную спецификацию на всех допустимых входах, а не только на примере.';

 attach('B-2025S-7',c=>{
  const t=variant(c),o=offset(c),a=Array.from({length:[9,12,15][t]},(_,i)=>2*i+3+o),idx=[0,8,14][t],target=t===1?a[idx]+1:a[idx];
  let low=1,high=a.length,calls=0,trace=[];
  while(low<=high){const mid=(low+high)>>1,x=a[mid-1];trace.push([low,high,mid,x,x===target?'return':x>target?'left, call':'right, call']);if(x===target)break;calls++;if(x>target)high=mid-1;else low=mid+1;}
  if(low>high)trace.push([low,high,'—','—','return −1']);
  return finish(c,'binary','Рекурсивный двоичный поиск: число сообщений',`arr = ${arr(a)}, target = ${target}. Вызов binarySearch(arr, target, 1, ${a.length}). Сколько раз будет выведено именно "call"? Первоначальный вызов сам по себе ничего не печатает.`+notation,
`○ integer: binarySearch(integer []: arr, integer: target, integer: low, integer: high)
  if (low > high)
    return −1
  endif
  integer: mid ← (low + high) ÷ 2
  if (arr[mid] > target)
    output "call"
    return binarySearch(arr, target, low, mid − 1)
  elseif (arr[mid] < target)
    output "call"
    return binarySearch(arr, target, mid + 1, high)
  else
    return mid
  endif`,String(calls),[[calls+1,'Считается только output, не первый вызов и не конечный return. Например, совпадение в середине сразу даёт 0 сообщений.'],[calls-1,`Последний переход тоже печатает: в трассе ${calls} строк с call, а не ${calls-1}.`],[calls+2,'Две проверки if/elseif не означают два сообщения: за один переход выполняется только одна ветвь.']],[
   'low и high ограничивают ещё возможные позиции; mid — средний индекс с округлением вниз. Здесь ищем число сообщений, не возвращаемый индекс.',
   `Первый mid = (1 + ${a.length}) ÷ 2 = ${(1+a.length)>>1}; сравниваем значение ${a[((1+a.length)>>1)-1]} с ${target}.`,
   'При несовпадении mid исключается вместе с невозможной половиной. Новый интервал короче, поэтому рекурсия заканчивается совпадением или low > high.',
   row('Полная трасса; call появляется только при переходе в дочерний вызов.',['low','high','mid','arr[mid]','действие'],trace),
   `Число переходов ${calls}. ${low>high?'При пустом интервале возврат −1 не печатает дополнительного сообщения.':'Успешный return тоже ничего не печатает.'}`
  ],{arr:a,target});
 });

 attach('B-2025S-8',c=>{
  const t=variant(c),text=['CAB','LEVEL','TOOLKIT'][t]+['','X','YZ'][roleIndex[c.role]||0],cap=text.length+2;
  return finish(c,'reverseStack','Разворот строки через стек',`reverse получает строку длиной от 0 до ${cap}. Перед каждым вызовом sp = 0; stack содержит только undefined. Вернуть все символы в обратном порядке без undefined и выхода за границы. Контрольный вход "${text}".`+fill+notation,
`global: character []: stack ← {${cap} undefined}
global: integer: sp ← 0
○ string: reverse(string: inputStr)
  string: outputStr ← ""
  for (increase i from 1 to length(inputStr) by 1)
    sp ← sp + 1
    stack[sp] ← inputStr[i]
  endfor
  while (sp ≠ ___A___)
    character: value
    ___B___
    append value to outputStr
  endwhile
  return outputStr`,['0','value ← stack[sp]; sp ← sp − 1'],[
   [['−1','value ← stack[sp]; sp ← sp − 1'],'Для строки "AB" sp идёт 2→1→0, но 0 ≠ −1: лишнее чтение stack[0] выходит за границы.'],
   [['0','sp ← sp − 1; value ← stack[sp]'],'Для "AB" первая операция оставляет sp=1 и возвращает A вместо B; следующая читает stack[0].'],
   [['0','value ← stack[sp]; sp ← sp + 1'],'Для "AB" после B sp становится 3: чтение undefined, затем переполнение; стек не уменьшается.']
  ],[
   'sp — число занятых ячеек и индекс верхнего символа; пустому стеку соответствует 0, не −1.',
   `После push всех ${text.length} символов sp=${text.length}; верхняя ячейка содержит ${text.at(-1)}.`,
   'A должен остановить цикл, когда занятых ячеек уже нет. Для пустого входа цикл вообще не должен начинаться.',
   'B сначала копирует верхний символ, потом уменьшает sp: освобождённый верх больше не относится к стеку.',
   row('Выталкивание символов; сумма оставшихся и снятых символов постоянна.',['sp до','value','sp после','строка после'],[...text].reverse().map((x,i)=>[text.length-i,x,text.length-i-1,[...text].reverse().slice(0,i+1).join('')])),
   `Получаем "${[...text].reverse().join('')}"; последний символ снят при sp=1, затем sp=0 и цикл окончен.`
  ],{text,capacity:cap});
 });

 attach('B-2025S-9',c=>{
  const t=variant(c),o=offset(c),cases=[[[5+o,2+o,null],[5+o,2+o,null]],[[5+o,2+o,null],[5+o,null,2+o]],[[5+o,2+o,8+o],[5+o,2+o,9+o]]],pair=cases[t];
  return finish(c,'sameTree','Равенство структуры и значений деревьев',`Узел хранит val, left и right; отсутствующий ребёнок равен undefined. isSameTree должен возвращать true только при одинаковых значениях и расположении детей. Дерево записано [корень, левый лист, правый лист], null означает отсутствие: p=${JSON.stringify(pair[0])}, q=${JSON.stringify(pair[1])}.`+fill+notation,
`○ boolean: isSameTree(TreeNode: p, TreeNode: q)
  if (p = undefined ___A___ q = undefined)
    return true
  endif
  if (p = undefined ___B___ q = undefined)
    return false
  endif
  if (p.val ≠ q.val)
    return false
  endif
  boolean: checkLeft ← isSameTree(p.left, q.left)
  boolean: checkRight ← isSameTree(p.right, q.right)
  return checkLeft ___C___ checkRight`,['and','or','and'],[
   [['or','or','and'],'p=undefined, q=лист 2: первая проверка с or ошибочно возвращает true, хотя структура разная.'],
   [['and','and','and'],'p=лист 2, q=undefined: обе проверки ложны и q.val читается у отсутствующего узла.'],
   [['and','or','or'],'Корни 5 равны, слева оба листа 2, справа листья 8 и 9: true or false даёт true, хотя правые значения различны.']
  ],[
   'and требует обе истины, or — хотя бы одну. undefined нужно проверять до чтения val.',
   'A: два отсутствующих дерева одинаковы. Ровно одно отсутствующее дерево не должно пройти этот тест.',
   'B: после первого if случай двух undefined уже исключён; or теперь ловит ровно один отсутствующий узел.',
   'C: одинаковыми должны быть обе пары поддеревьев, поэтому недостаточно совпадения одной стороны.',
   row('Разбираем данный пример после сравнения корней.',['пара','p','q','совпадает'],[['корень',pair[0][0],pair[1][0],true],['левый лист',pair[0][1]??'undefined',pair[1][1]??'undefined',pair[0][1]===pair[1][1]],['правый лист',pair[0][2]??'undefined',pair[1][2]??'undefined',pair[0][2]===pair[1][2]]]),
   `Итог примера ${JSON.stringify(pair[0])===JSON.stringify(pair[1])}. Рекурсия конечна: каждый вызов идёт к ребёнку, затем к undefined.`
  ],{pair});
 });

 attach('B-2025S-10',c=>{
  const t=variant(c),a=Array.from({length:t+2},(_,i)=>11+offset(c)+i*7);
  return finish(c,'deleteTail','Удаление хвоста двусвязного списка',`listHead указывает на первый узел; у узла поля data, prev, next. Начальный список ${a.join(' ↔ ')}, крайние ссылки undefined. deleteLast должен удалить только хвост; пустой список печатает "empty", один узел превращается в пустой.`+fill+notation,
`○ deleteLast()
  if (listHead = undefined)
    output "empty"
  else
    ListElement: current ← listHead
    while (___A___ ≠ undefined)
      current ← current.next
    endwhile
    if (current.prev ≠ undefined)
      ___B___ ← undefined
    else
      listHead ← undefined
    endif
  endif`,['current.next','current.prev.next'],[
   [['current.prev','current.prev.next'],'На списке 11↔18 стартовый current.prev=undefined: цикл не доходит до хвоста и список ошибочно очищается веткой else.'],
   [['current','current.prev.next'],'На одном узле current существует: цикл переходит к undefined; следующая итерация или чтение current.prev обращается к отсутствующему узлу.'],
   [['current.next','current.next'],'В хвосте current.next уже undefined. Повторное присваивание не отрезает хвост: ссылка предшественника остаётся.']
  ],[
   'current — ссылка на узел, current.next — ссылка вперёд, current.prev — назад. Сам узел и его ссылки не одно и то же.',
   'A проверяет наличие следующего узла: перейти можно только если следующая ссылка существует.',
   `На ${a.join(' ↔ ')} current проходит ${a.join(' → ')} и останавливается на ${a.at(-1)}.`,
   `B должен изменить next предшественника ${a.at(-2)}, иначе хвост остаётся достижимым от listHead.`,
   row('Ссылки возле хвоста.',['узел','next до','next после'],[[a.at(-2),a.at(-1),'undefined'],[a.at(-1),'undefined','не входит в список']]),
   `Результат ${a.slice(0,-1).join(' ↔ ')}. На одном узле prev отсутствует и очищается listHead; на пустом ничего не разыменовывается.`
  ],{values:a});
 });

 attach('B-2025S-11',c=>{
  const t=variant(c),m=[4,5,6][t],a=[[0,3,0,4,3,1],[5,1,1,0,5,2,1],[6,0,2,6,2,4,0]][t],freq=Array(m+1).fill(0);a.forEach(x=>freq[x]++);
  const descending=c.role==='proof',start=descending?m:0,end=descending?0:m,dir=descending?'decrease':'increase',step=descending?'−1':'1',shift=freq.slice(1).concat(freq[0]);
  return finish(c,'countVector','Частоты значений и выражение вывода',`Индексы arr и s начинаются с 0. arr=${arr(a)}, значения 0…${m}. Процедура должна напечатать элементы ${descending?'по убыванию':'по возрастанию'} с сохранением повторов. A — полный массив s после подсчёта только для показанного arr, в порядке индексов 0…${m}. B — выражение в output, которое должно обеспечивать правильную сортировку для любого непустого массива со значениями 0…${m}. Выберите комбинацию A и B; числовой массив A не обязан совпадать с частотами других входов.`+notation,
`○ sort(integer []: arr)
  integer []: s ← {${m+1} zeros}
  for (increase i from 0 to length(arr) − 1 by 1)
    s[arr[i]] ← s[arr[i]] + 1
  endfor
  for (${dir} i from ${start} to ${end} by ${step})
    if (s[i] > 0)
      for (increase j from 0 to s[i] − 1 by 1)
        output ___B___, ", "
      endfor
    endif
  endfor
  // s = ___A___`,[arr(freq),'i'],[
   [[arr(freq),'s[i]'],`При i=0 нужно печатать значение 0, а s[0]=${freq[0]} — число его появлений. Частота не является ключом.`],
   [[arr(freq),'j'],'Если ключ 3 встретился дважды, внутренний j=0,1: output j печатает 0,1 вместо 3,3.'],
   [[arr(shift),'i'],`A сдвинут: для ключа 0 нужен s[0]=${freq[0]}, а для ключа ${m} s[${m}]=${freq[m]}; индексы обозначают сами значения.`]
  ],[
   's[v] — сколько раз встретилось значение v, а не v-й элемент отсортированного массива. Здесь нулевая индексация нужна для ключа 0.',
   `Первый элемент ${a[0]} увеличивает s[${a[0]}] с 0 до 1; очередное повторение увеличивает ту же ячейку.`,
   row('Подсчёт всех ключей.',['ключ i','s[i]','выводимое значение'],freq.map((n,i)=>[i,n,n?Array(n).fill(i).join(', '):'ничего'])),
   `Сумма частот ${freq.join('+')}=${a.length}: ни один входной элемент не потерян.`,
   `Внешний i выбирает ключ, внутренний j только повторяет вывод s[i] раз. Направление внешнего цикла задаёт порядок ${descending?'убывания':'возрастания'}.`,
   `Ожидаемый вывод ${arr(a.slice().sort((x,y)=>descending?y-x:x-y))}; после вывода s не изменяется.`
  ],{arr:a,max:m,descending});
 });

 attach('B-2025A-1',c=>{
  const t=variant(c),a=[[7,4,9,6,3,8],[2,5,8,1,4,7,6],[9,2,3,10,5,4,7,8]][t].map(x=>x+2*offset(c)),k=[2,3,2][t],m=[5,7,7][t],back=c.role==='proof',start=back?m:k,bound=back?'i ≥ k':'i ≤ m',move=back?'i ← i − 1':'i ← i + 1',wrongMove=back?'i ← i + 1':'i ← i − 1',values=a.slice(k-1,m).filter(x=>x%2===0);
  return finish(c,'evenRange','Сумма чётных значений в диапазоне индексов',`array=${arr(a)}, k=${k}, m=${m}. Вернуть сумму чётных ЗНАЧЕНИЙ на позициях k…m включительно; 1 ≤ k < m ≤ length(array). Перебор ${back?'справа налево':'слева направо'}.`+fill+notation,
`○ integer: sum(integer []: array, integer: k, integer: m)
  integer: s ← 0
  integer: i ← ${back?'m':'k'}
  while (${bound})
    if (___A___)
      s ← s + array[i]
    endif
    ___B___
  endwhile
  return s`,['array[i] mod 2 = 0',move],[
   [['array[i] mod 2 ≠ 0',move],'На диапазоне значений {4,9} это складывает 9 вместо 4: выбраны нечётные значения.'],
   [['i mod 2 = 0',move],'На массиве {2,3}, k=1,m=2 выбирается позиция 2 со значением 3 вместо чётного значения 2 на позиции 1.'],
   [['array[i] mod 2 = 0',wrongMove],`После первого шага i=${start} изменяется от выхода из диапазона: следующий индекс ${back?start+1:start-1} может выйти за массив, а цикл не завершится корректно.`]
  ],[
   'i — позиция, array[i] — значение; остаток по 2 проверяет именно значение. 0 и отрицательные чётные числа тоже чётные.',
   'A пропускает в накопитель только остаток 0. Знак ≠ выбирает противоположную группу.',
   `B изменяет индекс на ${back?'−1':'1'} при каждой итерации, даже если значение нечётное.`,
   row('Включённый диапазон.',['i','array[i]','добавляем'],a.slice(k-1,m).map((x,i)=>[k+i,x,x%2===0?x:0])),
   `Слагаемые ${arr(values)} дают ${values.reduce((s,x)=>s+x,0)}; порядок их сложения не меняет сумму.`,
   `Последняя обработанная позиция ${back?k:m}, затем i=${back?k-1:m+1} и while ложен. Нельзя пропустить границы.`
  ],{arr:a,k,m,back});
 });

 attach('B-2025A-2',c=>{
  const t=variant(c),a=[[2,7,2,7,2,9],[8,3,3,8,3,5,3],[4,6,4,6,4,6]][t].map(x=>x+offset(c));
  const counts=a.map((x,i)=>a.slice(i).filter(y=>y===x).length);let mc=1,mode=a[0];counts.forEach((n,i)=>{if(n>mc){mc=n;mode=a[i];}});
  return finish(c,'mode','Мода через подсчёт в суффиксе',`arr=${arr(a)}. Вернуть самое частое значение; при равенстве частот выбрать то, которое впервые встретилось раньше. Массив непустой. Каждый i считает совпадения в суффиксе, включая arr[i].`+fill+notation,
`○ integer: findMode(integer []: arr)
  integer: n ← length(arr)
  integer: m ← arr[1]
  integer: m_c ← 1
  for (increase i from 1 to n − 1 by 1)
    integer: c ← 1
    for (increase j from i + 1 to n by 1)
      if (___A___)
        c ← c + 1
      endif
    endfor
    if (___B___)
      m_c ← c
      m ← arr[i]
    endif
  endfor
  return m`,['arr[i] = arr[j]','m_c < c'],[
   [['m = arr[j]','m_c < c'],'Для {9,2,2,2} при i=2 нужно считать двойки, но m=9; счёт останется 1 и мода 2 не будет найдена.'],
   [['arr[i] = arr[j]','m < arr[i]'],'Для {9,2,2,2} большое значение 9 сохранится, хотя частота 2 равна 3; сравниваются значения вместо частот.'],
   [['arr[i] = arr[j]','m_c ≤ c'],'Для {2,7,2,7} сначала частота 2 равна 2, затем частота 7 тоже 2: ≤ заменит моду на 7 вопреки правилу первого появления.']
  ],[
   'm — значение текущей моды; m_c — его рекордная частота, c — частота кандидата arr[i] в оставшемся суффиксе.',
   'A сравнивает кандидата с каждым более поздним значением. Начальная c=1 уже учитывает самого кандидата.',
   'B принимает только строго больший рекорд. Частота последующих появлений того же значения уменьшается, поэтому его первый суффикс даёт полную частоту.',
   row('Частоты кандидатов; последний элемент имеет частоту 1 и не улучшит рекорд.',['i','arr[i]','c'],a.slice(0,-1).map((x,i)=>[i+1,x,counts[i]])),
   `Максимальная частота ${mc}, первое достигающее её значение ${mode}. При одинаковых рекордах старое m сохраняется.`,
   'Для одного элемента оба for пусты: m=arr[1] уже правильно. Все циклы имеют конечные границы.'
  ],{arr:a});
 });

 attach('B-2025A-3',c=>{
  const t=variant(c),a=[[6,2,3,7],[4,1,6,2,3],[3,5,2,4,1,8]][t],target=[12,5,13][t]+(c.role==='proof'?1:0);let found=null,trace=[];
  outer:for(let s=0;s<a.length;s++){let sum=0;for(let e=s;e<a.length;e++){sum+=a[e];trace.push([s+1,e+1,sum]);if(sum===target){found=[s+1,e+1];break outer;}if(sum>target)break;}}
  return finish(c,'subarray','Поиск непрерывного отрезка положительного массива',`arr=${arr(a)}, targetSum=${target}. Для любого массива положительных целых вернуть первую пару start,end при переборе start слева направо и end слева направо; если пары нет, напечатать "No subarray found". Все слагаемые строго >0.`+fill+notation,
`○ subArraySum(integer []: arr, integer: targetSum)
  integer: N ← length(arr)
  for (increase start from 1 to N by 1)
    integer: sum ← 0
    for (increase end from start to ___A___ by 1) // α
      sum ← ___B___
      if (sum = targetSum)
        output start, end
        return
      elseif (sum > targetSum)
        exit the for block marked α
      endif
    endfor
  endfor
  output "No subarray found"`,['N','sum + arr[end]'],[
   [['N − 1','sum + arr[end]'],'На {2,3,7} с целью 10 единственный подходящий отрезок 2…3 заканчивается в N; граница N−1 его исключает.'],
   [['N','arr[end]'],'На {2,3,7} с целью 10 нужны 3+7, но сумма заменяется на 7: предыдущая часть забыта.'],
   [['N','sum + arr[start]'],'На {2,3,7} с целью 10 при start=2 складываются 3+3 вместо 3+7: конец расширяется, а добавляется старый элемент.']
  ],[
   'start — начало отрезка, end — текущий включённый конец. Непрерывность означает брать все элементы между ними.',
   'A должен включать N: последний элемент может быть частью решения. Цель является суммой, не допустимым индексом.',
   'B добавляет новый arr[end] к сумме уже набранного отрезка. При новом start sum снова 0.',
   row('Реальный перебор до возврата либо исчерпания.',['start','end','sum'],trace),
   `На примере ${found?`первое совпадение ${found.join('…')}`:'совпадений нет'}. При превышении суммы дальнейшие положительные элементы только увеличили бы её.`,
   'Досрочный break применим именно к положительным элементам: для {8,−3} цель 5 нельзя отвергать уже после 8. Каждый индекс ограничен N.'
  ],{arr:a,target});
 });

 attach('B-2025A-4',c=>{
  const t=variant(c),base=[10,8,16][t],digits=[[4,0,7],[3,6,1,5],[10,2,0,11]][t],num=digits.reduce((s,x)=>s*base+x,0)+base*offset(c);let temp=num,rev=0,trace=[];
  while(temp){const rm=temp%base,before=rev;rev=rev*base+rm;trace.push([temp,rm,before,rev,Math.floor(temp/base)]);temp=Math.floor(temp/base);}
  return finish(c,'reverseDigits','Разворот цифр позиционного числа',`Основание записи base=${base}; num=${num} (значение дано в десятичной форме). Вернуть исходное значение и значение числа с цифрами в основании base в обратном порядке. num>0, последняя цифра в основании base не равна 0; переполнения нет.`+fill+notation,
`○ reverseDigits(integer: num)
  integer: base ← ${base}
  integer: rev ← 0
  integer: temp ← num
  while (___A___)
    integer: rm ← temp mod base
    rev ← ___B___
    temp ← ___C___
  endwhile
  output num, rev`,['temp > 0','rev × base + rm','temp ÷ base'],[
   [['num > 0','rev × base + rm','temp ÷ base'],'num не меняется: даже когда temp=0, num>0 остаётся истинным и цикл не завершается.'],
   [['temp > 0','rm × base + rev','temp ÷ base'],`Для цифр 123 в основании ${base}: после 3 и 2 будет 3×${base}+2×${base}=5×${base}, а надо 3×${base}+2; разрядный сдвиг применяется к накопленному rev.`],
   [['temp > 0','rev × base + rm','temp − rm'],`При temp=${base} последняя цифра 0, значит temp−rm=${base}: цикл застревает и не снимает разряд.`]
  ],[
   'temp — ещё не разобранная часть, rm — последняя цифра, rev — цифры, уже собранные в обратном порядке. num сохраняет исходное число.',
   `Разложение temp = (temp ÷ ${base})×${base} + temp mod ${base} отделяет один разряд.`,
   `B сдвигает все накопленные цифры на один разряд умножением на ${base}, затем добавляет rm справа.`,
   row('Все числа в таблице десятичные, разряды обрабатываются в указанном основании.',['temp до','rm','rev до','rev после','temp после'],trace),
   `C уменьшает положительный temp, пока он не станет 0. A проверяет именно изменяемый temp, не постоянный num.`,
   `Получится пара ${num}, ${rev}. Внутренние нулевые цифры сохраняют своё место благодаря умножению rev.`
  ],{num,base});
 });

 attach('B-2025A-5',c=>{
  const t=variant(c),n=[4,7,9][t]+(roleIndex[c.role]||0),first=[2,5,11][t],primes=[];for(let x=first;primes.length<n;x++){let ok=true;for(let d=2;d*d<=x;d++)if(x%d===0)ok=false;if(ok)primes.push(x);}
  return finish(c,'primes','Перечисление простых чисел с проверкой делителей',`Напечатать первые N=${n} простых чисел, не меньших start=${first}. Допустимы N≥1, start≥2. count — номер следующего выводимого простого. Пустой диапазон делителей для 2 и 3 не выполняется.`+fill+notation,
`○ printPrime(integer: N, integer: start)
  integer: count ← 1
  integer: number ← start
  while (count ≤ N)
    boolean: isPrime ← true
    for (increase i from 2 to floor(sqrt(number)) by 1)
      if (number mod i = 0)
        ___A___
        exit the for block
      endif
    endfor
    if (isPrime = true)
      output number
      ___B___
    endif
    number ← number + 1
  endwhile`,['isPrime ← false','count ← count + 1'],[
   [['isPrime ← true','count ← count + 1'],'При number=4 делитель 2 найден, но флаг остаётся true: составное 4 попадает в вывод.'],
   [['isPrime ← false','count ← count + 2'],'При N=2,start=2 после вывода 2 count=3: цикл заканчивается, напечатано одно число вместо двух.'],
   [['count ← count + 1','isPrime ← false'],'При N=1,start=2 число 2 печатается, но count остаётся 1. Затем печатается 3, нарушая количество ещё до проверки 4.']
  ],[
   'isPrime — предположение о текущем числе, count — сколько-е простое сейчас надо вывести. number увеличивается для каждого кандидата.',
   'A отменяет предположение при первом точном делителе. Составное число имеет делитель не больше своего квадратного корня.',
   'B увеличивает count ровно на 1 и только после вывода простого: не за проверку делителя и не за составное число.',
   row('Нужные простые и продвижение счётчика.',['number','count до','count после'],primes.map((x,i)=>[x,i+1,i+2])),
   `Проверка границы: 9 имеет делитель 3=sqrt(9); включённость верхней границы не позволяет принять 9 за простое.`,
   `Вывод ${arr(primes)}. После ${n}-го вывода count=${n+1}, условие count≤N ложно; промежуточные составные его не меняли.`
  ],{n,start:first});
 });

 attach('B-2025A-7',c=>{
  const a=Array.from({length:variant(c)+2},(_,i)=>10+offset(c)+i*4);
  return finish(c,'reverseList','Рекурсивный разворот односвязного списка',`Непустой конечный список ${a.join(' → ')} → undefined; у узла поля val,next. Вызов reverseList(head, undefined). Нужно вернуть новый первый узел, развернув каждую ссылку; циклов быть не должно.`+fill+notation,
`○ ListElement: reverseList(ListElement: head, ListElement: elm)
  ListElement: listHead
  if (head.next ≠ undefined)
    listHead ← reverseList(___A___, head)
  else
    listHead ← head
  endif
  head.next ← ___B___
  return listHead`,['head.next','elm'],[
   [['elm','elm'],'При первом вызове elm=undefined: рекурсивная функция пытается прочитать head.next у отсутствующего head.'],
   [['head.next','head'],'Для списка 10→14 последний узел 14 получает ссылку next на себя: возникает цикл вместо 14→10.'],
   [['head.next','elm.next'],'В первом вызове elm=undefined: после возврата elm.next недопустимо. Кроме того, нужна ссылка на предшественника, не на его старого ребёнка.']
  ],[
   'head — текущий узел исходного направления, elm — предшественник, который должен стать его новым next. listHead хранит один и тот же новый корень.',
   'A продвигается по старой head.next; второй параметр head запоминает предшественника до изменения ссылки.',
   `Спуск идёт ${a.join(' → ')}; на ${a.at(-1)} старый next=undefined, это база рекурсии и новый listHead.`,
   row('Переписываем ссылки при обратном выходе.',['head','elm','новый head.next'],a.slice().reverse().map((x,i)=>{const index=a.length-1-i;return[x,index?a[index-1]:'undefined',index?a[index-1]:'undefined'];})),
   'B ставит ссылку на elm. У старого первого узла elm=undefined: это обрывает последнюю ссылку и предотвращает цикл.',
   `Возвращается ${a.at(-1)}, цепочка ${a.slice().reverse().join(' → ')} → undefined. На одном узле спуска нет, next просто остаётся undefined.`
  ],{values:a});
 });

 attach('B-2025A-8',c=>{
  const capacity=variant(c)+3,values=[17,24,31].map(x=>x+offset(c));
  return finish(c,'stack','Стек целых: push и pop',`stck имеет ёмкость ${capacity}, tos=0 означает пустой стек; tos указывает на последний занятый элемент. push в полный стек не меняет состояние, pop из пустого возвращает undefined. Контроль: push(${values[0]}), push(${values[1]}), pop(), push(${values[2]}), pop(), pop().`+fill+notation,
`global: integer []: stck ← {${capacity} undefined}
global: integer: tos ← 0
○ push(integer: value)
  if (tos = ${capacity})
    output "Full"
  else
    ___A___
    stck[tos] ← value
  endif
○ integer: pop()
  if (tos < 1)
    return undefined
  endif
  integer: value
  ___B___
  return value`,['tos ← tos + 1','value ← stck[tos]; tos ← tos − 1'],[
   [['tos ← tos − 1','value ← stck[tos]; tos ← tos − 1'],'Из пустого стека tos=0: первый push делает −1 и пишет за массивом.'],
   [['tos ← tos + 1','tos ← tos − 1; value ← stck[tos]'],'После push(17),push(24) tos=2; pop уменьшает до 1 и берёт 17 вместо верхнего 24.'],
   [['tos ← tos + 1','value ← stck[tos]; tos ← tos + 1'],'После одного pop верх не удалён, tos растёт и последующее чтение использует незанятую ячейку.']
  ],[
   'tos одновременно число элементов и индекс вершины. Свободное место для push находится на позиции tos+1.',
   'A сначала сдвигает вершину вверх, затем код записывает значение. Проверка полноты выполнена до сдвига.',
   'B сначала копирует существующую вершину, затем уменьшает число элементов; читать надо до изменения tos.',
   row('Смешанная последовательность.',['операция','tos после','возврат'],[[`push(${values[0]})`,1,'—'],[`push(${values[1]})`,2,'—'],['pop()',1,values[1]],[`push(${values[2]})`,2,'—'],['pop()',1,values[2]],['pop()',0,values[0]]]),
   `Возвраты ${arr([values[1],values[2],values[0]])}: порядок последним вошёл — первым вышел. Освобождённая ячейка может хранить старое число, но уже не относится к стеку.`,
   `При tos=${capacity} push запрещён; при tos=0 pop не читает stck[0]. Операции либо меняют tos на 1, либо оставляют его на границе.`
  ],{capacity,values});
 });

 attach('B-2025A-9',c=>{
  const t=variant(c),edges=[[[1,2],[1,4],[2,3],[2,5],[4,5]],[[1,3],[1,5],[3,2],[5,4],[2,4]],[[1,2],[1,3],[2,4],[3,5],[4,6],[5,6]]][t],n=t===2?6:5,start=[1,3,4][roleIndex[c.role]||0],desc=c.role==='proof';
  const graph=Array.from({length:n},()=>Array(n).fill(0));edges.forEach(([a,b])=>{graph[a-1][b-1]=graph[b-1][a-1]=1;});
  const indices=Array.from({length:n},(_,i)=>i+1);if(desc)indices.reverse();const queue=[start],seen=new Set(queue),order=[],trace=[];
  while(queue.length){const v=queue.shift();order.push(v);for(const i of indices)if(graph[v-1][i-1]&&!seen.has(i)){queue.push(i);seen.add(i);}trace.push([v,arr(queue),arr([...seen])]);}
  const wrong1=order.slice();[wrong1[1],wrong1[2]]=[wrong1[2],wrong1[1]];const wrong2=[start,...order.slice(1).reverse()],wrong3=order.slice();[wrong3[n-1],wrong3[n-2]]=[wrong3[n-2],wrong3[n-1]];
  return finish(c,'bfs','Порядок BFS по матрице смежности',`Неориентированный граф: рёбра ${edges.map(e=>e.join('–')).join(', ')}; вершины 1…${n}. Queue — FIFO. Изначально visited содержит только false. Вызов traverse(${start}). Какова полная последовательность вывода? Соседи проверяются ${desc?'по убыванию':'по возрастанию'} номера.`+notation,
`global: integer [,]: graph ← {${graph.map(arr).join(',\n  ')}}
○ traverse(integer: k)
  Queue: queue ← Queue()
  boolean []: visited ← {${n} false}
  queue.enqueue(k)
  visited[k] ← true
  while (not queue.isEmpty())
    integer: v ← queue.dequeue()
    output v
    for (${desc?'decrease':'increase'} i from ${desc?n:1} to ${desc?1:n} by ${desc?'−1':'1'})
      if (graph[v,i] = 1 and visited[i] = false)
        queue.enqueue(i)
        visited[i] ← true
      endif
    endfor
  endwhile`,order.join(', '),[
   [wrong1.join(', '),`После ${start} FIFO выдаёт ${order[1]} раньше ${order[2]}; перестановка игнорирует порядок добавления соседей.`],
   [wrong2.join(', '),'Разворот остатка похож на использование стека вместо очереди. Уже первый извлечённый после старта не совпадает с началом FIFO.'],
   [wrong3.join(', '),`Последние два извлечения ${order[n-2]} затем ${order[n-1]} определены хвостом очереди; их нельзя менять местами после добавления.`]
  ],[
   'graph[v,i]=1 означает ребро. visited отмечается сразу при enqueue, чтобы общая вершина двух соседей не попадала в очередь дважды.',
   `Первым в пустую очередь помещается ${start}; пометка visited[${start}]=true не позволяет вернуть старт по обратному ребру.`,
   'На каждом шаге dequeue берёт самый старый элемент, а новых соседей добавляют только в конец.',
   row('Полная трасса очереди после обработки соседей.',['выведен v','очередь','помеченные'],trace),
   `Вывод ${order.join(', ')}. Все вершины связаны со стартом, поэтому их ${n} и каждая встречается один раз.`,
   'Очередь опустеет: число первых пометок ограничено числом вершин. Направление обхода соседей меняет порядок внутри одного расстояния, не правило FIFO.'
  ],{graph,start,descending:desc});
 });

 attach('B-2025A-10',c=>{
  const t=variant(c),a=[['red','blue','gold'],['oak','pine','elm','birch'],['sun','moon','star']][t],target=c.role==='proof'?'absent':a[t%a.length],newData='new'+(offset(c)+t);
  return finish(c,'insertAfter','Вставка после первого подходящего узла',`Начальный список ${a.join(' → ')} → undefined; у Element поля data,next, конструктор задаёт data и next=undefined. insertAfter("${target}", "${newData}") вставляет один узел после первого совпадения, а при отсутствии цели ничего не меняет; пустой список допустим.`+fill+notation,
`○ insertAfter(string: targetData, string: newData)
  Element: x ← head
  while (___A___)
    if (x.data = targetData)
      Element: y ← Element(newData)
      y.next ← ___B___
      x.next ← y
      exit the while block
    else
      x ← x.next
    endif
  endwhile`,['x ≠ undefined','x.next'],[
   [['x = undefined','x.next'],'При непустом списке цикл вообще не начинается: даже цель в первом узле не будет найдена. В пустом наоборот начинается с недопустимого x.data.'],
   [['x ≠ undefined','x'],'При вставке после red получится red→new→red: цикл, старый хвост недоступен.'],
   [['x ≠ undefined','x.next.next'],'Для red→blue→gold вставка после red сохранит gold, но пропустит blue; на хвосте x.next.next недопустимо.']
  ],[
   'x — обследуемый старый узел, y — новый. Поле next хранит ссылку на узел, не строку data.',
   'A разрешает чтение x.data только у существующей ссылки. Если цель не найдена, очередной x становится undefined и while останавливается.',
   'B сначала сохраняет старый x.next в y.next. Лишь затем x.next заменяется ссылкой на y, иначе старый хвост теряется.',
   row('Контрольный поиск и состояние после него.',['этап','узел','результат'],[...a.slice(0,a.includes(target)?a.indexOf(target)+1:a.length).map(x=>['сравнение',x,x===target?'найден':'продолжить']),a.includes(target)?['после вставки',target,`${target} → ${newData} → ${a[a.indexOf(target)+1]??'undefined'}`]:['конец поиска','undefined','список не изменён']]),
   `Результат: ${a.flatMap(x=>x===target?[x,newData]:[x]).join(' → ')}. ${a.includes(target)?'exit гарантирует ровно одну вставку.':'Цель отсутствует, поэтому все старые ссылки сохраняются.'}`,
   'Если вставлять после последнего узла, B равен undefined: новый узел становится хвостом. При пустом head цикл пуст и ссылки не читаются.'
  ],{values:a,target,newData});
 });

 attach('B-2025A-11',c=>{
  const t=variant(c),a=[[3,2,1],[1,4,2,3],[5,1,3,2,4]][t].map(x=>x+offset(c)),desc=c.role==='proof';let copy=a.slice(),max=copy.length-1,exchange=true,trace=[];
  while(max>0&&exchange){exchange=false;for(let i=0;i<max;i++)if(desc?copy[i]<copy[i+1]:copy[i]>copy[i+1]){[copy[i],copy[i+1]]=[copy[i+1],copy[i]];exchange=true;}trace.push([max,arr(copy),exchange]);max--;}
  return finish(c,'bubble','Пузырьковая сортировка с ранней остановкой',`array=${arr(a)}. quickBubble возвращает отсортированную копию ${desc?'по убыванию':'по возрастанию'}. exchange сообщает, были ли обмены на прошлом проходе; maxIdx — последняя пара для сравнения. Массив может содержать один элемент.`+fill+notation,
`○ integer []: quickBubble(integer []: array)
  integer []: arraySorted ← copy(array)
  boolean: exchange ← true
  integer: maxIdx ← length(arraySorted) − 1
  while (___A___ and ___B___)
    exchange ← false
    for (increase i from 1 to maxIdx by 1)
      if (arraySorted[i] ${desc?'<':'>'} arraySorted[i + 1])
        exchange ← true
        swap arraySorted[i], arraySorted[i + 1]
      endif
    endfor
    maxIdx ← maxIdx − 1
  endwhile
  return arraySorted`,['maxIdx > 0','exchange = true'],[
   [['maxIdx > 1','exchange = true'],`На ${desc?'{1,2}':'{2,1}'} maxIdx=1: единственная необходимая пара вообще не проверяется.`],
   [['maxIdx > 0','exchange = false'],'exchange вначале true, поэтому цикл не запускается на неотсортированном входе.'],
   [['maxIdx = 0','exchange = true'],'Для массива длины 3 maxIdx=2: условие ложно, возвращается исходный неотсортированный массив. Для одного элемента запускается ненужный пустой проход.']
  ],[
   'Пара i,i+1 существует до maxIdx включительно. Если maxIdx=1, остаётся одна настоящая пара, её нельзя пропустить.',
   'A требует maxIdx>0. После каждого прохода один крайний элемент на месте и рабочая граница уменьшается на 1.',
   'B требует exchange=true: прошлый проход мог оставить беспорядок. Внутри флаг сбрасывается, а любой обмен снова ставит true.',
   row('Проходы и проверка завершения.',['этап / maxIdx','массив','exchange'],[['до цикла / '+(a.length-1),arr(a),true],...trace,['проверка выхода / '+max,arr(copy),exchange]]),
   `Ответный массив ${arr(copy)}. Проход без обменов доказывает правильный порядок всех проверяемых соседних пар.`,
   'Конец наступает по отсутствию обменов или исчерпанию пар. maxIdx строго убывает, поэтому больше n−1 проходов не бывает.'
  ],{arr:a,descending:desc});
 });

 attach('B-2025A-13',c=>{
  const t=variant(c),o=offset(c),values=[[20,8,35,27,42,24,30],[30,10,50,40,60,35,45,33],[15,7,22,18,29,17,19]][t].map(x=>x+o),key=values[0],right=values[2],successor=Math.min(...values.filter(x=>x>key));
  return finish(c,'bstRemove','Удаление узла BST через правого преемника',`BST строится последовательными вставками ${arr(values)}; ключи различны, слева меньшие, справа большие. Вызов root ← remove(root, ${key}). Для любого BST удалить только искомый ключ; при правом поддереве заменить ключ минимальным ключом справа и удалить тот узел. При отсутствии искомого ключа дерево не меняется.`+fill+notation,
`○ Node: remove(Node: node, integer: key)
  if (node = undefined)
    return undefined
  elseif (key < node.key)
    node.left ← remove(node.left, key)
  elseif (key > node.key)
    node.right ← remove(node.right, key)
  elseif (node.right = undefined)
    return node.left
  else
    Node: node2 ← ___A___
    while (___B___)
      node2 ← node2.left
    endwhile
    node.key ← node2.key
    node.right ← remove(node.right, ___C___)
  endif
  return node`,['node.right','node2.left ≠ undefined','node2.key'],[
   [['node.left','node2.left ≠ undefined','node2.key'],`Минимум слева меньше удаляемого ${key}; при переносе его в корень оставшиеся левые ключи могут оказаться больше нового корня. К тому же remove вызывается справа и не удалит выбранный левый узел.`],
   [['node.right','node2.key < key','node2.key'],`Первый правый ключ ${right} больше ${key}, поэтому цикл сразу ложен и глубже лежащий минимум ${successor} не найден.`],
   [['node.right','node2.left ≠ undefined','key'],`После замены корня на ${successor} удаляется старое значение ${key}, которого справа нет. Ключ ${successor} остаётся дважды.`]
  ],[
   'node — обследуемый корень поддерева, node2 — временная ссылка при поиске преемника. Ключ и ссылка на узел различаются.',
   `A начинает справа, где все ключи >${key}. Левые переходы внутри этого поддерева находят его минимальный ключ.`,
   'B проверяет наличие левого ребёнка, а не сравнение с уже найденным удаляемым ключом. Минимальный узел может иметь правого ребёнка.',
   row('Прослеживаем замену: минимум правой стороны не обязательно её корень.',['этап','ключ','пояснение'],[['найденный узел',key,'удаляем этот ключ'],['начало справа',right,'ищем минимум по левым ссылкам'],['преемник',successor,'копируем, затем удаляем справа']]),
   `Ключ корня становится ${successor}. C передаёт именно этот новый ключ в рекурсивное удаление справа: старое значение ${key} уже заменено.`,
   `Итоговый набор ${arr(values.filter(x=>x!==key).sort((a,b)=>a-b))}, на один ключ меньше. Ветка без правого ребёнка возвращает левое поддерево и сохраняет его потомков.`
  ],{values,key});
 });

 attach('B-2026S-1',c=>{
  const t=variant(c),o=offset(c),v=[4,7,11][t]+o,add=[2,5,3][t],operator=t===1?'−':'+',initial=[8+o,9+o];
  const code=`integer: x ← 1
integer: y ← ${v}
integer: z ← ${v+add}
integer []: ar ← ${arr(initial)}
ar[x] ← y
y ← z ${operator} y
z ← ar[x]
x ← 2
ar[x] ← z + y
y ← ar[1] + ${add}
ar[1] ← y
output ar[1], ar[2]`;
  const y=operator==='−'?add:2*v+add,a=v+add,b=v+y;
  return finish(c,'assign','Последовательные присваивания и значения массива',`Программа выполняется строго сверху вниз, скалярные присваивания копируют число и не создают ссылку на переменную. Каковы два выведенных значения в порядке ar[1], ar[2]?`+notation,code,`${a}, ${b}`,[
   [`${v}, ${b}`,`Последнее ar[1] ← y нельзя пропускать: y=${v}+${add}=${a}, это новое первое значение.`],
   [`${a}, ${b+add}`,'Изменение y после записи ar[2] не меняет уже записанное число: массив не ссылается на y.'],
   [`${a}, ${initial[0]+y}`,`z получает обновлённое ar[1]=${v}, а не первоначальное ${initial[0]}.`]
  ],[
   '← заменяет только левую переменную или ячейку. Правая часть вычисляется по значениям на данный момент.',
   `При x=1 присваивание ar[x] ← y записывает ${v} в ar[1]. Начальная ar[1]=${initial[0]} больше не используется.`,
   `Затем y=${v+add} ${operator} ${v}=${y}; z получает ar[1]=${v}. Изменение z не меняет y.`,
   row('Последние записи.',['операция','x','y','z','ar'],[['x ← 2',2,y,v,arr([v,initial[1]])],['ar[x] ← z+y',2,y,v,arr([v,b])],[`y ← ar[1]+${add}`,2,a,v,arr([v,b])],['ar[1] ← y',2,a,v,arr([a,b])]]),
   `Индекс x вычисляется во время записи: после x←2 запись идёт в ar[2], а старая запись в ar[1] не перемещается.`,
   `Выводится ${a}, ${b}. После изменения y на ${a} ar[2] по-прежнему ${b}: числа были скопированы.`
  ],{variant:t,v,add,initial});
 });

 attach('B-2026S-2',c=>{
  const t=variant(c),low=[45,55,60][t]+offset(c),mid=low+15,high=mid+20,inputs=[high+2,mid,low-1],run=x=>x>mid?'b':x>low?'c':'d',answer=inputs.map(run);
  return finish(c,'overwriteIf','Два независимых if: перезапись оценки',`Функция содержит ошибку спецификации, но менять её нельзя: требуется фактический результат. high=${high}, mid=${mid}, low=${low}. Выберите комбинацию A,B,C — возвраты f(${inputs[0]}), f(${inputs[1]}), f(${inputs[2]}) соответственно. Второй if независим от первого.`+notation,
`○ character: f(integer: argval)
  character: retvar ← "w"
  if (argval > ${high})
    retvar ← "a"
  endif
  if (argval > ${mid})
    retvar ← "b"
  elseif (argval > ${low})
    retvar ← "c"
  elseif (argval ≤ ${low})
    retvar ← "d"
  endif
  return retvar`,answer,[
   [['a','c','d'],`При ${inputs[0]} первый if пишет a, но независимый второй if пишет b поверх a.`],
   [['b','b','d'],`На точной границе ${mid} знак > ложен: ${mid}>${mid} неверно, поэтому выбирается c, не b.`],
   [['b','c','w'],`Значение ${inputs[2]}≤${low}, поэтому последняя ветвь пишет d. Начальная w не является защитой от отрицательных или низких аргументов.`]
  ],[
   'retvar — одна переменная: новое присваивание заменяет предыдущую букву. endif закрывает первый if, но не всю функцию.',
   `${inputs[0]}>${high}: сначала a. Затем ${inputs[0]}>${mid}: retvar становится b, и нижние elseif уже не выполняются.`,
   `${inputs[1]}=${mid}: оба строгих верхних сравнения ложны, но ${mid}>${low} истинно, получается c.`,
   `${inputs[2]}≤${low}: верхние проверки ложны; последняя ветка задаёт d.`,
   row('Фактическая перезапись.',['argval','после первого if','после второй цепочки'],inputs.map(x=>[x,x>high?'a':'w',run(x)])),
   'Для argval=high первая проверка тоже ложна; это не изменяет необходимость выполнить вторую цепочку. Здесь нет циклов и повторных оценок.'
  ],{low,mid,high,inputs});
 });

 attach('B-2026S-4',c=>{
  const base=[10,8,16][variant(c)],n=[156,84,288][variant(c)]+base*offset(c);let num=n,sum=0,trace=[];while(num){const digit=num%base;sum+=digit;trace.push([num,digit,sum,Math.floor(num/base)]);num=Math.floor(num/base);}
  return finish(c,'harshad','Делимость на сумму цифр без потери исходного числа',`Проверить свойство Харшада в основании base=${base}: положительное целое делится на сумму своих цифр в этом основании. n=${n} дано в десятичной форме; n≤0 должен вернуть false. Вход n не изменяется; переполнения нет.`+fill+notation,
`○ boolean: isHarshad(integer: n)
  integer: base ← ${base}
  integer: num ← n
  integer: sum ← 0
  if (num < 1)
    return false
  endif
  while (num > 0)
    sum ← sum + (___A___)
    num ← (___B___)
  endwhile
  return (___C___)`,['num mod base','num ÷ base','n mod sum = 0'],[
   [['num ÷ base','num mod base','n mod sum = 0'],`При n=${base+1} первый остаток оставляет num=1, затем num mod base=1 навсегда; цикл не продвигается.`],
   [['num mod base','num ÷ base','num mod sum = 0'],`После цикла num=0, поэтому тест всегда true. Для n=${2*base-1} цифры 1 и ${base-1} имеют сумму ${base}, но ${2*base-1} mod ${base}=${base-1}≠0: должно получиться false.`],
   [['num mod base','num ÷ base','sum = n'],`Число ${base} имеет цифры 10, sum=1, делится на 1, но ${base}≠1: равенство не проверяет делимость.`]
  ],[
   'sum собирает цифры; num постепенно теряет разобранные разряды. n остаётся исходным кандидатом для финального теста.',
   'A — остаток, он даёт последнюю цифру. Частное вместо остатка даёт старшие разряды, не одну цифру.',
   `B снимает цифру целым делением на ${base}; положительный num уменьшается до 0.`,
   row('Разбор по разрядам; таблица в десятичной форме.',['num','цифра','sum','num после'],trace),
   `C проверяет n mod sum, потому что num уже 0. На примере sum=${sum}, ${n} mod ${sum}=${n%sum}, результат ${n%sum===0}.`,
   `Граница n=0 отвергается до цикла, иначе sum=0 и возникло бы деление на 0. При n>0 сумма цифр минимум 1.`
  ],{n,base});
 });

 attach('B-2026S-7',c=>{
  const t=variant(c),a=[[7,2,9,4],[6,1,8,3,10],[12,5,2,11,8,4]][t].map(x=>x+offset(c)),back=c.role!=='proof',key=a[[0,2,a.length-1][t]],aPart='index',bPart=back?'index − 1':'index + 1';
  return finish(c,'linear','Рекурсивный линейный поиск: индекс и продвижение',`D=${arr(a)}, все значения различны. linearSearch(searchKey) возвращает индекс совпадения или −1. Контрольный ключ ${key}; допустим также отсутствующий ключ. Поиск ${back?'с конца к началу':'с начала к концу'}.`+fill+notation,
`global: integer []: D ← ${arr(a)}
global: integer: N ← length(D)
○ integer: linearSearch(integer: searchKey)
  return recursive(searchKey, ${back?'N':'1'})
○ integer: recursive(integer: searchKey, integer: index)
  if (${back?'index < 1':'index > N'})
    return −1
  elseif (D[index] = searchKey)
    return ___A___
  else
    return recursive(searchKey, ___B___)
  endif`,[aPart,bPart],[
   [['1',bPart],'На D={7,2,9} ключ 9 расположен на позиции 3, но возврат постоянной 1 ошибочно указывает другую ячейку.'],
   [['index − 1',bPart],'На D={7,2,9} ключ 2 имеет индекс 2, а выражение index−1 возвращает 1. Индекс не сдвигается при нахождении.'],
   [['index',back?'N − 1':'1'],back?'Для D={7,2,9}, отсутствующий ключ 8: вызовы 3→2→2…; N−1 постоянно, рекурсия застревает.':'Для D={7,2,9}, ключ 9: вызовы 1→1…; постоянная 1 не продвигается к ключу.']
  ],[
   'index — текущая позиция, searchKey — искомое значение. Возвращаем позицию, не число совпадений и не значение элемента.',
   'A возвращает ровно index в той ветке, где D[index]=searchKey. При отсутствии выхода за массив возвращается −1.',
   `B продвигает текущий индекс ${back?'на одну позицию влево':'на одну позицию вправо'}, не вычисляет снова начальную позицию.`,
   row('Порядок осмотра и возврат.',['этап','index','значение / действие'],[...(back?a.map((_,i)=>a.length-i):a.map((_,i)=>i+1)).slice(0,back?a.length-a.indexOf(key):a.indexOf(key)+1).map(i=>['сравнение',i,a[i-1]]),['совпадение',a.indexOf(key)+1,`return ${a.indexOf(key)+1}; дальнейших вызовов нет`]]),
   `Контрольный ответ ${a.indexOf(key)+1}. Отсутствующий ключ потребует ${a.length} сравнений, затем index=${back?0:a.length+1}.`,
   'Проверка границы стоит раньше обращения к D[index], поэтому рекурсия не читает ячейку вне массива и всегда конечна.'
  ],{arr:a,key,back});
 });

 attach('B-2026S-8',c=>{
  const capacity=[4,5,7][variant(c)],front=capacity-1,count=2,rear=1,values=[20+offset(c),30+offset(c)],value=40+offset(c);
  return finish(c,'queue','Кольцевая очередь: ёмкость и следующий front',`Индексы item начинаются с 0 и заканчиваются capacity−1. capacity=${capacity}, front=${front}, rear=${rear}, count=${count}. Элементы FIFO: ${arr(values)}, заняты ячейки ${front} и 0. rear — следующее свободное место. Выполнить enqueue(${value}), затем два dequeue(). Заполнить алгоритм для всех состояний: полный enqueue возвращает false без изменения, пустой dequeue — undefined.`+fill+notation,
`global: integer: capacity ← ${capacity}
global: integer []: item ← {${capacity} undefined}
global: integer: front ← ${front}
global: integer: rear ← ${rear}
global: integer: count ← ${count}
item[${front}] ← ${values[0]}
item[0] ← ${values[1]}
○ boolean: enqueue(integer: val)
  if (count ___A___)
    item[rear] ← val
    count ← count + 1
    rear ← (rear + 1) mod capacity
    return true
  else
    return false
  endif
○ integer: dequeue()
  if (count > 0)
    integer: val ← item[front]
    item[front] ← undefined
    count ← count − 1
    front ← ___B___
    return val
  else
    return undefined
  endif`,['< capacity','(front + 1) mod capacity'],[
   [['> 0','(front + 1) mod capacity'],'Пустая очередь count=0 отвергает первый enqueue, а полная count=capacity принимает лишний элемент и перезаписывает данные.'],
   [['≤ capacity','(front + 1) mod capacity'],'При count=capacity очередь уже полна; ≤ всё равно разрешает запись и count становится capacity+1.'],
   [['< capacity','front + 1'],`На текущем front=${front} после первого dequeue получается ${capacity}, недопустимый индекс; нужен переход на 0.`],
   [['< capacity','(front + capacity − 1) mod capacity'],`При front=${front} получится ${front-1}, а следующий FIFO-элемент находится в 0: движение назад ошибочно.`]
  ],[
   'count — число живых элементов, front — старейший, rear — место будущей записи. Равенство front=rear само по себе не различает пустую и полную очередь.',
   'A разрешает запись только при count<capacity. Полное состояние count=capacity должно остаться неизменным.',
   `enqueue пишет ${value} в item[1], затем count=3,rear=2; front=${front} остаётся прежним.`,
   row('Переход через конец массива.',['операция','возврат','front после','count после'],[['enqueue',true,front,3],['dequeue',values[0],0,2],['dequeue',values[1],1,1]]),
   `B даёт (${front}+1) mod ${capacity}=0 при первом снятии. Остаток ограничивает индекс диапазоном 0…${capacity-1}.`,
   `После двух снятий в очереди только ${value}. При count=0 dequeue не читает память; в допустимых состояниях count всегда 0…capacity.`
  ],{capacity,front,rear,count,values,value});
 });

 attach('B-2026S-9',c=>{
  const t=variant(c),trees=[[1,null,null],[1,[2,null,null],[3,null,null]],[1,[2,[4,null,null],null],[3,null,null]]],tree=trees[t],height=x=>x?1+Math.max(height(x[1]),height(x[2])):0,size=x=>x?1+size(x[1])+size(x[2]):0,h=height(tree),s=size(tree);
  return finish(c,'perfect','Совершенное бинарное дерево: высота и число узлов',`Проверить совершенность конечного бинарного дерева: все внутренние узлы имеют двух детей, все листья на одном уровне. Высота — число узлов в самом длинном пути; у undefined высота 0. Пустое дерево в этой задаче считается совершенным. Пример [key,left,right] с null для отсутствия: ${JSON.stringify(tree)}.`+fill+notation,
`○ boolean: isPerfectBinaryTree(Node: root)
  integer: height ← getHeight(root)
  integer: size ← getSize(root)
  return ___A___
○ integer: getHeight(Node: root)
  if (root = undefined)
    return 0
  endif
  return 1 + max(getHeight(root.left), getHeight(root.right))
○ integer: getSize(Node: root)
  if (root = undefined)
    return 0
  endif
  return ___B___`,['size + 1 = pow(2, height)','getSize(root.left) + getSize(root.right) + 1'],[
   [['size + 1 = pow(2, height)','getSize(root.left) + getSize(root.right)'],'Для листа оба поддерева дают 0: size=0, height=1, 0+1≠2. Узел самого корня потерян.'],
   [['size = pow(2, height − 1)','getSize(root.left) + getSize(root.right) + 1'],'Для совершенного дерева из корня и двух листьев size=3,height=2, но 2^(2−1)=2: неверно считается только последний уровень.'],
   [['size = pow(2, height)','getSize(root.left) + getSize(root.right) + 1'],'Для листа size=1,height=1, но 2^1=2: не вычтён один узел из полного геометрического ряда.']
  ],[
   'getHeight берёт максимум глубин, getSize складывает число узлов. Это разные измерения, даже если оба вычисляются рекурсивно.',
   'B учитывает корень как 1 плюс размеры обоих поддеревьев. undefined даёт 0, лист — 1.',
   'По уровням совершенного дерева идёт 1,2,4,…,2^(height−1); сумма равна 2^height−1, значит size+1=2^height.',
   row('Измеряем поддеревья, затем весь пример.',['поддерево','height','size','максимальный size'],[['левое',height(tree[1]),size(tree[1]),2**height(tree[1])-1],['правое',height(tree[2]),size(tree[2]),2**height(tree[2])-1],['корень',h,s,2**h-1]]),
   `На примере ${s}+1 ${s+1===2**h?'=':'≠'} ${2**h}. При заданной высоте больше узлов быть не может; равенство означает заполненность каждого уровня.`,
   'Для undefined height=0,size=0: 0+1=2^0, соглашение о пустом дереве соблюдено. Каждый рекурсивный переход идёт вниз к отсутствующей ссылке.'
  ],{tree});
 });

 attach('B-2026S-10',c=>{
  const t=variant(c),o=offset(c),a=[[2,5,8],[1,4,9,12],[3,3,7]][t].map(x=>x+o),b=[[3,5,10],[2,6,10],[3,6,8,11]][t].map(x=>x+o),desc=c.role==='proof';if(desc){a.reverse();b.reverse();}const cmp=desc?'≥':'≤';
  let i=0,j=0;const trace=[];
  while(i<a.length&&j<b.length){const first=desc?a[i]>=b[j]:a[i]<=b[j];trace.push([a[i],b[j],first?'head1':'head2',first?'head1.next':'head2.next']);if(first)i++;else j++;}
  trace.push([a[i]??'undefined',b[j]??'undefined','база рекурсии',arr([...a.slice(i),...b.slice(j)])]);
  return finish(c,'merge','Рекурсивное слияние отсортированных списков',`Два независимых списка: head1=${a.join(' → ')}, head2=${b.join(' → ')}; последние next=undefined. Оба упорядочены ${desc?'по убыванию':'по возрастанию'}. Вернуть один список того же порядка, сохраняя каждый узел ровно один раз. При равных val можно брать узел любого из двух списков первым. Пустые списки допустимы.`+fill+notation,
`○ ListElement: mergeTwoSortedList(ListElement: head1, ListElement: head2)
  if (head1 = undefined)
    return head2
  elseif (head2 = undefined)
    return head1
  endif
  ListElement: result
  if (___A___)
    result ← head1
    result.next ← mergeTwoSortedList(___B___, head2)
  else
    result ← head2
    result.next ← mergeTwoSortedList(head1, ___C___)
  endif
  return result`,[`head1.val ${cmp} head2.val`,'head1.next','head2.next'],[
   [[`head1.val ${desc?'≤':'≥'} head2.val`,'head1.next','head2.next'],`Для голов ${desc?'9 и 3':'2 и 8'} выбирается ${desc?'3':'8'} первым, хотя нужный порядок требует ${desc?'9':'2'}.`],
   [[`head1.val ${cmp} head2.val`,'head1','head2.next'],'При выборе первого списка рекурсивный вызов получает ту же head1: число узлов не уменьшается, рекурсия застревает.'],
   [[`head1.val ${cmp} head2.val`,'head1.next','head2'],'При выборе второго списка head2 не продвигается, поэтому этот узел бесконечно выбирается снова.'],
   [['head1.val = head2.val','head1.next','head2.next'],`Для голов ${desc?'9 и 3':'2 и 8'} равенство ложно: выбирается head2 со значением ${desc?'3':'8'}, хотя первым должно идти ${desc?'9':'2'}. Проверка равенства не определяет порядок разных значений.`]
  ],[
   'head1 и head2 — первые ещё не использованные узлы двух списков. result — выбранная новая голова, не копия значения.',
   `A сравнивает головы: ${desc?'большая':'меньшая'} должна идти первой. При равенстве любая из двух голов подходит; включённое равенство здесь просто выбирает head1.`,
   'B снимает выбранный узел первого списка, C — выбранный узел второго. Невыбранный список передаётся без изменения.',
   row('Сравниваем реальные головы и снимаем ровно выбранный узел.',['head1.val','head2.val','выбираем','продвигаем / хвост'],trace),
   `Например, ${a[0]} ${cmp} ${b[0]} — ${desc?a[0]>=b[0]:a[0]<=b[0]}; первым станет ${(desc?a[0]>=b[0]:a[0]<=b[0])?a[0]:b[0]}. Полный результат ${arr([...a,...b].sort((x,y)=>desc?y-x:x-y))}.`,
   `Всего ${a.length+b.length} узлов; после каждого выбора их остаётся на один меньше. База с undefined возвращает весь оставшийся хвост.`,
   'При равных значениях допускается любой порядок узлов из разных списков. Проверяем лишь порядок значений и сохранение всех узлов без пропусков и повторений; это не дополнительное правило выбора при равенстве.'
  ],{a,b,descending:desc});
 });

 attach('B-2026S-11',c=>{
  const t=variant(c),m=[4,5,6][t],a=[[4,1,3,1,4],[5,3,3,1,5,2],[6,2,4,2,1,6,4]][t],desc=c.role==='proof',count=Array(m).fill(0);a.forEach(x=>count[x-1]++);
  return finish(c,'countSort','Counting sort: частота ключа и позиция результата',`arr=${arr(a)}, M=${m}. Все значения в 1…M; вернуть массив ${desc?'по убыванию':'по возрастанию'}, сохранив повторы. count[k] — частота ключа k, i — следующая свободная позиция result; это разные индексы.`+fill+notation,
`○ integer []: countSort(integer []: arr, integer: M)
  integer []: count ← {M zeros}
  integer []: result ← {length(arr) zeros}
  for (increase i from 1 to length(arr) by 1)
    integer: k ← arr[i]
    count[k] ← count[k] + 1
  endfor
  integer: i ← 1
  for (${desc?'decrease':'increase'} k from ${desc?'M':'1'} to ${desc?'1':'M'} by ${desc?'−1':'1'})
    if (___A___)
      for (increase j from 1 to count[k] by 1)
        result[i] ← k
        ___B___
      endfor
    endif
  endfor
  return result`,['count[k] > 0','i ← i + 1'],[
   [['count[i] > 0','i ← i + 1'],'Для M=3, arr={1,1,3} после двух единиц i=3. Затем проверка ключа 2 смотрит count[3]=1 вместо count[2]=0; на последующих данных i может вообще стать M+1.'],
   [['count[k] > 0','i ← j + 1'],'Для arr={1,1,2,3} после двух единиц i=3, запись двойки имеет j=1 и сбрасывает i на 2; тройка перезапишет одну из единиц.'],
   [['count[k] > 0','i ← k + 1'],'Для arr={1,1,1,2} после первой единицы i=2 и остаётся 2 на следующих повторениях ключа 1; одна позиция перезаписывается, остальные не заполняются.']
  ],[
   'count индексируется значением k, result — порядковой позицией i; j считает повторения одного и того же ключа.',
   'A проверяет частоту текущего ключа. При нуле внутренний цикл пуст, ключ отсутствует в результате.',
   'B увеличивает i после каждой записанной копии. Нельзя сбрасывать i при смене ключа или брать индекс повторения j.',
   row('Частоты и число мест.',['k','count[k]'],count.map((n,i)=>[i+1,n])),
   `Всего ${count.reduce((s,x)=>s+x,0)} записей: ${arr(a.slice().sort((x,y)=>desc?y-x:x-y))}. После последней записи i=${a.length+1}, но дальнейшего обращения к result[i] нет.`,
   'Граница M включена, первый индекс равен 1. Направление перебора ключей определяет порядок результата, но не движение позиции i.'
  ],{arr:a,max:m,descending:desc});
 });

 attach('B-2026S-16',c=>{
  const t=variant(c),cp=[0x80,0x3b1,0x7ff][t]-(c.role==='proof'&&t===2?64:0)+(c.role==='transfer'&&t!==2?17:0),reverse=c.role==='proof';
  return finish(c,'utf8','Два байта UTF‑8: одинаковый делитель в двух пропусках',`Допустим codePoint от 0x80 до 0x7FF включительно. Результат имеет шаблон 110xxxxx 10xxxxxx: 5 старших битов и 6 младших битов кодовой точки, остальные позиции нулевые. Контроль codePoint=0x${cp.toString(16).toUpperCase()} (${cp}). Одно и то же выражение A вставляется в ОБА пропуска.`+fill+notation,
`○ integer []: encode(integer: codePoint)
  integer []: utf8Bytes ← {192, 128}
${reverse?'  utf8Bytes[1] ← utf8Bytes[1] + (codePoint ÷ ___A___)\n  utf8Bytes[2] ← utf8Bytes[2] + (codePoint mod ___A___)':'  utf8Bytes[2] ← utf8Bytes[2] + (codePoint mod ___A___)\n  utf8Bytes[1] ← utf8Bytes[1] + (codePoint ÷ ___A___)'}
  return utf8Bytes`,['64'],[
   [['32'],'Для codePoint=128 частное 4 и остаток 0 дадут {196,128}, декодирование (196−192)×64=256, не 128. Разделены 5 младших битов вместо 6.'],
   [['128'],'Для codePoint=128 получатся {193,128}: первый байт имеет лишь 1 вместо 2 полезных единиц, декодированное значение 64.'],
   [['256'],'Для codePoint=255 остаток 255 даёт второй элемент 128+255=383, это уже не байт 0…255 и не префикс 10.']
  ],[
   'Шесть x младшего байта хранят значения 0…63. Количество их комбинаций 2^6=64 — основание разбиения, не начальное значение байта.',
   'Остаток по A помещается в младший байт; частное помещается в старший. Один делитель должен обеспечивать точное восстановление codePoint.',
   `${cp}= ${Math.floor(cp/64)}×64 + ${cp%64}. Верхняя часть ${Math.floor(cp/64)} помещается в 5 битов, нижняя ${cp%64} — в 6.`,
   row('Добавляем полезные биты к неизменным префиксам.',['байт','префикс','полезная часть','итог'],[[1,192,Math.floor(cp/64),192+Math.floor(cp/64)],[2,128,cp%64,128+cp%64]]),
   `Проверка обратно: (${192+Math.floor(cp/64)}−192)×64 + (${128+cp%64}−128)=${cp}. Порядок двух независимых записей не меняет результат.`,
   'На нижней границе 128 получаются {194,128}, на верхней 2047 — {223,191}. Префиксы 110 и 10 сохраняются на всём диапазоне.'
  ],{codePoint:cp});
 });
})();
