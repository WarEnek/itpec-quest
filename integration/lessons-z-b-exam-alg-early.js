/* Exam-form parallels for the early Subject B algorithms only.
 * Deliberately leaves generate, original solutions and guides intact.
 * audit is non-rendered input/candidate metadata for independent tests. */
(()=>{
 'use strict';
 const entries=QuestLessons.entries;
 const roleIndex={method:0,transfer:1,proof:2};
 const variant=c=>((Number(c.seed)%3+3)%3+(roleIndex[c.role]||0))%3;
 const arr=a=>'{'+a.join(', ')+'}';
 const bits=n=>n.toString(2).padStart(8,'0');
 const combo=a=>a.map((x,i)=>String.fromCharCode(65+i)+' = '+x).join('; ');
 const notation='Индексы массивов начинаются с 1. ← означает присваивание; mod — остаток, ÷ — целое частное неотрицательных целых. Границы for включены; при начальной границе за конечной цикл пуст. and/or/not — логические операции.';
 function task(c,title,prompt,code,options,explain,trace,reject,audit={}){
  const values=options.map(x=>Array.isArray(x)?combo(x):String(x));
  if(new Set(values).size!==values.length||values.length<4||values.length>8)throw Error('Exam choice collision: '+c.q.id);
  if(reject.length!==values.length-1)throw Error('Missing distractor teaching: '+c.q.id);
  const steps=[
   {title:'Что требуется',text:explain[0]},
   {title:'Значение символов и состояние',text:explain[1]},
   {title:'Как получить пропуски',text:explain[2]},
   {title:'Маленькая трассировка',text:trace.text,...(trace.table?{table:trace.table}:{})},
   {title:'Граница и остановка',text:explain[3]},
   ...reject.map((text,i)=>({title:'Проверка неверной комбинации '+(i+1),text:'«'+values[i+1]+'»: '+text})),
   {title:'Итог',text:(Array.isArray(options[0])?'Нужная комбинация: ':'Полный вывод: ')+values[0]+'. '+explain[4]}
  ];
  return {title,prompt:prompt+'\n\n'+notation,code,answer:values[0],wrong:values.slice(1),steps,format:'exam',audit:{origin:c.q.id,variant:variant(c),role:c.role,options,...audit}};
 }
 function attach(id,generate){
  const e=entries.get(id);if(!e)throw Error('Original lesson must load first: '+id);
  e.examGenerate=generate;
 }
 const trace=(text,columns,rows)=>({text,table:{columns,rows}});

 attach('B-2024S-1',c=>{
  const v=variant(c),lo=[42,55,63][v],hi=[76,84,91][v],ascending=v===1;
  const good=ascending?['<','"P"','"D"']:['≥','"P"','"F"'];
  const options=[good,[ascending?'≤':'>',good[1],good[2]],[good[0],good[2],good[1]],['=',good[1],good[2]]];
  const code=ascending?`○ character: grade(integer: score)\n  character: ret\n  if (score ___A___ ${lo})\n    ret ← "F"\n  elseif (score ___A___ ${hi})\n    ret ← ___B___\n  else\n    ret ← ___C___\n  endif\n  return ret`:`○ character: grade(integer: score)\n  character: ret\n  if (score ___A___ ${hi})\n    ret ← "D"\n  elseif (score ___A___ ${lo})\n    ret ← ___B___\n  else\n    ret ← ___C___\n  endif\n  return ret`;
  const samples=[lo-1,lo,hi-1,hi],grade=x=>x>=hi?'D':x>=lo?'P':'F';
  return task(c,'Оценки: три пропуска',`score — целый балл 0…100. Требуется F для 0…${lo-1}, P для ${lo}…${hi-1}, D для ${hi}…100. Выберите A, B, C, чтобы grade была верна для любого допустимого балла. Один знак A используется дважды.`,code,options,[
   'Восстанавливаем две проверки и две метки оценки; не вычисляем оценку лишь одного ученика.',
   'ret хранит результат. В if/elseif/else выполняется первая истинная ветвь, а остальные пропускаются.',
   ascending?`Первый диапазон заканчивается перед ${lo}, поэтому A=<. Во второй ветви уже score≥${lo}, а score<${hi} оставляет P; в else остаётся D.`:`Порог ${hi} входит в D, значит A=≥. После его отказа остаются баллы ниже ${hi}; вторая ветвь даёт P, последняя F.`,
   `Границы ${lo} и ${hi} принадлежат новым диапазонам, а не предыдущим. Циклов нет: ровно одна ветвь и return.`,
   'Общий знак согласован с порядком обхода диапазонов, а не просто скопирован из другого порядка.'
  ],trace('Проверяем соседей обоих порогов.', ['score','Требуемая оценка'],samples.map(x=>[x,grade(x)])),[
   ascending?`При score=${lo} проверка ≤ отправит ученика в F, хотя требуется P.`:`При score=${hi} строгий > откажет в D; при ${lo} откажет в P.`,
   `При score=${lo} нужна P, а при ${ascending?hi:lo-1} нужна ${ascending?'D':'F'}; перестановка B,C меняет обе оценки.`,
   ascending?`Равенство отбирает только пороги. При score=${lo+1} обе проверки ложны и возвращается D вместо P.`:`Равенство отбирает только пороги. При score=${hi+1} обе проверки ложны и возвращается F вместо D.`
  ],{kind:'grade',lo,hi,ascending});
 });

 attach('B-2024S-2',c=>{
  const v=variant(c),young=[9,12,15][v],old=[58,65,70][v],normal=[24,30,40][v],cheap=normal/2;
  const age=`((age ≤ ${young}) or (age ≥ ${old}))`,member=v===1?'hasPass':'isMember',inverse=v===2;
  const good=inverse?`(age > ${young}) and (age < ${old}) and not ${member}`:`${age} or ${member}`;
  const wrong=inverse?[`(age > ${young}) or (age < ${old}) or not ${member}`,`(age ≥ ${young}) and (age ≤ ${old}) and not ${member}`,`(age > ${young}) and (age < ${old}) and ${member}`]:[`${age} and ${member}`,`((age ≤ ${young}) and (age ≥ ${old})) or ${member}`,`((age < ${young}) or (age > ${old})) or ${member}`];
  return task(c,'Льгота по независимым основаниям',`Возраст age — неотрицательное целое, ${member}=true означает действующий абонемент. Возраст ≤${young}, возраст ≥${old} ИЛИ абонемент дают билет за ${cheap}; иначе цена ${normal}. Основания не суммируются. Вставьте условие A.`,
   `○ integer: ticketPrice(integer: age, boolean: ${member})\n  integer: ret\n  if (___A___)\n    ret ← ${inverse?normal:cheap}\n  else\n    ret ← ${inverse?cheap:normal}\n  endif\n  return ret`,[[good],...wrong.map(x=>[x])],[
    'Нужно получить правильную цену для любого сочетания возраста и абонемента.',
    'or достаточно одного основания; and требует все части. not меняет true на false и наоборот.',
    inverse?'В if стоит полная цена: значит оба возрастных основания должны отсутствовать, как и абонемент. Отрицание трёх оснований соединяем and.':'В if стоит льготная цена: соединяем три независимых основания через or. Возрастные пороги включены.',
    `При age=${young} и ${old} льгота уже действует. ret задаётся в каждой ветви, после которой функция возвращается.`,
    'Сначала читай цену в ветви: при перестановке цен требуется отрицание льготного условия.'
   ],trace('Возраст и абонемент проверяются независимо.', ['age',member,'Цена'],[[young,false,cheap],[old,false,cheap],[young+1,true,cheap],[young+1,false,normal]]),inverse?[
    `Для age=${young-1}, без абонемента одна из частей or истинна; выдаётся ${normal} вместо льготы.`,
    `age=${young}, без абонемента ошибочно удовлетворяет условию полной цены на границе.`,
    `age=${young+1}, с абонементом попадает в полную цену; not обязателен.`
   ]:[
    `Ребёнок age=${young}, без абонемента теряет скидку: and делает абонемент обязательным.`,
    `Возраст не бывает одновременно ≤${young} и ≥${old}. Пожилой age=${old}, без абонемента лишится скидки.`,
    `age=${young}, без абонемента не проходит строгий знак; равенство было включено в правило.`
   ],{kind:'discount',young,old,normal,cheap,member,inverse});
 });

 attach('B-2024S-3',c=>{
  const v=variant(c),m=[2,3,4][v],rem=[0,1,2][v],lo=[1,4,7][v],hi=[14,22,27][v];
  const opt=[[`i mod ${m} = ${rem}`],[`i ÷ ${m} = ${rem}`],[`i mod ${m} ≠ ${rem}`],[`i = ${m+rem}`]];
  const selected=[];let sum=0;for(let i=lo;i<=hi;i++)if(i%m===rem){sum+=i;selected.push([i,sum]);}
  const first=selected[0][0],second=selected[1][0],other=first+1;
  return task(c,'Фильтр счётчика: заполнить условие',`Программа должна вывести все i от ${lo} до ${hi}, дающие остаток ${rem} при делении на ${m}, затем их сумму. Выберите A; ÷ здесь не вещественное деление.`,
   `integer: sum ← 0\ninteger: i\nfor (increase i from ${lo} to ${hi} by 1)\n  if (___A___)\n    output i\n    sum ← sum + i\n  endif\nendfor\noutput sum`,opt,[
    'Пропуск — логический фильтр, а не формула готовой суммы.',
    `sum начинается с 0. mod ${m} показывает остаток 0…${m-1}; ÷ ${m} показывает число полных групп.`,
    `Отбираем точно нужный остаток ${rem}: i mod ${m} = ${rem}. Присваивание sum←sum+i накапливает только прошедшие числа.`,
    `Последнее проверенное i=${hi}; после него for завершается. Непрошедшие значения не печатаются и не добавляются.`,
    `Контрольная сумма ${sum} проверяет условие, но ответом остаётся код фильтра.`
   ],trace(`Выбранные числа с промежуточной суммой; например ${first}=${Math.floor(first/m)}×${m}+${rem}.`,['i','sum после'],selected),[
    `При i=${second} нужный остаток ${rem}, но целое частное ${Math.floor(second/m)}${Math.floor(second/m)===rem?' совпадает лишь случайно; на следующем выбранном числе отличается':' отличается'}. Деление не отбирает периодический ряд.`,
    `При i=${first} отказывается от нужного числа, зато принимает i=${other} с другим остатком.`,
    `Проверяет ровно одно число ${m+rem}; например выбранное i=${selected.at(-1)[0]} тоже требуется, но не равно ему.`
   ],{kind:'filter',m,rem,lo,hi});
 });

 attach('B-2024S-4',c=>{
  const v=variant(c),base=[10,8,16][v],n=[4052,520,4624][v];
  const good=[`sum + (num mod ${base})`,`num ÷ ${base}`];
  const options=[good,[good[0],`num mod ${base}`],[`sum × ${base} + (num mod ${base})`,good[1]],[`sum + (num ÷ ${base})`,good[1]]];
  let num=n,sum=0;const rows=[];while(num>0){const d=num%base,next=Math.floor(num/base);sum+=d;rows.push([num,d,next,sum]);num=next;}
  return task(c,'Сумма цифр: накопитель и продвижение',`sumDigits должна вернуть сумму значений цифр неотрицательного num в системе основания ${base}. Вход передаётся как обычное целое; пример для трассировки num=${n}. Выберите A,B для любого num≥0.`,
   `○ integer: sumDigits(integer: num)\n  integer: sum ← 0\n  while (num > 0)\n    sum ← ___A___\n    num ← ___B___\n  endwhile\n  return sum`,options,[
    'Нужна сумма цифр в указанном основании, не разворот записи и не число цифр.',
    `В равенстве num=q×${base}+d остаток d — последняя цифра, q — ещё не обработанная часть; sum содержит сумму снятых цифр.`,
    `A прибавляет num mod ${base}, B удаляет эту цифру целым делением на ${base}. Сумма не сдвигается и не умножается.`,
    `При num=0 цикл пуст, ответ 0. При положительном num частное строго меньше, поэтому достигнем 0; цифра 0 не останавливает цикл.`,
    `В примере получилось ${sum}; та же пара формул применима к любому числу данного основания.`
   ],trace('Каждая строка снимает одну цифру справа, включая нулевые.', ['num до','Цифра','num после','sum после'],rows),[
    `При num=${base+1} остаток 1 становится новым num, затем 1 mod ${base}=1 снова: цикл не заканчивается.`,
    `Для num=${base+2} цифры имеют значения 1,2. Сумма должна быть 3, а сборка обратной записи даёт 2×${base}+1=${2*base+1}.`,
    `Для num=${base+2} сначала прибавляет частное 1, затем 0: ответ 1 вместо 3; последняя цифра потеряна.`
   ],{kind:'digits',base,n});
 });

 attach('B-2024S-5',c=>{
  const v=variant(c),n=[7314,10859,86399][v],byRemainder=v===1;
  const good=[byRemainder?'division(modulus(input, 3600), 60)':'modulus(division(input, 60), 60)','division(input, 3600)'];
  const options=[good,['division(modulus(input, 60), 60)',good[1]],['division(input, 60)',good[1]],[good[0],'modulus(division(input, 60), 60)']];
  const h=Math.floor(n/3600),mi=Math.floor(n/60)%60,s=n%60;
  const init=v===2?'  second ← input - division(input, 60) × 60':'  second ← modulus(input, 60)';
  return task(c,'Поля времени: частное и остаток',`convert выводит часы, минуты внутри часа и секунды внутри минуты. 0≤input<86400; division(a,b)=a÷b, modulus(a,b)=a mod b. Пример входа ${n} секунд. Заполните A,B для всех входов.`,
   `○ convert(integer: input)\n  integer: hour, minute, second\n${init}\n  minute ← ___A___\n  hour ← ___B___\n  output hour, minute, second`,options,[
    'Минуты — поле 0…59, а не общее число минут; часы — число полных блоков по 3600 секунд.',
    'division отбрасывает остаток, modulus оставляет его. Переменные hour,minute,second независимы, начального состояния не требуют: каждая получает значение.',
    byRemainder?'Сначала убираем полные часы остатком по 3600, затем считаем в остатке полные минуты. Для hour берём полное частное input÷3600.':'Сначала извлекаем полные минуты input÷60, затем остаток по 60 оставляет минуты внутри часа. Часы считаем делением на 3600.',
    'Для input=0 все поля нули. Для input=3599 ещё 0 часов; для 3600 уже 1 час и 0 минут. Последнее допустимое время 23:59:59.',
    'Проверка обратным сложением обязательна: hour×3600+minute×60+second=input.'
   ],trace(`Разложение ${n}=${h}×3600+${mi}×60+${s}; поля minute и second лежат в 0…59.`,['Вычисление','Подстановка','Результат'],[
    ['second',`${n} mod 60`,s],
    ['Полные минуты',`${n} ÷ 60`,Math.floor(n/60)],
    ['minute',byRemainder?`(${n} mod 3600) ÷ 60`:`${Math.floor(n/60)} mod 60`,mi],
    ['hour',`${n} ÷ 3600`,h]
   ]),[
    `Остаток input mod 60 всегда меньше 60; его целое деление на 60 равно 0. При input=60 нужна minute=1, а не 0.`,
    'При input=3600 возвращает minute=60, хотя час уже перенесён в hour и minute должна быть 0.',
    'При input=3600 вместо hour=1 получается 0: эта формула вычисляет поле минут, не часы.'
   ],{kind:'time',n,byRemainder});
 });

 attach('B-2024S-6',c=>{
  const v=variant(c),start=[1,0,8][v],end=[8,7,1][v],direction=v===2?'decrease':'increase',exp=v===0?'(i - 1)':v===1?'i':'(8 - i)';
  const good=`rbyte & (00000001 << ${exp})`,badExp=v===0?'i':v===1?'(i + 1)':'(9 - i)';
  const options=[[good],[`rbyte & (00000001 << ${badExp})`],[`rbyte | (00000001 << ${exp})`],[`rbyte ^ (00000001 << ${exp})`]];
  const byte=[0b10100101,0b10010011,0b01010110][v],rows=[];let count=0;
  for(let k=0;k<8;k++){const i=start+(v===2?-k:k),mask=1<<k;if(byte&mask)count++;rows.push([i,bits(mask),bits(byte&mask),count]);}
  return task(c,'Подсчёт единиц: маска по счётчику',`count1 принимает ровно 8 бит и должна посчитать единицы для любого byte. Пример byte=${bits(byte)}. &, |, ^ — побитовые AND, OR, XOR; << — логический сдвиг в восьмибитном значении, выпавшие биты теряются. Заполните A.`,
   `○ integer: count1(bit8: byte)\n  bit8: rbyte ← byte\n  integer: r ← 0\n  integer: i\n  for (${direction} i from ${start} to ${end} by 1)\n    if ((___A___) ≠ 00000000)\n      r ← r + 1\n    endif\n  endfor\n  return r`,options,[
    'В каждом проходе проверяем ровно один бит; ответом является выражение маски, не готовое количество единиц примера.',
    '00000001 — маска младшего бита. AND оставляет только тот бит входа, где маска равна 1; r начинается с 0.',
    `На первой итерации i=${start}, величина сдвига ${exp} должна быть 0, на последней 7. Поэтому маска последовательно посещает все восемь позиций.`,
    'Ровно восемь итераций; нулевой вход возвращает 0, вход 11111111 — 8. Маска не должна сдвигаться на 8.',
    `Трассировка дала ${count}; важны AND и согласование сдвига с направлением счётчика.`
   ],trace('r меняется только при ненулевом AND.', ['i','Маска','AND','r после'],rows),[
    'Сдвиг начинается с 1, пропускает младший бит. Для byte=00000001 ответ 0 вместо 1.',
    'При byte=00000000 OR с ненулевой маской всё равно ненулевой: считает 8 вместо 0.',
    'При byte=00000000 XOR с маской ненулевой: считает 8 вместо 0; это не выделение бита.'
   ],{kind:'popcount',start,end,exp,byte});
 });

 attach('B-2024S-7',c=>{
  const v=variant(c),first=[0,1,2][v],n=[7,8,6][v],baseReturn=first===0?'n - 1':first===1?'n':'n + 1';
  const good=['(n = 1) or (n = 2)','fibo(n - 1) + fibo(n - 2)'];
  const opt=[good,['n = 1',good[1]],[good[0],'fibo(n - 1) + 1'],['n > 1',good[1]]];
  const seq=[first,first+1];for(let i=2;i<n;i++)seq.push(seq[i-1]+seq[i-2]);
  return task(c,'Рекурсия суммы двух предшественников',`Последовательность с позициями от 1 начинается ${first}, ${first+1}; далее каждый элемент — сумма двух предшественников. fibo(n) возвращает n-й элемент для целого n≥1. Пример позиции n=${n}. Заполните A,B; исходная пара фиксирована для этого задания.`,
   `○ integer: fibo(integer: n)\n  if (___A___)\n    return ${baseReturn}\n  else\n    return ___B___\n  endif`,opt,[
    'Нужно остановить рекурсию на двух начальных позициях и построить остальные тем же правилом.',
    `n — позиция, не значение. Формула ${baseReturn} даёт ${first} при n=1 и ${first+1} при n=2 только в базовой ветви.`,
    'A включает n=1 и n=2; B складывает вызовы с n−1 и n−2. Меньшие позиции нужны, чтобы рекурсия двигалась к базе.',
    'Для n≥3 оба аргумента положительны и меньше n. При n=1,2 рекурсивные вызовы не выполняются; нулевая позиция не существует.',
    `На позиции ${n} получается ${seq[n-1]}, но выбираем пару условий и выражений, а не это число.`
   ],trace(`Например, позиция 3: ${first}+${first+1}=${seq[2]}.`,['Позиция','Значение'],seq.map((x,i)=>[i+1,x])),[
    'При n=2 идёт в else и вызывает fibo(0). База n=1 недостаточна для шага n−2.',
    `При n=${first===1?4:3} прибавление 1 даёт ${first===1?4:first+2}, а правило суммы двух предыдущих требует ${first===1?5:2*first+1}.`,
    'При n=1 условие n>1 ложно и вызывает fibo(0); затем аргументы продолжают уменьшаться без достижения положительной базы. Рекурсия не завершается.'
   ],{kind:'fibonacci',first,n});
 });

 attach('B-2024S-8',c=>{
  const v=variant(c),max=[3,5,6][v],occupied=v===1,initial=occupied?0:1;
  const good=[occupied?'index = max':'index > max','index + 1','index - 1'];
  const options=[good,[occupied?'index ≥ max - 1':'index ≥ max',good[1],good[2]],[good[0],'index - 1',good[2]],[good[0],good[1],'index + 1']];
  const push=occupied?'    index ← ___B___\n    content[index] ← value':'    content[index] ← value\n    index ← ___B___';
  const pop=occupied?'    integer: ret ← content[index]\n    index ← ___C___\n    return ret':'    index ← ___C___\n    return content[index]';
  return task(c,'Стек: границы и три пропуска',`Стек для положительных целых имеет content[1…${max}], первоначально пуст. index обозначает ${occupied?'последнюю занятую ячейку (0 при пустоте)':'следующую свободную ячейку (1 при пустоте)'}. push возвращает false при полноте; pop возвращает −1 при пустоте. Заполните A,B,C без чтений/записей вне массива.`,
   `global: integer[]: content ← {undefined, …, undefined} // ${max} cells\nglobal: integer: max ← ${max}\nglobal: integer: index ← ${initial}\n○ boolean: empty()\n  return index = ${initial}\n○ boolean: full()\n  return ___A___\n○ boolean: push(integer: value)\n  if (not full())\n${push}\n    return true\n  endif\n  return false\n○ integer: pop()\n  if (not empty())\n${pop}\n  endif\n  return -1`,options,[
    'Сначала выясняем смысл index: одинаковые названия не означают одинаковый порядок чтения и изменения указателя.',
    `Пустой index=${initial}. После одной записи он ${initial+1}; доступные ячейки только 1…${max}.`,
    occupied?`push сначала повышает указатель: B=index+1. pop сначала сохраняет занятую вершину, затем C=index−1. Полный указатель равен max.`:`push записывает в свободное место, затем B=index+1. pop сначала C=index−1, чтобы попасть на занятую вершину. Полно при index>max.`,
    `После ${max} push полно, ещё один push ничего не меняет. После ${max} pop index=${initial}, следующий pop возвращает −1, не читая массив.`,
    'Поднимать указатель при push и опускать при pop нужно согласованно с тем, является он занятым или свободным.'
   ],trace('Положим 17, затем 29, затем снимем 29 и 17.', ['Операция','index после','Результат'],[['push(17)',initial+1,true],['push(29)',initial+2,true],['pop()',initial+1,29],['pop()',initial,17]]),[
    `После ${max-1} записей ещё свободна последняя ячейка ${max}, но эта проверка уже объявляет стек полным.`,
    occupied?'Первый push переводит index из 0 в −1 и пишет content[−1], что запрещено.':'Первый push пишет content[1], затем index=0; следующая запись content[0] запрещена.',
    occupied?'После одной записи pop возвращает вершину, но поднимает index до 2: стек не пуст и следующий pop читает неопределённое.':'После одной записи index=2; pop повышает до 3 и читает не вершину content[1].'
   ],{kind:'stack',max,occupied,initial});
 });

 attach('B-2024S-9',c=>{
  const v=variant(c),leftFirst=true,base=1+v,empty=base-1;
  const good=[String(empty),leftFirst?'v.right':'v.left',leftFirst?'v.left':'v.right'];
  const options=[good,[String(empty-1),good[1],good[2]],[good[0],good[2],good[1]],[good[0],good[1],good[1]]];
  return task(c,'Preorder через массивный стек',`Узел Node имеет info,left,right; отсутствующий ребёнок — undefined. Нужен обход корень, левое поддерево, правое поддерево. root определён. Массив stack[1…20] достаточен; ${base>1?`ячейки 1…${empty} зарезервированы и не используются; `:''}sp — занятая вершина, пустой стек имеет sp=${empty}. Дерево: корень 10; дети 20 слева и 30 справа; у 20 есть левый ребёнок 40. Заполните A,B,C.`,
   `○ preorder(Node: root)\n  Node[]: stack ← {undefined, …, undefined}\n  Node: v\n  integer: sp ← ${base}\n  stack[sp] ← root\n  while (sp ≠ ___A___)\n    v ← stack[sp]\n    sp ← sp - 1\n    output v.info\n    if (___B___ is not undefined)\n      sp ← sp + 1\n      stack[sp] ← ___B___\n    endif\n    if (___C___ is not undefined)\n      sp ← sp + 1\n      stack[sp] ← ___C___\n    endif\n  endwhile`,options,[
    'Пропуски задают пустую вершину и порядок помещения детей, а не сам порядок печати.',
    `stack — LIFO: последний помещённый ребёнок извлекается первым. После снятия единственного корня sp=${empty}.`,
    `A=${empty}. Первым помещаем ${good[1]}, вторым ${good[2]}, чтобы первым обработать требуемое поддерево. Каждый ребёнок добавляется лишь если определён.`,
    `После последнего узла sp=${empty}, while прекращается до чтения. На дереве из одного узла печатается только корень.`,
    'Порядок push обратен требуемому порядку посещения, потому что это стек, а не очередь.'
   ],trace('Стек записан от дна к вершине.', ['Действие','Стек после','Печать'],leftFirst?[['Снять 10, push 30,20','30,20',10],['Снять 20, push 40','30,40',20],['Снять 40','30',40],['Снять 30','∅',30]]:[['Снять 10, push 20,30','20,30',10],['Снять 30','20',30],['Снять 20, push 40','40',20],['Снять 40','∅',40]]),[
    `На листе sp становится ${empty}, но проверка ждёт ${empty-1}; следующая итерация читает пустую/зарезервированную ячейку.`,
    `После корня вершиной станет ${leftFirst?'30':'20'}, поэтому вывод начнёт не то поддерево.`,
    `У корня два разных ребёнка; дважды помещается ${leftFirst?'30':'20'}, а другой (${leftFirst?'20':'30'}) потерян.`
   ],{kind:'preorder',leftFirst,base,empty});
 });

 attach('B-2024S-10',c=>{
  const v=variant(c),values=[[11,28,36],[8],[17,23,42,59]][v],newValue=[47,19,61][v],tailVariant=v===1;
  const good=[tailVariant?'tail':'listHead','tmp.next'];
  const options=[good,['newNode',good[1]],[good[0],'listHead'],[good[0],'listHead.next']];
  return task(c,'Добавление в конец кольцевого списка',`ListElement имеет val,next. Исходное кольцо ${arr(values)}: последний next указывает на listHead; в пустом списке listHead=undefined. Insert добавляет ${newValue} после последнего, не теряя узлы. ${tailVariant?'tail — заранее сохранённая ссылка на последний узел, если список непуст.':'Внешней ссылки на хвост нет.'} Заполните A,B для всех пустых и непустых колец.`,
   `global: ListElement: listHead${tailVariant?'\nglobal: ListElement: tail':''}\n○ Insert(integer: newItem)\n  ListElement: tmp, newNode\n  newNode ← ListElement(newItem)\n  if (listHead is undefined)\n    listHead ← newNode\n    newNode.next ← newNode${tailVariant?'\n    tail ← newNode':''}\n  else\n    tmp ← listHead\n    while (${tailVariant?'tmp':'tmp.next'} is not ___A___)\n      tmp ← ___B___\n    endwhile\n    tmp.next ← newNode\n    newNode.next ← listHead${tailVariant?'\n    tail ← newNode':''}\n  endif`,options,[
    'Восстанавливаем остановку поиска хвоста и переход на следующий узел; новое кольцо обязано содержать все старые узлы.',
    'next хранит ссылку, не числовое значение. tmp — текущий узел поиска, newNode ещё не включён в старое кольцо.',
    tailVariant?'Останавливаемся при tmp=tail, поэтому A=tail. При движении B=tmp.next каждый раз переходим вперёд по старому кольцу.':'Хвост узнаётся по tmp.next=listHead: A=listHead. B=tmp.next двигает текущую ссылку, а не возвращает её к голове.',
    'Пустой случай образует самокольцо. Для одного узла поиск сразу заканчивается; для нескольких идёт до хвоста и не делает лишнего круга.',
    'Сначала старый хвост направляется на новый узел, затем новый на голову; цикл восстановлен.'
   ],trace(`После вставки порядок ${arr([...values,newValue])}, затем снова ${values[0]}.`,['Ссылка','До','После'],[['Старый хвост.next',values[0],newValue],['newNode.next','undefined',values[0]]]),[
    'newNode ещё не в старом кольце: поиск его никогда не встретит и будет бесконечно ходить по кругу.',
    `На кольце 11→28→36→11 tmp постоянно сбрасывается в голову 11 и не достигает хвоста 36.`,
    'На кольце 11→28→36→11 tmp застревает на 28, поскольку listHead.next всегда 28. Нужна ссылка от текущего tmp.'
   ],{kind:'circular',values,newValue,tailVariant});
 });

 attach('B-2024S-11',c=>{
  const v=variant(c),ascending=v!==1,data=[[14,7,19,3,11],[8,21,5,17,12],[9,9,4,16,2,13]][v],reverseScan=v===2;
  const good=[reverseScan?'size':'i + 1',ascending?'<':'>','data[i]'];
  const options=[good,[reverseScan?'size - 1':'i + 2',good[1],good[2]],[good[0],ascending?'>':'<',good[2]],[good[0],good[1],'data[i + 1]']];
  const a=data.slice(),rows=[];for(let i=0;i<a.length-1;i++){let p=i;for(let j=i+1;j<a.length;j++)if(ascending?a[j]<a[p]:a[j]>a[p])p=j;[a[i],a[p]]=[a[p],a[i]];rows.push([i+1,p+1,arr(a)]);}
  return task(c,'Selection sort: диапазон, сравнение, обмен',`Сортировка выбором должна упорядочить data=${arr(data)} ${ascending?'по возрастанию':'по убыванию'}; допускаются повторы. После прохода i первые i позиций окончательны. Заполните A,B,C; одинаковый C повторяется в обмене.`,
   `integer[]: data ← ${arr(data)}\ninteger: size ← the number of elements in data\ninteger: i, j, temp, minPos\nfor (increase i from 1 to size - 1 by 1)\n  minPos ← i\n  for (${reverseScan?'decrease j from ___A___ to i + 1':'increase j from ___A___ to size'} by 1)\n    if (data[j] ___B___ data[minPos])\n      minPos ← j\n    endif\n  endfor\n  temp ← ___C___\n  ___C___ ← data[minPos]\n  data[minPos] ← temp\nendfor`,options,[
    'Ищем экстремум только в неотсортированном хвосте и переносим его на позицию i.',
    'minPos — индекс лучшего кандидата; temp сохраняет вытесняемое значение, чтобы обмен не потерял число.',
    `minPos=i уже включает первый кандидат. ${reverseScan?'Сканирование начинается с size и идёт до i+1.':'Сканирование начинается с i+1 и идёт до size.'} Знак ${good[1]} выбирает ${ascending?'минимум':'максимум'}; C=data[i] — место назначения.`,
    'Внешний цикл кончается на size−1: последняя позиция после размещения остальных уже правильна. Равные элементы не меняют набор значений.',
    `Итог ${arr(a)} содержит ровно исходные элементы. Границы могут обходиться в обратном направлении без изменения цели.`
   ],trace('После каждого полного поиска выполняется один обмен.', ['i','minPos','data после'],rows),[
    reverseScan?'Пропускается последняя позиция. На {8,6,1} минимум 1 не рассматривается в первом проходе, и массив не сортируется.':ascending?'Пропускается сосед i+1. На {8,1,6} минимум 1 не рассматривается в первом проходе; итог {6,1,8} не отсортирован.':'Пропускается сосед i+1. На {1,8,6} максимум 8 не рассматривается в первом проходе; итог {6,8,1} не отсортирован по убыванию.',
    `На паре {2,7} обратный знак ставит ${ascending?'7':'2'} первым, против требуемого порядка.`,
    ascending?'Обмен с data[i+1] не закрепляет data[i]. На {3,1,2} сначала обменивает минимум сам с собой и в итоге оставляет 3 на первом месте.':'Обмен с data[i+1] не закрепляет data[i]. На {1,3,2} сначала обменивает максимум сам с собой и оставляет 1 на первом месте вместо 3.'
   ],{kind:'selection',ascending,data,reverseScan});
 });

 attach('B-2024S-13',c=>{
  const v=variant(c),reversed=v===1,pairs=v===2?[['[',']'],['(',')'],['{','}']]:[['(',')'],['{','}'],['[',']']];
  const shown=reversed?pairs.map(p=>p.slice().reverse()):pairs,openIndex=reversed?2:1,closeIndex=reversed?1:2;
  const good=['≠ c','stack.isEmpty()',`chars[${closeIndex}]`];
  const opt=[good,['= c',good[1],good[2]],[good[0],'not stack.isEmpty()',good[2]],[good[0],good[1],`chars[${openIndex}]`]];
  const example=['{[()]}','[({})]','({[]})'][v],stack=[],rows=[];
  const closing=Object.fromEntries(pairs);for(const ch of example){if(closing[ch])stack.push(ch);else stack.pop();rows.push([ch,stack.join('')||'∅']);}
  return task(c,'Парные скобки: тип и остаток стека',`balanced получает только скобки (),[],{} и возвращает true тогда и только тогда, когда пары правильно вложены и все закрыты. Stack() создаёт пустой LIFO, pop снимает вершину, isEmpty проверяет пустоту. Таблица brackets: ${shown.map(arr).join(', ')}; открывающая находится в столбце ${openIndex}. Пример строки ${example}. Заполните A,B,C.`,
   `global: character[][]: brackets ← {${shown.map(p=>arr(p.map(ch=>'"'+ch+'"'))).join(', ')}}\n○ boolean: balanced(character[]: expr)\n  Stack: stack ← Stack()\n  character: c, top\n  for (c in expr)\n    if (isOpening(c))\n      stack.push(c)\n    else\n      if (stack.isEmpty())\n        return false\n      endif\n      top ← stack.pop()\n      if (getClosing(top) ___A___)\n        return false\n      endif\n    endif\n  endfor\n  return ___B___\n○ boolean: isOpening(character: c)\n  character[]: chars\n  for (chars in brackets)\n    if (chars[${openIndex}] = c)\n      return true\n    endif\n  endfor\n  return false\n○ character: getClosing(character: c)\n  character[]: chars\n  for (chars in brackets)\n    if (chars[${openIndex}] = c)\n      return ___C___\n    endif\n  endfor\n  return undefined`,opt,[
    'Нужно связать три проверки: совпадение типа пары, пустой стек в конце и правильный столбец закрывающей.',
    'top — последняя незакрытая открывающая. chars — одна строка таблицы, индексы 1,2 обозначают столбцы, не типы скобок.',
    `Несовпадение закрывающей — отказ, значит A=≠c. После всех символов успех только при пустоте B. Закрывающая лежит в chars[${closeIndex}], это C.`,
    'Пустая строка допустима и сбалансирована. Закрывающая при пустом стеке даёт false до pop; незакрытый остаток также false.',
    'Порядок столбцов может измениться; узнавать их надо по описанию, а не по памяти.'
   ],trace('Закрывающая снимает ровно последнюю открывающую того же типа.', ['c','Стек после'],rows),[
    'Строка () при закрытии даёт равенство ожидаемой ) и c. Этот вариант отказывает именно правильной паре.',
    'Строка ( оставляет непустой стек и ошибочно даёт true; пустая строка ошибочно даёт false.',
    `Для () getClosing('(') возвращает '(' вместо ')'; правильная строка отвергается.`
   ],{kind:'brackets',shown,openIndex,closeIndex,example});
 });

 attach('B-2024A-2',c=>{
  const v=variant(c),digit=[3,7,2][v],group=[3,4,5][v],prod=[143,257,412][v],quantity=[11,14,18][v];
  const good=[`prodId mod 10 = ${digit}`,`quantity ÷ ${group}`];
  const opt=[good,[`prodId ÷ 10 = ${digit}`,good[1]],[good[0],`quantity mod ${group}`],[good[0],`quantity ÷ ${group} + 1`]];
  return task(c,'Купоны: последняя цифра и полные группы',`coupon принимает положительные prodId,quantity. Только товар с последней десятичной цифрой ${digit} получает один купон за каждые ${group} купленных единиц; неполная группа не награждается. Пример prodId=${prod}, quantity=${quantity}. Вставьте A,B для всех покупок.`,
   `○ integer: coupon(integer: prodId, integer: quantity)\n  integer: coupons ← 0\n  if (___A___)\n    coupons ← ___B___\n  endif\n  return coupons`,opt,[
    'Условие допуска товара отдельно от формулы числа купонов. Неподходящий ID всегда оставляет 0.',
    'prodId — десятичная запись, quantity — размер покупки. mod 10 извлекает последнюю цифру; ÷ по размеру группы считает полные группы.',
    `A проверяет prodId mod 10=${digit}; B=quantity÷${group}. Прибавлять купон за остаток нельзя.`,
    `quantity=${group-1} даёт 0, ${group} даёт 1, ${group+1} всё ещё 1. Циклов нет; одна проверка и return.`,
    'Одинаковая цифра и размер группы могут совпадать численно, но выполняют разные роли.'
   ],trace(`${prod}=${Math.floor(prod/10)}×10+${digit}; ${quantity}=${Math.floor(quantity/group)}×${group}+${quantity%group}.`,['prodId','quantity','Купоны'],[[prod,quantity,Math.floor(quantity/group)],[prod+1,quantity,0],[prod,group-1,0],[prod,group,1]]),[
    `Для ID=${prod} последняя цифра подходит, но частное ${Math.floor(prod/10)} не равно ${digit}; купоны потеряны.`,
    `Для quantity=${group} остаток 0, хотя есть одна полная группа и нужен 1 купон.`,
    `Для quantity=${group-1} выдаёт 1 вместо 0; награждает ещё не собранную группу.`
   ],{kind:'coupon',digit,group,prod,quantity});
 });

 attach('B-2024A-3',c=>{
  const v=variant(c),a=[[8,26,14,35,31,19],[-12,-4,-18,-2,-7,-9],[42,16,38,9,51,47]][v],reverse=v===2;
  const good=['array[i] > max1','max2 ← array[i]'];
  const opt=[good,['array[i] > max2',good[1]],[good[0],'max1 ← array[i]'],['array[i] < max1',good[1]]];
  let m1=-Infinity,m2=-Infinity;const rows=[];for(const x of (reverse?a.slice().reverse():a)){if(x>m1){m2=m1;m1=x}else if(x>m2)m2=x;rows.push([x,String(m1),m2===-Infinity?'−∞':m2]);}
  return task(c,'Второй максимум за один проход',`array=${arr(a)} содержит не менее двух различных целых, без повторов. Программа должна вывести второй по величине элемент, в том числе на отрицательных массивах. Заполните A,B; −∞ меньше любого целого.`,
   `integer[]: array ← ${arr(a)}\ninteger: max1 ← -∞\ninteger: max2 ← -∞\ninteger: i\nfor (${reverse?'decrease i from the number of elements in array to 1':'increase i from 1 to the number of elements in array'} by 1)\n  if (___A___)\n    max2 ← max1\n    max1 ← array[i]\n  elseif (array[i] > max2)\n    ___B___\n  endif\nendfor\noutput max2`,opt,[
    'max1,max2 должны хранить два наибольших среди уже просмотренных, а не последние два входа.',
    '−∞ обозначает отсутствие кандидата. Новый чемпион сначала вытесняет прежнего в max2, и только затем записывается в max1.',
    'A сравнивает с max1. Если чемпион не побит, но второе место улучшено, B обновляет только max2.',
    'Минимум два различных элемента гарантирует настоящее второе место после полного прохода. Направление просмотра не меняет ответ.',
    `Финальная пара ${m1},${m2}; шаги обновления обязаны сохранить оба значения.`
   ],trace('После каждого элемента записываем оба места.', ['x','max1','max2'],rows),[
    'После первого 9 имеем max1=9, max2=−∞. Следующий 3 больше max2 и ошибочно входит в ветвь нового чемпиона: max1=3, max2=9. На паре 9,3 выводится 9 вместо 3.',
    'На последовательности 9,3 второй элемент улучшает только max2. Этот вариант перезаписывает max1=3, оставляя max2=−∞; выводится несуществующий кандидат вместо 3.',
    'Первый элемент не меньше −∞, поэтому не входит в первую ветвь: max1 остаётся −∞ и настоящего чемпиона никогда не получает.'
   ],{kind:'secondMax',a,reverse});
 });

 attach('B-2024A-4',c=>{
  const v=variant(c),n=[180,252,198][v],whileForm=v===1;
  const good=['num mod i = 0','num > 1'];
  const opt=[good,['num mod i ≠ 0',good[1]],[good[0],'num ≥ 1'],['num > 1','num mod i = 0']];
  let num=n,i=2;const rows=[],factors=[];while(num>1){if(num%i===0){const old=num;num/=i;factors.push(i);rows.push([old,i,num, num>1?'×':'конец']);}else i++;}
  const body='    if (___A___)\n      num ← num ÷ i\n      output i\n      if (___B___)\n        output "×"\n      endif\n    else\n      i ← i + 1\n    endif';
  return task(c,'Простые множители: повтор и завершение',`primeFactors получает num>1 и печатает простые множители с повторениями, разделяя их знаком × без последнего ×. Пример num=${n}. Заполните A,B; после успешного деления i не меняется.`,
   `○ primeFactors(integer: num)\n  integer: i ← 2\n${whileForm?'  while (___B___)\n'+body+'\n  endwhile':'  do\n'+body+'\n  while (___B___)'}`,opt,[
    'Пропуски управляют точным делением и наличием ещё не извлечённых множителей.',
    'num — оставшийся множитель всего числа; i — пробный делитель. mod=0 означает деление без потери остатка.',
    'A=num mod i=0. B=num>1 используется и для продолжения, и для разделителя. При удаче повторяем тот же i, при неудаче увеличиваем.',
    'После последнего извлечения num=1. Разделитель больше не нужен, цикл прекращается. Даже простой вход, например 7, должен в конце разделиться на самого себя.',
    `Произведение ${factors.join('×')}=${n}; меньшие множители извлекаются полностью, поэтому составной i уже не может делить остаток.`
   ],trace('Показываем успешные деления; между ними кандидат растёт при ненулевом остатке.', ['num до','i','num после','Разделитель'],rows),[
    'Для num=12 и i=2 точное деление отвергается. Затем на i=5 делит 12÷5=2 с потерей остатка, печатает непростой для 12 множитель 5.',
    'После num=1 продолжает цикл и печатает лишний ×; никакой i≥2 уже не делит 1, поэтому i растёт бесконечно.',
    'Для num=5 сначала без проверки остатка делит 5÷2=2 и печатает 2; затем условие остановки зависит от делимости, а не завершённости.'
   ],{kind:'factors',n,whileForm});
 });

 attach('B-2024A-8',c=>{
  const v=variant(c),higher=v!==1;
  const schedules=[
   [['A',3],['B',2],['C',1],['D',1],null,['E',1],null,['F',2],['G',3],['H',1]],
   [['A',1],['B',2],['C',3],['D',3],null,null,['E',3],['F',2],null,['G',1],['H',3]],
   [['A',2],['B',1],['C',3],null,['D',1],['E',2],null,['F',3],['G',1],['H',2]]
  ],ops=schedules[v];
  function run(policy){let q=[],clock=0;const removed=[],rows=[];const compare=(a,b)=>policy==='fifo'?a.t-b.t:policy==='reverse'?(higher?b.p-a.p:a.p-b.p)||a.t-b.t:(higher?a.p-b.p:b.p-a.p)||(policy==='lifo'?b.t-a.t:a.t-b.t);
   for(const op of ops){if(op)q.push({s:op[0],p:op[1],t:clock++});else{q.sort(compare);removed.push(q.shift().s);}rows.push([op?`enqueue(${op.join(',')})`:'dequeue (без печати)',q.map(x=>x.s+':'+x.p).join(', ')]);}q.sort(compare);return{out:q.map(x=>x.s),removed,rows};}
  const right=run('correct'),bad=[run('lifo'),run('reverse'),run('fifo')];
  const options=[right.out,...bad.map(x=>x.out)].map(x=>x.map(s=>'"'+s+'"').join(', '));
  return task(c,'Priority queue: полный порядок вывода',`PrioQueue первоначально пуста. ${higher?'Меньшее':'Большее'} число prio означает более высокий приоритет, при равенстве первым извлекается раньше добавленный элемент (FIFO). enqueue добавляет, dequeue удаляет и возвращает лучший, size — число элементов. Каков полный вывод финального цикла?`,
   `○ prioSched()\n  PrioQueue: queue ← PrioQueue()\n${ops.map(x=>x?`  queue.enqueue("${x[0]}", ${x[1]})`:'  queue.dequeue() // returned value is ignored').join('\n')}\n  while (queue.size() ≠ 0)\n    output queue.dequeue()\n  endwhile`,options,[
    'Нужна только последовательность печати последнего цикла; ранние dequeue меняют очередь без печати.',
    'Приоритет сравнивается первым, время добавления — только при равенстве. Удалённый элемент больше не существует в очереди.',
    `Обрабатываем операции по порядку, не сортируем все добавления задним числом. Ранние удаления: ${right.removed.join(', ')}.`,
    `Добавлено ${ops.filter(Boolean).length}, удалено без печати ${ops.filter(x=>!x).length}, останется ${right.out.length}. Цикл заканчивается при size=0.`,
    'Одинаковые приоритеты не позволяют поменять порядок: правило FIFO сохраняется и после новых добавлений.'
   ],trace('Состояние после каждой операции; порядок записи здесь — состояние хранилища, не ещё один вывод.', ['Операция','Сохранённые элементы s:prio'],right.rows),bad.map((x,i)=>{
    const k=x.out.findIndex((s,j)=>s!==right.out[j]);return `Использует ${['LIFO при равенстве','обратное направление приоритета','обычный FIFO без приоритетов'][i]}. На позиции ${k+1} печатает ${x.out[k]}, но по правилам должен ${right.out[k]}.`;
   }),{kind:'priority',higher,ops});
 });

 attach('B-2024A-9',c=>{
  const v=variant(c),n=6,edges=[[[1,2],[1,4],[2,3],[2,5],[4,5],[5,6]],[[1,3],[1,5],[2,3],[2,4],[4,6],[5,6]],[[1,2],[1,6],[2,4],[3,4],[3,5],[5,6]]][v],start=[1,3,6][v],descending=v===1;
  const graph=Array.from({length:n},()=>Array(n).fill(0));for(const [a,b]of edges)graph[a-1][b-1]=graph[b-1][a-1]=1;
  const order=Array.from({length:n},(_,i)=>descending?n-i:i+1),visited=new Set(),out=[],rows=[];
  function dfs(k,depth=0){visited.add(k);out.push(k);rows.push([k,depth,[...visited].join(', ')]);for(const i of order)if(graph[k-1][i-1]&&!visited.has(i))dfs(i,depth+1);}dfs(start);
  const swapped=out.slice();[swapped[1],swapped[2]]=[swapped[2],swapped[1]];const last=out.slice();[last[n-2],last[n-1]]=[last[n-1],last[n-2]];
  const early=[start,...out.slice(1).reverse()],options=[out,swapped,last,early].map(a=>a.join(', '));
  return task(c,'Рекурсивный DFS: последовательность вершин',`Граф неориентированный и связный, graph[i][j]=1 означает ребро. Все visited изначально false. Вызов traverse(${start}) печатает вершину при первом входе; соседей проверяют ${descending?'от 6 к 1':'от 1 к 6'}. Каков полный порядок вывода?`,
   `global: integer: n ← 6\nglobal: integer[][]: graph ← {${graph.map(arr).join(',\n  ')}}\nglobal: boolean[]: visited ← {false, false, false, false, false, false}\n○ traverse(integer: k)\n  integer: i\n  visited[k] ← true\n  output k\n  for (${descending?'decrease i from n to 1':'increase i from 1 to n'} by 1)\n    if (graph[k][i] = 1 and visited[i] = false)\n      traverse(i)\n    endif\n  endfor\ntraverse(${start})`,options,[
    'Нужно выполнить именно глубинную рекурсию, не сортировку номеров и не обход по уровням.',
    'graph — матрица смежности; visited запрещает повторный вход по обратному ребру. k — вершина текущего вызова, i — очередной сосед.',
    `Сначала печатаем ${start}; затем рекурсивно полностью обрабатываем первого непосещённого соседа, и только после возврата продолжаем цикл родителя.`,
    'Каждая вершина помечается до рекурсии. На циклах графа повторов нет; конечное число непосещённых вершин уменьшается до нуля.',
    'Глубина означает число незавершённых родительских вызовов; при возврате сама вершина не печатается повторно.'
   ],trace('Только события первого входа, а не возврата.', ['Вершина','Глубина','visited после'],rows),options.slice(1).map(s=>{
    const proposed=s.split(', ').map(Number),k=proposed.findIndex((x,i)=>x!==out[i]);return `После префикса ${out.slice(0,k).join(', ')} следующим рекурсивным входом должен быть ${out[k]}, а не ${proposed[k]}; порядок соседей и незавершённый вызов нельзя переставлять.`;
   }),{kind:'dfs',graph,start,descending});
 });

 attach('B-2024A-10',c=>{
  const v=variant(c),values=[['A','B','C'],['D','E','F','G'],['H','I','J','K','L']][v],pos=[2,4,6][v],value=['X','Y','Z'][v],counted=v===1;
  const options=[['prev.next'],['listHead.next'],['prev.next.next'],['prev']];
  return task(c,'Вставка в позицию односвязного списка',`ListNode имеет val,next; последний next=undefined. Исходный список ${arr(values)}, listHead ссылается на первый узел. addNode(pos,val) должен вставить новый узел на позицию pos (1…длина+1), сохраняя все старые; пример pos=${pos}, val="${value}". Заполните A. Функция должна работать и для головы, и для конца.`,
   `global: ListNode: listHead\n○ addNode(integer: pos, character: val)\n  ListNode: prev, newNode\n  integer: i\n  newNode ← ListNode()\n  newNode.val ← val\n  if (pos = 1)\n    newNode.next ← listHead\n    listHead ← newNode\n  else\n    prev ← listHead\n${counted?'    i ← 1\n    while (i < pos - 1)\n      prev ← prev.next\n      i ← i + 1\n    endwhile':'    for (increase i from 2 to pos - 1 by 1)\n      prev ← prev.next\n    endfor'}\n    newNode.next ← prev.next\n    ___A___ ← newNode\n  endif`,options,[
    'Пропуск — место записи ссылки на новый узел, не значение узла. До него уже сохранён старый хвост в newNode.next.',
    'prev ссылается на узел в позиции pos−1. newNode.next должен вести на прежний узел позиции pos или undefined при добавлении в конец.',
    'Нужно изменить исходящую ссылку предшественника: A=prev.next. Присваивание prev=newNode меняет только локальную переменную, не список.',
    'Для pos=1 отдельная ветвь меняет голову. Для pos=2 цикл пуст. При pos=длина+1 prev — последний; его next=undefined допустимо сохранить.',
    `Получаем ${arr([...values.slice(0,pos-1),value,...values.slice(pos-1)])}. Ни один старый узел не исчез.`
   ],trace('Две записи сшивают новый узел между предшественником и прежним хвостом.', ['Поле','Новое значение'],[['newNode.next',values[pos-1]||'undefined'],['prev.next',value]]),[
    'На A→B→C→D, pos=4 это перезапишет ссылку головы A→B на A→X: B,C исчезнут из достижимого списка.',
    'На A→B→C, pos=2 сначала X.next=B, затем B.next=X: возникает цикл X↔B, а A.next остаётся B. При вставке в конец обращение к undefined.next ещё и запрещено.',
    'Изменяет только локальную ссылку prev. Поле старого предшественника остаётся прежним, новый узел недостижим от головы.'
   ],{kind:'insertList',values,pos,value,counted});
 });

 attach('B-2024A-11',c=>{
  const v=variant(c),a=[[8,3,7,1,5],[4,9,2,6,1],[12,7,7,3,9,2]][v],ascending=v!==1;
  const good=['swap A[k] and A[k - 1]','k ← k - 1'];
  const options=[good,['A[k] ← A[k - 1]',good[1]],['swap A[i] and A[i - 1]',good[1]],[good[0],'k ← k + 1']];
  const data=a.slice(),rows=[];for(let i=1;i<data.length;i++){let k=i;while(k>0&&(ascending?data[k-1]>data[k]:data[k-1]<data[k])){[data[k],data[k-1]]=[data[k-1],data[k]];k--;}rows.push([i+1,arr(data)]);}
  return task(c,'Insertion sort соседними обменами',`sort упорядочивает A=${arr(a)} ${ascending?'по возрастанию':'по убыванию'}, сохраняя повторы. Уже упорядоченный префикс расширяется на один элемент; текущий элемент движется влево через соседние обмены. Заполните A,B в теле while.`,
   `○ sort(integer[]: arg)\n  integer[]: A ← arg\n  integer: i, k\n  for (increase i from 2 to the number of elements in A by 1)\n    k ← i\n    while (k > 1)\n      if (A[k - 1] ${ascending?'≤':'≥'} A[k])\n        exit the while block\n      endif\n      ___A___\n      ___B___\n    endwhile\n  endfor\n  output A`,options,[
    'Внутренний цикл восстанавливает порядок в префиксе 1…i; менять нужно текущую позицию k, а не неподвижную i.',
    'i — конец нового префикса; k — место движущегося элемента. swap сохраняет оба числа, одностороннее присваивание — нет.',
    'После нарушения порядка меняем A[k] с A[k−1], затем уменьшаем k. Повтор сравнивает тот же движущийся элемент с новым левым соседом.',
    'k уменьшается до 1 или останавливается на упорядоченной паре. Поэтому A[0] никогда не читается; равные элементы уже допустимы.',
    `Вывод ${arr(data)}. Элементы не копируются поверх друг друга и не теряются.`
   ],trace('Состояния после завершения каждой вставки.', ['i','A после'],rows),[
    `На паре {${ascending?'7, 2':'2, 7'}} копирует соседа и превращает оба элемента в ${ascending?'7':'2'}, теряя другой.`,
    `На тройке ${ascending?'{3, 2, 1}':'{1, 2, 3}'} после второго прохода элемент должен сделать два шага влево. Обмен неподвижных i,i−1 повторно возвращает его назад, вместо размещения в голове.`,
    'После нарушения порядок k растёт, а не уменьшается. На двух элементах k становится 3 и следующее сравнение читает A[3] вне массива.'
   ],{kind:'insertionSort',a,ascending});
 });

 attach('B-2025S-1',c=>{
  const v=variant(c),good=v===0?['year mod 400 = 0','true','year mod 100 = 0']:v===1?['year mod 4 ≠ 0','false','year mod 100 = 0']:['year mod 100 ≠ 0','year mod 4 = 0','year mod 400 ≠ 0'];
  const options=v===0?[good,['year mod 100 = 0','true','year mod 400 = 0'],[good[0],'false',good[2]],[good[0],good[1],'year mod 100 ≠ 0']]:v===1?[good,['year mod 4 = 0',good[1],good[2]],[good[0],'true',good[2]],[good[0],good[1],'year mod 400 = 0']]:[good,['year mod 100 = 0',good[1],good[2]],[good[0],'true',good[2]],[good[0],good[1],'year mod 400 = 0']];
  const code=v===0?'  elseif (year mod 4 = 0)\n    return true\n  else\n    return false':v===1?'  else\n    return true':'  else\n    return true';
  return task(c,'Високосный год: приоритет исключений',`Григорианский календарь: год, кратный 400, високосный; остальные годы, кратные 100, не високосные; среди прочих високосны кратные 4. year — положительное целое. Заполните A,B,C; порядок ветвей задан кодом.`,
   `○ boolean: isLeapYear(integer: year)\n  if (___A___)\n    return ___B___\n  elseif (___C___)\n    return ${v===1?'year mod 400 = 0':'false'}\n${code}\n  endif`,options,[
    'Нужно правильно упорядочить обычное правило и исключения, а не назвать правило кратности четырём.',
    'mod=0 означает кратность. if/elseif выбирает первую истинную проверку; return сразу заканчивает функцию.',
    v===0?'Сначала разрешаем кратность 400, затем запрещаем остальные столетия, затем проверяем 4.':v===1?'Сначала отбрасываем некратные 4. Среди оставшихся столетий требуется кратность 400, все не-столетия уже подходят.':'Сначала обычные не-столетия возвращают проверку кратности 4. Среди столетий отбрасываем некратные 400, остальные подходят.',
    'Проверяем 2000 (true), 2100 (false), 2028 (true), 2029 (false). Циклов нет; все положительные года имеют результат.',
    'Разные порядки ветвей требуют разных условий: один и тот же шаблон нельзя переносить без чтения ветвей.'
   ],trace('Проверяем все четыре класса годов.', ['year','mod 400','mod 100','mod 4','Ожидается'],[2000,2100,2028,2029].map(y=>[y,y%400,y%100,y%4,y%400===0||(y%100!==0&&y%4===0)])),v===0?[
    '2100 кратен 100, но не 400: первая ветвь ошибочно возвращает true.',
    '2000 кратен 400: первая ветвь ошибочно возвращает false.',
    '2028 не столетие: ошибочно отбрасывает его во второй ветви до проверки кратности 4.'
   ]:v===1?[
    '2028 кратен 4: первая ветвь ошибочно возвращает false.',
    '2029 не кратен 4: первая ветвь ошибочно возвращает true.',
    '2100 уже прошёл фильтр по 4, но не кратен 400 и не попадает во вторую ветвь: else ошибочно даёт true.'
   ]:[
    '2100 кратен 100 и 4: первая ветвь ошибочно возвращает true, не проверяя исключение по 400.',
    '2029 не столетие, но и не кратен 4: безусловное true ошибочно принимает его.',
    '2000 кратен 400: вторая ветвь ошибочно возвращает false.'
   ],{kind:'leap',branch:v});
 });

 attach('B-2025S-2',c=>{
  const v=variant(c),n=[28,12,6][v],upper=v===2?'n - 1':'half',descending=v===1;
  const good=['n mod k = 0','sum ← sum + k'];
  const options=[good,['n mod k ≠ 0',good[1]],[good[0],'sum ← sum + 1'],['n mod k ≠ 0','sum ← sum + 1']];
  const ks=[];let sum=0;for(let k=1;k<=(v===2?n-1:Math.floor(n/2));k++)if(n%k===0){sum+=k;ks.push([k,sum]);}if(descending){ks.reverse();sum=0;ks.forEach(row=>{sum+=row[0];row[1]=sum;});}
  return task(c,'Совершенное число: делители и сумма',`isPerfect(n) получает целое n≥1. Совершенное число равно сумме всех своих положительных делителей, кроме самого n. Пример n=${n}. Выберите A,B. Порядок обхода и верхняя граница явно заданы.`,
   `○ boolean: isPerfect(integer: n)\n  integer: sum ← 0\n  integer: half ← n ÷ 2\n  integer: k\n  for (${descending?'decrease k from half to 1':`increase k from 1 to ${upper}`} by 1)\n    if (___A___)\n      ___B___\n    endif\n  endfor\n  return sum = n`,options,[
    'Складываем значения собственных делителей, а не считаем их количество и не складываем неделители.',
    'k — кандидат в делители; n mod k=0 означает точную делимость. sum начинается с 0 и не включает само n.',
    'A выбирает делители нулевым остатком, B прибавляет сам k. Проверка sum=n выполняется после всего цикла.',
    'Для n=1 цикл пуст, sum=0 и результат false. Любой собственный делитель n≥2 не больше n÷2; обход до n−1 тоже допустим, но дольше.',
    `В примере сумма ${sum}, результат ${sum===n}. Выражение суммы не зависит от направления обхода.`
   ],trace('Показываем только принятые делители.', ['k','sum после'],ks),[
    'При n=6 делители 1,2,3 должны дать 6. В обходе до 3 неделителей нет, ошибочная сумма 0; при обходе до 5 сумма неделителей 4+5=9.',
    'При n=6 считает три делителя и получает sum=3 вместо 1+2+3=6.',
    'При n=6 сумма счётчика неделителей равна 0 (до half) или 2 (до n−1), но не 6.'
   ],{kind:'perfect',n,descending,full:v===2});
 });

 attach('B-2025S-3',c=>{
  const v=variant(c),x=[84,45,96][v],y=[30,75,36][v],out=[],rows=[];let m=x,n=y;
  while(m!==n){const old=[m,n];if(m>n)m-=n;else n-=m;out.push([m,n]);rows.push([old.join(', '),old[0]>old[1]?`m←${old[0]}−${old[1]}`:`n←${old[1]}−${old[0]}`,[m,n].join(', ')]);}
  const show=a=>a.map(p=>p.join(', ')).join('\n'),options=[show(out),show([[x,y],...out]),show(out.map(p=>p.slice().reverse())),show(out.slice(0,-1))];
  return task(c,'НОД вычитанием: все строки вывода',`GCD принимает положительные x,y. При вызове GCD(${x}, ${y}) каждый output печатает m,n на новой строке. Выберите всю последовательность напечатанных пар, а не только возвращённый НОД. Исходная пара не печатается отдельно.`,
   `○ integer: GCD(integer: x, integer: y)\n  integer: m ← x\n  integer: n ← y\n  while (m ≠ n)\n    if (m > n)\n      m ← m - n\n    else\n      n ← n - m\n    endif\n    output m, n\n  endwhile\n  return m\nGCD(${x}, ${y})`,options,[
    'Следим за местом output: оно после изменения одной переменной и до следующей проверки while.',
    'm,n — текущие положительные величины. Вычитание меньшей из большей сохраняет общие делители; порядок столбцов всегда m,n.',
    `Начало m=${x},n=${y}. На каждом шаге меняем только большую переменную, затем печатаем новую пару. Нельзя одновременно обновлять обе.`,
    `Последняя пара ${m},${n} тоже печатается; следующая проверка уже ложна. Сумма m+n строго уменьшается до равенства.`,
    `Возвращается ${m}, но return не создаёт дополнительной строки output.`
   ],trace('Одна строка таблицы — одна строка вывода.', ['До','Вычитание','После / output'],rows),[
    `Добавляет ${x},${y} до первой операции, хотя такой output отсутствует. Первая настоящая строка ${out[0].join(', ')}.`,
    `Переставляет столбцы: первая строка должна быть ${out[0].join(', ')}, не ${out[0].slice().reverse().join(', ')}.`,
    `Не печатает последнюю пару ${m},${n}; условие проверяется после этой печати, не перед ней.`
   ],{kind:'gcdTrace',x,y});
 });

 attach('B-2025S-4',c=>{
  const v=variant(c),radix=[2,3,2][v],input=[101101,120102,1100101][v],placeAfter=v!==2;
  const good=['remainder × place',`${radix} × place`];
  const options=[good,[`${radix} × place`,good[1]],['n × place',good[1]],[good[0],'10 × place']];
  let n=input,place=1,value=0;const rows=[];while(n>0){const before=n,d=n%10;n=Math.floor(n/10);value+=d*place;rows.push([before,d,place,d*place,value]);place*=radix;}
  const code=placeAfter?'    decimal ← decimal + ___A___\n    place ← ___B___':'    integer: contribution ← ___A___\n    place ← ___B___\n    decimal ← decimal + contribution';
  return task(c,'Запись цифр и веса разрядов',`convert получает неотрицательное десятичное целое number, чьи цифры принадлежат 0…${radix-1}, и трактует его запись как число основания ${radix}. Пример number=${input}. Извлекаем цифры десятичной записи по 10, оцениваем их по основанию ${radix}. Выберите A,B.`,
   `○ integer: convert(integer: number)\n  integer: decimal ← 0\n  integer: place ← 1\n  integer: n ← number\n  integer: remainder\n  while (n > 0)\n    remainder ← n mod 10\n    n ← n ÷ 10\n${code}\n  endwhile\n  return decimal`,options,[
    'Хранимая десятичная запись и основание её смысла различаются. Нужно заполнить вклад цифры и переход к следующему весу.',
    'remainder — снятая справа цифра; n — оставшаяся запись после удаления; place — вес текущего разряда; decimal — сумма уже оценённых.',
    `A=remainder×place. Первый вес 1; каждый следующий умножается на ${radix}, поэтому B=${radix}×place. Вклад вычисляется до изменения веса.`,
    'При number=0 цикл пуст и ответ 0. Нулевая цифра даёт нулевой вклад, но следующий вес всё равно растёт. n уменьшается делением на 10.',
    `В примере сумма вкладов ${value}. Вес не надо умножать на основание хранения 10.`
   ],trace('Снимаем цифры справа и записываем их вклад до роста веса.', ['n до','Цифра','place','Вклад','decimal после'],rows),[
    `При number=10 младшая цифра 0 должна дать 0, но прибавляется ${radix}; сумма становится неверной.`,
    'При number=1 после удаления цифры n=0, поэтому вклад 0 вместо 1. Оставшаяся запись не заменяет снятую цифру.',
    `При number=10 старший вес становится 10 вместо ${radix}; возвращает 10 вместо ${radix}.`
   ],{kind:'encoded',radix,input,placeAfter});
 });

 attach('B-2025S-6',c=>{
  const v=variant(c),x=[0b10110110,0b01101101,0b11001010][v],xorFirst=v===1,good=['>>','y ^ z'];
  const options=[good,['<<',good[1]],[good[0],'y | z'],[good[0],'y & z']];
  let y=xorFirst?0:x,z=x;const rows=[];while(z!==0){const oldY=y,oldZ=z;if(xorFirst){y^=z;z>>>=1;}else{z>>>=1;y^=z;}rows.push([bits(oldZ),bits(z),bits(oldY),bits(y)]);}
  return task(c,'Код Грея: сдвиг и накопление XOR',`GrayBiCon переводит восьмибитный код Грея x в двоичный: каждый выходной бит равен XOR всех битов Грея от старшего до данной позиции. Пример x=${bits(x)}. &, |, ^ — AND, OR, XOR; сдвиги логические, слева/справа вставляется 0, выпавшие биты теряются. Выберите A,B для любых восьмибитных x.`,
   `○ bit8: GrayBiCon(bit8: x)\n  bit8: y ← ${xorFirst?'00000000':'x'}\n  bit8: z ← x\n  while (z ≠ 00000000)\n${xorFirst?'    y ← ___B___\n    z ← z ___A___ 1':'    z ← z ___A___ 1\n    y ← ___B___'}\n  endwhile\n  return y`,options,[
    'Нужно восстановить направление доставки старших битов и операцию накопления их чётности.',
    `z — сдвигаемая копия входа, y — накопитель. XOR даёт 1 для разных битов, 0 для одинаковых; исходный y=${xorFirst?'0':'x'}.`,
    xorFirst?'Сначала включаем текущий z в y через XOR, затем сдвигаем z вправо. Нулевой y позволяет включить исходный x ровно один раз.':'Исходный x уже в y. Сначала сдвигаем z вправо, затем XOR добавляет следующую копию без повторного включения x.',
    'Правый сдвиг за не более восьми шагов приводит z к 0. Для x=0 цикл пуст и y=0. XOR с нулём ничего не меняет.',
    `Получено ${bits(y)}; обратная проверка binary ^ (binary >> 1) = ${bits(y^(y>>>1))}, исходный код Грея.`
   ],trace('Порядок двух операций соответствует показанному начальному y.', ['z до','z после','y до','y после'],rows),[
    'Для x=00000010 накопленные левые сдвиги дают 11111110, а правильный выход 00000011: вклады идут не к младшим разрядам.',
    'Для x=00000011 OR оставляет 00000011, хотя XOR исходного 3 и его правого сдвига 1 должен дать 00000010.',
    `Для x=00000001 AND даёт ноль ${xorFirst?'с самого первого шага, так как начальный y=0':'при сдвиге z в 0'}, хотя правильный выход 00000001.`
   ],{kind:'gray',x,xorFirst});
 });
})();
