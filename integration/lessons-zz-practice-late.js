/* Optional new-attempt practice. Loaded after lessons-z; no assessment route is changed.
 * The old exam generator supplies the complete, faithful algorithm and example input.
 * Its audit.input is explicitly adapted to our fixture, never retained as our audit.
 * Choices are rebuilt from public answers, not old audit.candidates. */
(()=>{
 'use strict';
 const entries=QuestLessons.entries;
 const roleIndex={method:0,transfer:1,proof:2};
 const variant=c=>((Math.trunc(Number(c.seed)||1)-1)%3+3+(roleIndex[c.role]||0))%3;
 const copy=x=>JSON.parse(JSON.stringify(x));
 const parts=text=>text.startsWith('A = ')?text.split(/; (?=[A-Z] = )/).map(x=>x.slice(4)):null;
 const complete=raw=>{const p=parts(raw.answer);return raw.code.replace(/___([A-Z])___/g,(_,letter)=>p[letter.charCodeAt(0)-65]);};
 const descriptor=(needle,answer,bad,why)=>({needle,answer,bad,why});
 function audit(c,raw,mode,index,options,extra={}){
  return {schema:'itpec.practice.late/1',origin:c.q.id,role:c.role,seed:c.seed,mode,index,
   algorithm:raw.audit.kind,fixture:copy(raw.audit.input),options,
   source:{generator:'examGenerate',adapter:'input-to-fixture; public-answer-to-replacement'},...extra};
 }
 function blank(c,raw,d,index){
  const filled=complete(raw),pos=filled.indexOf(d.needle);
  if(pos<0||filled.indexOf(d.needle,pos+d.needle.length)>=0)throw Error('Ambiguous practice site '+c.q.id+' '+d.needle);
  const code=filled.slice(0,pos)+'___A___'+filled.slice(pos+d.needle.length);
  const answer=d.answer,wrong=d.bad.map(x=>x[0]);
  if(new Set([answer,...wrong]).size!==4)throw Error('Practice choices '+c.q.id);
  // Never retain the old A/B/C prose: the blank now denotes a different operation.
  const table=raw.steps.find(x=>x.table);
  const steps=[
   {title:'Что требуется',text:'Заполняем программу, а не угадываем вывод одного примера. Все показанные операции, кроме нового пропуска A, уже заданы. Проверяем спецификацию на всех допустимых входах.'},
   {title:'Роль пропуска',text:d.why},
   {title:'Получаем выражение',text:`A = ${answer}. Подставляем его целиком в отмеченную строку; порядок соседних операций остаётся таким, как в программе.`},
   ...(table?[copy(table)]:[]),
   ...d.bad.map(([text,reason])=>({title:'Контрпример',text:`«${text}»: ${reason}`})),
   {title:'Проверка границ',text:'Также проверяем минимальный допустимый вход и последний шаг: нельзя потерять элемент, прочитать отсутствующую ссылку или оставить индекс без продвижения.'}
  ];
  return {title:raw.title.replace(': одинаковый делитель в двух пропусках','')+' · новый пропуск',prompt:raw.prompt.replace(' Одно и то же выражение A вставляется в ОБА пропуска.','')+' В этой тренировке есть только пропуск A; старых пропусков B и C нет. Выберите его содержимое.',code,answer,wrong,steps,format:'exam',
   audit:audit(c,raw,'completion',index,[{text:answer,replacement:[answer],witness:null},...d.bad.map(([text,witness])=>({text,replacement:[text],witness}))],{site:{offset:pos,original:d.needle}})};
 }
 function unchanged(c,raw,index){
  const options=[raw.answer,...raw.wrong].map(text=>({text,replacement:parts(text),witness:text===raw.answer?null:raw.steps.find(x=>x.text?.includes('«'+text+'»'))?.text}));
  return {...raw,audit:audit(c,raw,'faithful-varied',index,options)};
 }
 function output(c,raw,index,code,prompt,answer,bad,steps,fixture){
  const wrong=bad.map(x=>x[0]);
  if(new Set([answer,...wrong]).size!==4)throw Error('Practice output choices '+c.q.id);
  const result={title:raw.title,prompt,code,answer,wrong,format:'exam',steps:[...steps,...bad.map(([text,why])=>({title:'Проверяем вариант',text:`«${text}»: ${why}`}))]};
  result.audit=audit(c,raw,'output',index,[{text:answer,replacement:parts(answer),witness:null},...bad.map(([text,witness])=>({text,replacement:parts(text),witness}))]);
  result.audit.fixture=fixture;
  return result;
 }
 const configs={
  'B-2025S-8':(r)=>[
   descriptor('sp ← sp + 1','sp ← sp + 1',[
    ['sp ← sp − 1','Для "AB" первый push делает sp=−1: запись за границей.'],
    ['sp ← sp + 2','Для строки максимальной длины занятые индексы 2,4,… выходят за ёмкость.'],
    ['sp ← 1','Для "AB" B перезаписывает A в ячейке 1, результат теряет символ.']],
    'sp — число занятых ячеек и индекс вершины. После n символов новая ячейка имеет индекс n+1; увеличиваем sp ровно на 1 перед записью.'),
   descriptor('value ← stack[sp]','value ← stack[sp]',[
    ['value ← stack[1]','Для "AB" вершина B, но первая ячейка содержит A: первым вернётся A.'],
    ['value ← stack[sp − 1]','Для "AB" сначала вернётся A вместо B, затем читается индекс 0.'],
    ['value ← stack[sp + 1]','Для "AB" ячейка 3 ещё undefined; она не относится к стеку.']],
    'Сначала читаем последнюю занятую ячейку stack[sp]. На "AB" sp=2 и это B. Уменьшение sp происходит только после копирования символа.'),
   descriptor('sp ← sp − 1','sp ← sp − 1',[
    ['sp ← sp + 1','Для "AB" сняли B, но sp стал 3: далее читается undefined.'],
    ['sp ← sp − 2','Для "AB" после B sp=0: A потерян.'],
    ['sp ← 0','Для "AB" цикл заканчивается сразу после B и не возвращает A.']],
    'После одного снятого символа занятых ячеек на одну меньше: n−1. При sp=1 снимаем последний символ, затем 0 останавливает цикл.')],
  'B-2025S-9':()=>[
   descriptor('p = undefined and q = undefined','p = undefined and q = undefined',[
    ['p = undefined or q = undefined','p=undefined, q=лист: вернёт true вместо false.'],
    ['p ≠ undefined and q ≠ undefined','Два существующих листа 2 и 9 объявляются равными до сравнения val.'],
    ['p = undefined and q ≠ undefined','Два undefined не проходят ни одну защиту и далее читается p.val.']],
    'Только два отсутствующих дерева одинаковы без дальнейшей проверки. and требует отсутствия обоих; при одном отсутствующем нужен следующий if с false.'),
   descriptor('p = undefined or q = undefined','p = undefined or q = undefined',[
    ['p = undefined and q = undefined','При p=лист и q=undefined защита ложна; q.val читать нельзя.'],
    ['p ≠ undefined or q ≠ undefined','Два одинаковых существующих листа ошибочно возвращают false.'],
    ['p ≠ undefined and q ≠ undefined','Два одинаковых существующих листа ошибочно возвращают false.']],
    'Случай двух undefined уже вернул true. Теперь or ловит ровно один отсутствующий узел и возвращает false до чтения полей.'),
   descriptor('checkLeft and checkRight','checkLeft and checkRight',[
    ['checkLeft or checkRight','Корни 5, одинаковые левые листья 2, правые листья 8 и 9: true or false даёт ошибочное true.'],
    ['checkLeft','На тех же деревьях правое различие игнорируется.'],
    ['not checkLeft and not checkRight','Два одинаковых листа имеют обе проверки true, но ответ станет false.']],
    'Совпасть должны обе стороны. Таблица and: true и true дают true; любое false делает результат false. Одного совпавшего ребёнка мало.')],
  'B-2025S-10':()=>[
   descriptor('current.next ≠ undefined','current.next ≠ undefined',[
    ['current.prev ≠ undefined','На 11↔18 у головы prev отсутствует: обход не начинается и listHead очищается.'],
    ['current ≠ undefined','На одном узле переход приводит к undefined и затем current.prev недопустим.'],
    ['current.next = undefined','На 11↔18 обход не начинается и список ошибочно очищается.']],
    'Переходить вправо можно, пока существует следующий узел. На хвосте next отсутствует, но сам current существует и его prev можно читать.'),
   descriptor('current.prev.next ← undefined','current.prev.next ← undefined',[
    ['current.next ← undefined','На 11↔18 у хвоста next уже undefined; ссылка 11→18 остаётся.'],
    ['current.prev ← undefined','Разрывается обратная ссылка хвоста, но голова всё ещё достигает его.'],
    ['listHead ← undefined','На 11↔18 теряется и 11, хотя нужно удалить только 18.']],
    'Дойти до хвоста недостаточно: нужно убрать входящую ссылку его предшественника. Поэтому меняем next у current.prev, а не next самого хвоста.'),
   descriptor('current ← current.next','current ← current.next',[
    ['current ← current.prev','На 11↔18 первый переход даёт undefined, а следующая проверка next недопустима.'],
    ['current ← current','На 11↔18 current навсегда остаётся 11: цикл не завершится.'],
    ['current ← current.next.next','На 11↔18 два перехода дают undefined и следующая проверка ошибочна.']],
    'Каждая итерация продвигается ровно к следующему узлу. Двойной переход может перескочить хвост; переход назад от головы недопустим.')],
  'B-2025A-1':r=>[
   descriptor('array[i] mod 2 = 0','array[i] mod 2 = 0',[
    ['array[i] mod 2 ≠ 0','Для {2,3}, k=1,m=2 сумма станет 3 вместо 2.'],
    ['i mod 2 = 0','Для {2,3}, k=1,m=2 выбрана позиция 2 со значением 3 вместо чётного 2.'],
    ['array[i] = 0','Для {2,3} ненулевое чётное 2 пропущено: сумма 0 вместо 2.']],
    'Чётность относится к значению, не индексу. Остаток значения по 2 равен 0 у всех чётных чисел, включая 0.'),
   descriptor(r.audit.input.back?'i ← i − 1':'i ← i + 1',r.audit.input.back?'i ← i − 1':'i ← i + 1',[
    [r.audit.input.back?'i ← i + 1':'i ← i − 1','На {2,3}, k=1,m=2 индекс движется наружу не через выходную границу: чтение за массивом.'],
    ['i ← i','На {2,3} индекс остаётся на первой обработанной позиции: цикл не заканчивается.'],
    [r.audit.input.back?'i ← i − 2':'i ← i + 2','Для {2,4}, k=1,m=2 один из чётных элементов пропускается: сумма не 6.']],
    `Индекс идёт ${r.audit.input.back?'от m вниз к k':'от k вверх к m'} на одну позицию при каждой итерации. После границы он становится ${r.audit.input.back?'k−1':'m+1'}, и while ложен.`),
   descriptor('s + array[i]','s + array[i]',[
    ['array[i]','Для {2,4} новое s заменяется последним чётным, получается 4 вместо 6 при прямом обходе (2 при обратном).'],
    ['s + i','Для {2,4} складываются позиции 1+2=3 вместо значений 2+4=6.'],
    ['s − array[i]','Для {2,4}, k=1,m=2 накопитель даёт 0−2−4=−6 вместо требуемой суммы 2+4=6.']],
    's уже содержит сумму ранее выбранных значений. Чтобы добавить новое, берём старое s плюс array[i], а не заменяем накопленное число.')],
  'B-2025A-2':()=>[
   descriptor('arr[i] = arr[j]','arr[i] = arr[j]',[
    ['m = arr[j]','Для {9,2,2,2} текущая мода m=9 не даёт считать двойки кандидата i=2.'],
    ['arr[i] ≠ arr[j]','Для {9,2,2,2} у 9 считаются три различия: c=4, и сохраняется 9 вместо моды 2.'],
    ['i = j','Внутренний j начинается с i+1, равенство никогда не выполнится: для {9,2,2,2} сохранится 9.']],
    'c относится к кандидату arr[i]. Увеличиваем его только при таком же значении arr[j]; c=1 уже учитывает саму позицию i.'),
   descriptor('m_c < c','m_c < c',[
    ['m_c ≤ c','Для {2,7,2,7} равный рекорд заменит первую моду 2 на 7 вопреки правилу.'],
    ['m < arr[i]','Для {9,2,2,2} значение 9 больше 2, хотя двоек три.'],
    ['m_c > c','Для {9,2,2,2} больший счёт двоек не принимается: останется 9.']],
    'Сравниваем частоты, не сами значения. Строгое улучшение c>m_c меняет рекорд; равенство сохраняет самое раннее появление.'),
   descriptor('c + 1','c + 1',[
    ['c − 1','Для {9,2,2,2} совпадения понижают счёт и мода остаётся 9.'],
    ['1','Для {9,2,2,2} счёт никогда не превышает 1: мода остаётся 9.'],
    ['c + arr[j]','Для {2,9,2,9,2} тройка двоек получает счёт 5, а две девятки 10: неправильно выбрана 9.']],
    'Каждое найденное совпадение — ровно одно дополнительное появление. При k совпадениях после кандидата частота 1+k; значение элемента не прибавляется.')],
  'B-2025A-3':()=>[
   descriptor('for (increase end from start to N by 1)','for (increase end from start to N by 1)',[
    ['for (increase end from start to N − 1 by 1)','Для {2,3,7}, цель 10, отрезок 2…3 заканчивается в N и исключён.'],
    ['for (increase end from start to start by 1)','Для {2,3}, цель 5, проверяются только одиночные элементы.'],
    ['for (increase end from start to N by 2)','Для {2,3}, цель 5, отрезок 1…2 не проверяется.']],
    'Конец end проходит все позиции от start до N включительно. Только так доступны отрезки длины больше 1 и отрезки до последней ячейки.'),
   descriptor('sum + arr[end]','sum + arr[end]',[
    ['arr[end]','Для {2,3}, цель 5, прежняя сумма забывается: 5 не найдена.'],
    ['sum + arr[start]','Для {2,3}, цель 5, складывается 2+2 вместо 2+3.'],
    ['sum − arr[end]','Для {2,3}, цель 5, сумма отрицательна и нужный отрезок не найден.']],
    'Когда end растёт на 1, отрезок получает один новый элемент arr[end]. Добавляем его к старой сумме; при новом start сумма обнуляется.'),
   descriptor('sum = targetSum','sum = targetSum',[
    ['sum ≥ targetSum','Для {2,3}, цель 4, сумма 5 выдаёт ложное совпадение.'],
    ['sum ≤ targetSum','Для {2,3}, цель 5, уже сумма 2 выдаёт неверный отрезок 1…1.'],
    ['sum ≠ targetSum','Для {2,3}, цель 5, при сумме 2 возвращается неверный отрезок.']],
    'Ответ допустим только при точном равенстве. Превышение не есть решение: при положительных слагаемых оно лишь прекращает расширение этого start.')],
  'B-2025A-4':()=>[
   descriptor('temp > 0','temp > 0',[
    ['num > 0','num положителен и неизменен, поэтому после temp=0 цикл не заканчивается.'],
    ['temp > base','Для num=base+1 остаётся temp=1; последняя цифра не обработана.'],
    ['temp = 0','Для положительного num цикл не начинается, rev=0.']],
    'temp хранит ещё не снятые разряды и уменьшается. Пока он положителен, остаётся хотя бы одна цифра; num нужен неизменным для вывода.'),
   descriptor('rev × base + rm','rev × base + rm',[
    ['rm × base + rev','Для num=base+2 после цифр 2,1 будет 3×base, а нужно 2×base+1.'],
    ['rev + rm','Для num=base+2 будет 3 вместо 2×base+1: разрядные места потеряны.'],
    ['rev × base','Для num=base+2 rev остаётся 0: rm не добавляется.']],
    'Умножение rev на base освобождает справа один разряд. Прибавление rm заполняет его снятой цифрой, в том числе нулём.'),
   descriptor('temp ÷ base','temp ÷ base',[
    ['temp mod base','Для num=base+1 после первого шага temp=1, затем 1 mod base=1 навсегда.'],
    ['temp − rm','Для num=base+1 сначала temp=base, затем rm=0 и temp не уменьшается.'],
    ['temp ÷ (base × base)','Для num=base+2 пропускает старшую цифру 1, остаётся только 2.']],
    'temp=q×base+rm, где 0≤rm<base. После снятия rm остаётся q=temp÷base; деление на base² снимет сразу две цифры.')],
  'B-2025A-5':()=>[
   descriptor('isPrime ← false','isPrime ← false',[
    ['isPrime ← true','При number=4 найден делитель 2, но 4 ошибочно напечатано как простое.'],
    ['count ← count + 1','При start=4,N=1 count растёт вместо снятия флага и 4 печатается.'],
    ['number ← number + 1','При start=8,N=1 делитель найден для 8, но вместо снятия флага number=9 и составное 9 печатается.']],
    'Точный делитель означает составное число. Флаг относится к этому кандидату и должен стать false; count меняется только после печати простого.'),
   descriptor('count ← count + 1','count ← count + 1',[
    ['count ← count + 2','При N=2,start=2 после одного вывода count=3 и второго числа нет.'],
    ['count ← count','При N=1,start=2 count остаётся 1 и выводится лишнее простое 3.'],
    ['number ← number + 1','При N=1,start=2 count не изменится и выводятся лишние простые.']],
    'count — номер следующего простого. Напечатав один элемент, увеличиваем его ровно на 1; после N выводов count=N+1 завершает while.'),
   descriptor('number ← number + 1','number ← number + 1',[
    ['number ← number + 2','При N=2,start=2 проверяются только чётные кандидаты и простое 3 пропущено.'],
    ['number ← number','При N=2,start=2 напечатаны {2,2}, одно число повторяется.'],
    ['number ← number − 1','При N=2,start=2 следующий кандидат 1 ошибочно принимается за простое.']],
    'Кандидаты должны быть подряд start,start+1,… независимо от простоты. Пропуск чётных безопасен не здесь: start может быть 2 и следующим нужен 3.')],
  'B-2025A-7':()=>[
   descriptor('reverseList(head.next, head)','reverseList(head.next, head)',[
    ['reverseList(elm, head)','Первый elm=undefined: рекурсия пытается читать head.next у отсутствующего узла.'],
    ['reverseList(head, head)','Для 10→14 рекурсия получает тот же head и не завершается.'],
    ['reverseList(head.next, elm)','Для 10→14 оба elm=undefined, ссылка 14→10 не создаётся.']],
    'Спускаемся к старому next, а текущий head передаём как предшественника. Так ребёнок при возврате сможет повернуть свою ссылку назад.'),
   descriptor('head.next ← elm','head.next ← elm',[
    ['head.next ← head','Даже один узел ссылается на себя: цикл.'],
    ['head.next ← elm.next','У первого вызова elm=undefined; его next читать нельзя.'],
    ['head.next ← undefined','Для 10→14 новый корень 14 теряет ссылку на 10.']],
    'После возврата детей меняем старую прямую ссылку на предшественника elm. У старой головы elm отсутствует, поэтому она становится хвостом.'),
   descriptor('head.next ≠ undefined','head.next ≠ undefined',[
    ['head ≠ undefined','На последнем узле рекурсия уходит к undefined и читает отсутствующий next.'],
    ['elm ≠ undefined','На первом вызове elm отсутствует: спуск не начинается и возвращается старая голова.'],
    ['head.next = undefined','Для 10→14 пропускает спуск и возвращает 10 вместо 14.']],
    'База рекурсии — существующий хвост без следующего узла. Наличие head само по себе не означает наличие ребёнка; elm у первой головы отсутствует.')],
  'B-2025A-8':()=>[
   descriptor('tos ← tos + 1','tos ← tos + 1',[
    ['tos ← tos − 1','Первый push из tos=0 пишет в индекс −1.'],
    ['tos ← tos + 2','При заполнении capacity элементов индекс превышает capacity.'],
    ['tos ← 1','push(17),push(24) перезаписывает 17, следующий pop теряет один элемент.']],
    'tos считает занятые ячейки. push занимает следующую позицию tos+1, и только после этого записывает value.'),
   descriptor('value ← stck[tos]','value ← stck[tos]',[
    ['value ← stck[1]','push(17),push(24),pop() возвращает 17 вместо 24.'],
    ['value ← stck[tos − 1]','После одного push читается индекс 0.'],
    ['value ← stck[tos + 1]','После одного push ячейка 2 undefined и не является вершиной.']],
    'Последним записан стck[tos]. Копируем верх до уменьшения tos: для двух элементов это ячейка 2, не 1 или 3.'),
   descriptor('tos ← tos − 1','tos ← tos − 1',[
    ['tos ← tos + 1','После pop вершина уходит в незанятую ячейку, следующий pop ошибочен.'],
    ['tos ← tos − 2','После двух push один pop теряет сразу оба элемента.'],
    ['tos ← 0','После двух push один pop очищает стек вместо сохранения нижнего элемента.']],
    'pop снимает ровно один элемент. Остальные сохраняют позиции, а число занятых уменьшается n→n−1; после последнего становится 0.')],
  'B-2025A-10':()=>[
   descriptor('x ≠ undefined','x ≠ undefined',[
    ['x = undefined','На непустом списке поиск не начинается; на пустом читается x.data у undefined.'],
    ['x.next ≠ undefined','Цель в хвосте {red} пропускается.'],
    ['x.data ≠ targetData','Цель в голове {red} прекращает цикл до вставки, а пустой вход разыменован.']],
    'До чтения data проверяем существование самого x. Последний узел тоже нужно осмотреть, поэтому проверка x.next не подходит.'),
   descriptor('y.next ← x.next','y.next ← x.next',[
    ['y.next ← x','После red создаётся red→new→red: цикл.'],
    ['y.next ← x.next.next','Для red→blue→gold узел blue пропущен.'],
    ['y.next ← undefined','Для red→blue→gold вставка после red обрывает весь старый хвост.']],
    'Сохраняем старый хвост в y.next до переназначения x.next. Тогда x→y→старый следующий сохраняет все существующие узлы.'),
   descriptor('x ← x.next','x ← x.next',[
    ['x ← head','Для red→blue при цели blue x навсегда остаётся red.'],
    ['x ← x.next.next','Для red→blue цель blue пропускается; следующий x undefined.'],
    ['x ← undefined','Для red→blue после red поиск сразу кончается и blue не найден.']],
    'Если текущие data не совпали, переходим ровно к следующему узлу. Так можно найти цель в любом месте или закончить на undefined.')],
  'B-2025A-11':r=>[
   descriptor('maxIdx > 0','maxIdx > 0',[
    ['maxIdx > 1','На неотсортированных двух элементах maxIdx=1: единственная пара пропущена.'],
    ['maxIdx = 0','На неотсортированных трёх элементах maxIdx=2: сортировка не начинается.'],
    ['maxIdx < 0','На неотсортированных двух элементах цикл не начинается.']],
    'maxIdx — индекс левой ячейки последней пары i,i+1. При 1 остаётся одна пара; только при 0 пар нет.'),
   descriptor('exchange = true','exchange = true',[
    ['exchange = false','Начальный флаг true: на {2,1} (или {1,2} для убывания) цикл не начинается.'],
    ['not exchange','Начальный флаг true: неотсортированные два элемента не обрабатываются.'],
    ['maxIdx = 0','Вместе с maxIdx>0 условие всегда ложно, сортировки нет.']],
    'Начальный true разрешает первый проход. Если в проходе не было ни одного обмена, exchange остаётся false и соседние пары уже упорядочены.'),
   descriptor(`arraySorted[i] ${r.audit.input.descending?'<':'>'} arraySorted[i + 1]`,`arraySorted[i] ${r.audit.input.descending?'<':'>'} arraySorted[i + 1]`,[
    [`arraySorted[i] ${r.audit.input.descending?'>':'<'} arraySorted[i + 1]`,'Неотсортированные два элемента не меняются местами: выбран противоположный порядок.'],
    ['arraySorted[i] = arraySorted[i + 1]',`Различные неупорядоченные элементы ${r.audit.input.descending?'{1,2}':'{2,1}'} не меняются местами.`],
    ['arraySorted[i] ≠ arraySorted[i + 1]','Уже правильно упорядоченные два различных элемента меняются местами и портят порядок.']],
    `Для ${r.audit.input.descending?'убывания левый должен быть не меньше правого; меняем при <':'возрастания левый должен быть не больше правого; меняем при >'}. Равные элементы уже в порядке, их обмен не нужен.`)],
  'B-2025A-13':()=>[
   descriptor('node2 ← node.right','node2 ← node.right',[
    ['node2 ← node.left','Для {20,8,35,27} выбран 8, но удаление запускается справа и оставляет 8 дважды.'],
    ['node2 ← node','Для {20,8,35,27} левый обход выбирает 8 из неправильного поддерева.'],
    ['node2 ← node.right.right','Для {20,8,35,27} правая-правая ссылка отсутствует, далее читается node2.left.']],
    'Преемник — наименьший ключ строго справа от удаляемого. Стартуем в правом поддереве, затем идём влево; это не минимум всего дерева.'),
   descriptor('node2.left ≠ undefined','node2.left ≠ undefined',[
    ['node2.key < key','Правые ключи больше key: цикл не начинается, минимум глубже не найден.'],
    ['node2.right ≠ undefined','Для {20,8,35,27} right у 35 отсутствует, но минимум справа 27, не 35.'],
    ['node2 ≠ undefined','Проходит мимо крайнего левого к undefined, затем пытается читать его поля.']],
    'В BST меньшие значения лежат слева. Продолжаем, пока есть левый ребёнок; останавливаемся на существующем минимальном узле.'),
   descriptor('remove(node.right, node2.key)','remove(node.right, node2.key)',[
    ['remove(node.right, key)','Старый key уже заменён; справа его нет, а ключ преемника остаётся дважды.'],
    ['remove(node.right, node.right.key)','Для {20,8,35,27} удаляет 35 вместо перенесённого 27: 27 продублирован.'],
    ['remove(node.left, node2.key)','Старое левое поддерево становится правым: для {20,8,35,27} справа от 27 появляется 8 и ключ 35 теряется.']],
    'После копирования node2.key в node.key справа остался исходный узел-преемник. Удаляем именно его новый ключ, а не уже исчезнувший старый key.')],
  'B-2026S-4':()=>[
   descriptor('num mod base','num mod base',[
    ['num ÷ base','Для n=base сумма станет 1, но для n=1 сумма 0 и финальное mod sum недопустимо.'],
    ['n mod base','Для n=base последний разряд постоянно 0: сумма 0, деление на ноль.'],
    ['num mod (base × base)','Для n=base+2 сумма base+3 вместо 3; свойство для подходящих n меняется. Например, n=2×base даёт sum=2×base+2 вместо 2.']],
    'Остаток num по base выделяет ровно последнюю цифру 0…base−1. n не меняется, поэтому его последний разряд нельзя брать на каждой итерации.'),
   descriptor('num ÷ base','num ÷ base',[
    ['num mod base','При n=base+1 num становится 1 и застревает навсегда.'],
    ['num ÷ (base × base)','При n=base сумма становится 0: старшая цифра пропущена и финальное деление на ноль.'],
    ['n ÷ base','При n=base num становится 1 и затем всегда снова 1: цикл бесконечен.']],
    'Снимаем один разряд с изменяемого num. Целое деление на base оставляет все старшие цифры и строго уменьшает положительное num.'),
   descriptor('n mod sum = 0','n mod sum = 0',[
    ['num mod sum = 0','После цикла num=0: даже n=2×base−1 с суммой base ошибочно принимается.'],
    ['sum = n','Для n=base сумма 1, число делится на 1, но n≠1.'],
    ['sum mod n = 0','Для n=base проверяет 1 mod base и отвергает подходящее число.']],
    'Проверяется делимость исходного n на сумму цифр. Рабочее num уже обнулено, а обратный остаток проверял бы делимость суммы на число.')],
  'B-2026S-7':r=>[
   descriptor('return index','return index',[
    ['return 1','Для D={7,2,9}, ключ 9 найден в позиции 3, не 1.'],
    ['return index − 1','Для ключа на позиции 2 возвращает 1.'],
    ['return D[index]','Для D={7,2,9}, ключ 9 возвращает значение 9 вместо позиции 3.']],
    'Ветка совпадения знает точный текущий индекс. Требуется позиция, не найденное значение и не индекс соседней ячейки.'),
   descriptor(r.audit.input.back?'recursive(searchKey, index − 1)':'recursive(searchKey, index + 1)',r.audit.input.back?'recursive(searchKey, index − 1)':'recursive(searchKey, index + 1)',[
    ['recursive(searchKey, index)','Для отсутствующего ключа повторяется тот же индекс: рекурсия не завершается.'],
    [r.audit.input.back?'recursive(searchKey, index + 1)':'recursive(searchKey, index − 1)','Для отсутствующего ключа движение идёт к незащищённой границе и читает за массивом.'],
    [r.audit.input.back?'recursive(searchKey, index − 2)':'recursive(searchKey, index + 2)','Для D={7,2,9}, ключ 2 на средней позиции пропускается.']],
    `Движемся ${r.audit.input.back?'справа налево, вычитая 1':'слева направо, прибавляя 1'}. После последней позиции граничная проверка возвращает −1 до чтения D[index].`),
   descriptor('D[index] = searchKey','D[index] = searchKey',[
    ['index = searchKey','Для D={7,2,9}, ключ 9 не равен ни одному индексу: совпадение пропущено.'],
    ['D[index] ≠ searchKey','Для ключа 2 возвращает первый другой элемент вместо совпадения.'],
    ['D[index] < searchKey','Для D={7,2,9}, отсутствующий ключ 99 ошибочно находится в первом обследованном элементе.']],
    'Сравниваем значение текущей ячейки с ключом на равенство. Линейный поиск не предполагает сортировки и не выводит совпадение из < или ≠.')],
  'B-2026S-8':()=>[
   descriptor('count < capacity','count < capacity',[
    ['count ≤ capacity','Полная очередь count=capacity принимает лишний элемент и перезаписывает живые данные.'],
    ['count > 0','Пустая очередь отвергает первую запись, а полная принимает лишнюю.'],
    ['count < capacity − 1','При count=capacity−1 свободна одна ячейка, но запись ошибочно отвергается.']],
    'count — число занятых мест. Свободное место есть при count<capacity; равенство означает полную очередь, независимо от front и rear.'),
   descriptor('(front + 1) mod capacity','(front + 1) mod capacity',[
    ['front + 1','При front=capacity−1 новый индекс capacity за границей, вместо 0.'],
    ['(front + capacity − 1) mod capacity','После снятия движется назад, не к следующему FIFO-элементу.'],
    ['front','После первого снятия следующий dequeue снова читает освобождённую ячейку undefined.']],
    'Следующий старейший элемент находится на один индекс вперёд. После capacity−1 нужен 0; mod capacity выполняет этот переход.'),
   descriptor('(rear + 1) mod capacity','(rear + 1) mod capacity',[
    ['rear + 1','После записи в последнюю ячейку rear=capacity; следующая запись выходит за массив.'],
    ['(rear + capacity − 1) mod capacity','При последовательных enqueue новый rear идёт назад и попадает на живые элементы.'],
    ['rear','Два enqueue используют одну ячейку и второе значение перезаписывает первое.']],
    'rear указывает на следующее свободное место. После записи оно сдвигается на одну позицию вперёд с кольцевым переходом, отдельно от front.')],
  'B-2026S-9':()=>[
   descriptor('size + 1 = pow(2, height)','size + 1 = pow(2, height)',[
    ['size = pow(2, height)','Лист имеет size=1,height=1, но 1≠2.'],
    ['size = pow(2, height − 1)','Корень с двумя листьями имеет size=3,height=2, но 3≠2.'],
    ['size + 1 ≤ pow(2, height)','Корень с одним ребёнком size=2,height=2 проходит 3≤4, хотя дерево не совершенное.']],
    'По уровням 1+2+…+2^(height−1)=2^height−1. Только максимальное число узлов при данной высоте заполняет все уровни, поэтому нужно равенство size+1=2^height.'),
   descriptor('getSize(root.left) + getSize(root.right) + 1','getSize(root.left) + getSize(root.right) + 1',[
    ['getSize(root.left) + getSize(root.right)','Сам корень не посчитан: для листа size=0 вместо 1.'],
    ['max(getSize(root.left), getSize(root.right)) + 1','У корня с двумя листьями size=2 вместо 3.'],
    ['getSize(root.left) + getSize(root.right) + 2','Лист получает size=2 вместо 1.']],
    'Размер — число всех узлов: левый размер плюс правый плюс один текущий корень. Максимум вместо суммы измеряет только одну сторону.'),
   descriptor('1 + max(getHeight(root.left), getHeight(root.right))','1 + max(getHeight(root.left), getHeight(root.right))',[
    ['max(getHeight(root.left), getHeight(root.right))','У листа высота 0 вместо 1.'],
    ['1 + getHeight(root.left) + getHeight(root.right)','У корня с двумя листьями высота 3 вместо 2.'],
    ['2 + max(getHeight(root.left), getHeight(root.right))','У листа высота 2 вместо 1.']],
    'Высота — длина одного самого длинного пути, поэтому берём максимум высот детей и добавляем текущий узел как 1. Две ветви в одном пути сложить нельзя.')],
  'B-2026S-10':r=>[
   descriptor(`head1.val ${r.audit.input.descending?'≥':'≤'} head2.val`,`head1.val ${r.audit.input.descending?'≥':'≤'} head2.val`,[
    [`head1.val ${r.audit.input.descending?'≤':'≥'} head2.val`,r.audit.input.descending?'При головах 9 и 3 выбирается 3 первым вместо 9, нарушая убывание.':'При головах 2 и 8 выбирается 8 первым вместо 2, нарушая возрастание.'],
    ['head1.val = head2.val',`Для разных голов равенство не определяет, какая должна идти первой: на ${r.audit.input.descending?'{9,2} и {8,3}':'{2,9} и {3,8}'} порядок нарушен.`],
    ['head1 = head2','Независимые головы различны как ссылки даже при одинаковых значениях; ветка head2 всегда первая и порядок разных ключей нарушен.']],
    `Выбираем ${r.audit.input.descending?'большую':'меньшую'} из двух голов. Равные ключи можно брать из любого списка; строгий вариант сравнения тоже допустим, поэтому его нет среди неверных вариантов.`),
   descriptor('mergeTwoSortedList(head1.next, head2)','mergeTwoSortedList(head1.next, head2)',[
    ['mergeTwoSortedList(head1, head2)','Выбранная head1 не снята: когда эта ветка нужна, рекурсия застревает.'],
    ['mergeTwoSortedList(head1.next.next, head2)','При выборе head1 одноэлементного списка разыменован отсутствующий next; на длинном пропущен узел.'],
    ['mergeTwoSortedList(head1.next, head2.next)','Снимает также невыбранную head2 и теряет её узел.']],
    'Когда result=head1, этот узел уже вошёл в ответ. Снимаем только head1 через next, а head2 передаём целиком без пропусков.'),
   descriptor('mergeTwoSortedList(head1, head2.next)','mergeTwoSortedList(head1, head2.next)',[
    ['mergeTwoSortedList(head1, head2)','Выбранная head2 повторно передаётся без продвижения: рекурсия застревает.'],
    ['mergeTwoSortedList(head1, head2.next.next)','Для одноэлементной head2 разыменован отсутствующий next; на длинном пропущен узел.'],
    ['mergeTwoSortedList(head1.next, head2.next)','Снимает также невыбранную head1 и теряет узел.']],
    'В ветке result=head2 уже использован ровно этот узел. Продвигаем только второй список: общее число оставшихся узлов уменьшается на 1.')],
  'B-2026S-11':()=>[
   descriptor('count[k] > 0','count[k] > 0',[
    ['count[i] > 0','Для M=3,arr={1,1,3} i после двух единиц равен 3: проверяется частота не того ключа, затем возможен индекс за count.'],
    ['count[k] = 0','Ключи с положительной частотой вообще не записываются.'],
    ['count[k] > 1','Для arr={1,2,3} все одиночные элементы пропущены.']],
    'count индексируется ключом k, а i — позиция результата. Ключ присутствует при любой положительной частоте, даже 1.'),
   descriptor('i ← i + 1','i ← i + 1',[
    ['i ← j + 1','Для {1,1,2,3} новый ключ сбрасывает индекс и перезаписывает прежний элемент.'],
    ['i ← k + 1','Для {1,1,1,2} все повторные единицы записываются в одну и ту же вторую ячейку.'],
    ['i ← i','Любой массив длины больше 1 перезаписывает первую позицию, остальные пусты.']],
    'После каждой копии следующая свободная ячейка на 1 дальше. Счётчик i не сбрасывается при смене ключа и не зависит от j.'),
   descriptor('result[i] ← k','result[i] ← k',[
    ['result[i] ← count[k]','Для arr={1,1,3} записаны частоты вместо ключей: две двойки вместо двух единиц.'],
    ['result[i] ← j','Для ключа 3 с одной копией пишет 1 вместо 3.'],
    ['result[k] ← k','Для повторов все копии ключа идут в одну ячейку, массив результата не заполняется.']],
    'В позиции i должна стоять копия самого значения k. Частота count[k] говорит сколько раз его записать, а j лишь считает эти копии.')],
  'B-2026S-16':()=>[
   descriptor('codePoint mod 64','codePoint mod 64',[
    ['codePoint mod 32','Для codePoint=160 младшая полезная часть должна быть 32, но будет 0; декодирование даст 128.'],
    ['codePoint ÷ 64','Для codePoint=128 младшая часть должна быть 0, но будет 2; декодирование даст 130.'],
    ['codePoint mod 128','Для codePoint=192 младшая часть 64 переполняет 6 битов и портит префикс 10.']],
    'Младшие 6 битов имеют 2^6=64 комбинации. Остаток по 64 даёт значение 0…63; у codePoint=160 это 32, которое прибавляется к префиксу 128.'),
   descriptor('codePoint ÷ 64','codePoint ÷ 64',[
    ['codePoint mod 64','Для codePoint=128 старшая часть должна быть 2, но будет 0.'],
    ['codePoint ÷ 32','Для codePoint=128 старшая часть 4 вместо 2: декодирование даст 256.'],
    ['codePoint ÷ 128','Для codePoint=128 старшая часть 1 вместо 2: декодирование даст 64.']],
    'codePoint=q×64+r. Младшая часть r идёт во второй байт, а оставшаяся q=codePoint÷64 — в 5 полезных битов первого байта.'),
   descriptor('utf8Bytes ← {192, 128}','utf8Bytes ← {192, 128}',[
    ['utf8Bytes ← {128, 192}','Префиксы 110 и 10 поменялись местами: для 128 получим {130,192} вместо {194,128}.'],
    ['utf8Bytes ← {224, 128}','224 имеет префикс 1110 трёхбайтовой формы, не нужный 110.'],
    ['utf8Bytes ← {192, 0}','Второй байт не содержит префикса 10: для 128 второй байт будет 0.']],
    '11000000₂=128+64=192, а 10000000₂=128. Начальные байты содержат только префиксы; полезные части затем прибавляются независимо.')]
 };
 for(const [id,make] of Object.entries(configs)){
  const entry=entries.get(id);if(!entry?.examGenerate)throw Error('Missing late exam '+id);
  const exam=entry.examGenerate;
  entry.practiceGenerate=c=>{const raw=exam(c),index=variant(c);return blank(c,raw,make(raw)[index],index);};
 }
 // Frequency vectors, FIFO orders and assignment results already vary numerically.
 // Keep their original TYPE and full program, but rebuild our own audit explicitly.
 for(const id of ['B-2025S-11','B-2025A-9','B-2026S-1']){
  const entry=entries.get(id),exam=entry.examGenerate;
  entry.practiceGenerate=c=>unchanged(c,exam(c),variant(c));
 }
 {
  const id='B-2025S-7',entry=entries.get(id),exam=entry.examGenerate;
  entry.practiceGenerate=c=>{
   const raw=exam(c),index=variant(c),a=raw.audit.input.arr.slice();
   // Pick a value at depth 0, 1 or 2 of the actual binary-search recursion tree.
   let low=1,high=a.length,mid;
   for(let depth=0;depth<=index;depth++){mid=Math.floor((low+high)/2);if(depth<index)high=mid-1;}
   const target=a[mid-1],trace=[];low=1;high=a.length;let calls=0;
   while(low<=high){const m=Math.floor((low+high)/2);trace.push([low,high,m,a[m-1],a[m-1]===target?'return':'call']);if(a[m-1]===target)break;calls++;if(a[m-1]>target)high=m-1;else low=m+1;}
   const answer=String(calls);
   return output(c,raw,index,raw.code,`arr = {${a.join(', ')}}, target = ${target}. Вызов binarySearch(arr, target, 1, ${a.length}). Сколько раз будет выведено именно "call"? Начальный вызов и успешный return не печатают сообщение. Индексация с 1; ÷ — целое деление.`,answer,[
    [String(calls+1),`В трассе ${calls} строк call. Добавление первого вызова даёт лишнее сообщение: он сам не печатает.`],
    [String(calls+2),`В каждом переходе выполняется только одна ветка; двух дополнительных сообщений в трассе нет.`],
    [String(calls+3),`Число посещённых интервалов ${calls+1}, а строк call только ${calls}: выход return ничего не печатает.`]],[
     {title:'Считаем действия, не вызовы',text:'mid — средняя позиция с округлением вниз. Совпадение сразу возвращает индекс; при несовпадении печатается одно call и отбрасывается половина.'},
     {title:'Трасса',text:'Выполняем показанную программу до точного совпадения.',table:{columns:['low','high','mid','arr[mid]','действие'],rows:trace}},
     {title:'Подсчёт',text:`Строк call ровно ${calls}. Каждый такой переход сокращает интервал; последний успешный return новых сообщений не добавляет.`}
    ],{arr:a,target});
  };
 }
 {
  const id='B-2026S-2',entry=entries.get(id),exam=entry.examGenerate;
  entry.practiceGenerate=c=>{
   const raw=exam(c),index=variant(c),{low,mid,high}=raw.audit.input;
   const inputs=[[high+2,mid,low-1],[mid+1,low,low+1],[low-1,high+1,mid+1]][index];
   const run=x=>x>mid?'b':x>low?'c':'d',values=inputs.map(run);
   const combo=a=>a.map((x,i)=>String.fromCharCode(65+i)+' = '+x).join('; '),answer=combo(values);
   const bad=values.map((_,i)=>{const a=values.slice();a[i]={b:'a',c:'b',d:'w'}[a[i]];return[combo(a),`Для аргумента ${inputs[i]} второй независимый if возвращает ${values[i]}, не ${a[i]}. ${inputs[i]>high?'Первая запись a перезаписана b.':inputs[i]===mid?'Строгое > на границе mid ложно.':inputs[i]<=low?'Последняя ветвь ≤low обязательна, w перезаписано.':'Сравниваем именно с mid и low; второй if выполняется независимо.'}`];});
   return output(c,raw,index,raw.code,`Программу менять нельзя: требуется фактический результат двух независимых if. low=${low}, mid=${mid}, high=${high}. Выберите A,B,C — возвраты f(${inputs.join('), f(')}) соответственно. Буквы — результаты выполнения, не переименованные варианты ответа.`,answer,bad,[
    {title:'Независимые условия',text:'endif завершает первый if, затем второй if выполняется всегда. Его присваивание заменяет предыдущий retvar.'},
    {title:'Границы',text:`Если argval>${mid}, результат b; иначе если argval>${low}, результат c; иначе d. При равенстве строгий знак > ложен.`},
    {title:'Три вызова',text:'Каждый вызов начинает с w, но вторая цепочка покрывает все числа.',table:{columns:['argval','после первого if','возврат'],rows:inputs.map(x=>[x,x>high?'a':'w',run(x)])}}
   ],{low,mid,high,inputs});
  };
 }
})();
