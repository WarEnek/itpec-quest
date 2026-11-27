/* Question-specific algorithm lessons; no chapter or legacy family fallback. */
(()=>{
 'use strict';
 const {register,fmt}=QuestLessons;
 const steps=a=>a.map((text,i)=>({title:'Шаг '+(i+1),text}));
 const v=(c,n=3)=>((Number(c.seed)-1+({method:0,transfer:1,proof:2}[c.role]||0))%n+n)%n;
 const take=(c,a)=>a[v(c,a.length)];
 const list=a=>'['+a.join(', ')+']';
 const seq=a=>a.join(' → ');
 function make(title,prompt,answer,wrong,explain,code){
  answer=String(answer);wrong=[...new Set(wrong.map(String))].filter(x=>x!==answer);
  if(wrong.length<2)throw Error('Insufficient authored distractors: '+title);
  return{title,prompt,answer,wrong,steps:steps(explain),...(code?{code}:{})};
 }
 const bit=n=>n.toString(2).padStart(8,'0');
 const digits=n=>String(n).split('').map(Number);
 const shuffle=(a,c)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=c.int(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};

 register('B-2024S-1',{mechanism:'descending-inclusive-grade-elseif',solution:steps([
  'Таблица включает 80 в диапазон D и 50 в диапазон P. Поэтому знак A должен быть ≥, а не >: иначе обе границы попадут в неверные ветви.',
  'Если score ≥ 80, присваивается D и остальные ветви elseif/else уже не выполняются. После ложного первого условия известно score < 80.',
  'Вторая проверка score ≥ 50 теперь выделяет 50…79: B = P. В else остаётся 0…49: C = F. Получаем вариант e.'
 ]),generate:c=>{
  const [lo,hi,values]=take(c,[[45,75,[75,45,44]],[60,88,[89,87,59]],[35,65,[64,35,66]]]);
  const run=x=>x>=hi?'D':x>=lo?'P':'F',a=values.map(run).join(', ');
  return make('Границы цепочки elseif',`Оценка D при x ≥ ${hi}, иначе P при x ≥ ${lo}, иначе F. Условия связаны if/elseif/else. Какие оценки получатся для ${list(values)} по порядку?`,a,[values.map(x=>x>hi?'D':x>lo?'P':'F').join(', '),'D, D, F','P, P, P','F, P, D'],values.map(x=>`${x}: ${x>=hi?`${x} ≥ ${hi}, первая ветвь D; дальше не проверяем`:`${x} < ${hi}; ${x>=lo?`${x} ≥ ${lo}, поэтому P`:`${x} < ${lo}, поэтому F`}`}.`));
 }});

 register('B-2024S-2',{mechanism:'independent-age-or-membership-discount',solution:steps([
  'Билет за 10 долларов положен при age ≤ 10 или age ≥ 60. Оба конца включены; один человек не может одновременно удовлетворять этим двум возрастным диапазонам.',
  'Членство даёт ту же цену в любом возрасте. Поэтому isMember добавляют через or, не требуя одновременно возрастной льготы.',
  'Условие ((age ≤ 10) or (age ≥ 60)) or isMember соответствует d. Если все три проверки ложны, билет стоит 20 долларов.'
 ]),generate:c=>{
  const cs=take(c,[[[12,false],[60,false],[34,true]],[[9,false],[59,false],[42,true]],[[10,false],[61,true],[18,false]]]);
  const standard=take(c,[24,30,18]),discount=standard/2,prices=cs.map(([age,m])=>age<=10||age>=60||m?discount:standard),answer=prices.reduce((a,b)=>a+b,0);
  return make('Три пассажира и независимые льготы',`Обычный билет стоит ${standard} долларов, льготный — ${discount}. Льгота положена при возрасте ≤10, возрасте ≥60 или членстве; она не суммируется. Пассажиры: ${cs.map(([age,m])=>`${age} лет, ${m?'участник':'не участник'}`).join('; ')}. Общая цена?`,answer,[standard*3,discount*3,answer+discount,answer-discount],cs.map(([age,m],i)=>`${age} лет: возрастная льгота ${age<=10||age>=60?'есть':'отсутствует'}, членство ${m?'есть':'отсутствует'}; билет ${prices[i]} долларов.`).concat(`Сумма ${prices.join(' + ')} = ${answer} долларов.`));
 }});

 register('B-2024S-3',{mechanism:'even-counter-filter-and-running-sum',solution:steps([
  'Цикл перебирает все целые i от 1 до 100 включительно. Чётность проверяется остатком i mod 2 = 0: это вариант c.',
  'Внутри выбранной ветви печатается i, затем оно прибавляется к sum. Деление i ÷ 2 даёт целое частное и не является проверкой чётности.',
  'Подходят 2, 4, …, 100: всего 50 чисел. Итоговая сумма = 50 × (2 + 100) / 2 = 2550; после вывода всех чисел программа печатает именно эту сумму.'
 ]),generate:c=>{
  const [lo,hi]=take(c,[[7,26],[12,35],[23,48]]),ev=[];for(let i=lo;i<=hi;i++)if(i%2===0)ev.push(i);const sum=ev.reduce((a,b)=>a+b,0),odd=(hi-lo+1)*(lo+hi)/2-sum;
  return make('Сумма чётных значений счётчика',`Цикл перебирает i от ${lo} до ${hi} включительно. sum начинается с 0; только при i mod 2 = 0 выполняется sum ← sum + i. Что будет в sum после цикла?`,sum,[odd,sum+ev.length,sum-ev[ev.length-1],sum+ev[0]],[`Чётные значения: ${ev.join(', ')}. Их ${ev.length}.`,`Первое слагаемое ${ev[0]}, последнее ${ev[ev.length-1]}; границы цикла включены.`,`Сумма = ${ev.length} × (${ev[0]} + ${ev[ev.length-1]}) / 2 = ${sum}.`]);
 }});

 register('B-2024S-4',{mechanism:'decimal-digit-sum-mod10-div10',solution:steps([
  'При каждом num > 0 остаток num mod 10 равен последней десятичной цифре. A = sum + num mod 10 прибавляет её к уже накопленной сумме.',
  'B = целая часть num ÷ 10 удаляет обработанную цифру. Повторное присваивание остатка вместо частного не продвигало бы разбор всего числа.',
  'Когда num становится 0, все цифры учтены и возвращается sum. Для исходного 0 цикл не выполняется и возвращается 0. Умножение sum на 10 разворачивало бы число вместо суммы; ответ b.'
 ]),generate:c=>{
  const n=take(c,[40873,92064,76508])+10*c.int(0,4);let t=n,sum=0,trace=[];while(t){const d=t%10,sum2=sum+d,next=Math.floor(t/10);trace.push(`${t}: остаток ${d}, sum ${sum} + ${d} = ${sum2}, num → ${next}`);sum=sum2;t=next;}
  return make('Разбор цифр через остаток',`Для num = ${n} выполнить sum=0; пока num>0: sum += num mod 10; num = ⌊num/10⌋. Какое значение вернётся?`,sum,[sum+1,sum-digits(n)[0],digits(n).filter(x=>x!==0).length,n%100],[`Деление на 10 отделяет одну правую цифру, включая нули.`,trace.join('; ')+'.',`num достиг 0; сумма всех цифр ${digits(n).join(' + ')} = ${sum}.`]);
 }});

 register('B-2024S-5',{mechanism:'seconds-quotient-remainder-hours-minutes',solution:steps([
  'В минуте 60 секунд: second = 5450 mod 60 = 50. Целое частное 5450 ÷ 60 = 90 — общее число полных минут, ещё не поле minute.',
  'В часе 60 минут, поэтому A = modulus(division(input,60),60): 90 mod 60 = 30 минут внутри текущего часа.',
  'В часе 3600 секунд, поэтому B = division(input,3600) = 1. Проверка: 1×3600 + 30×60 + 50 = 5450. Вариант d; при input < 86400 часы меньше 24.'
 ]),generate:c=>{
  const n=take(c,[9876,3661,75349])+c.int(0,20),h=Math.floor(n/3600),m=Math.floor(n/60)%60,ss=n%60,a=[h,m,ss].join(', ');
  return make('Секунды в три поля',`Преобразуйте ${n} секунд в часы, минуты внутри часа и секунды внутри минуты. Целочисленное деление отбрасывает дробную часть. Ответ запишите как h, m, s.`,a,[[h,Math.floor(n/60),ss].join(', '),[h,ss,m].join(', '),[h,m+1,ss].join(', ')],[`Секунды: ${n} mod 60 = ${ss}.`,`Полных минут ⌊${n}/60⌋ = ${Math.floor(n/60)}; поле минут ${Math.floor(n/60)} mod 60 = ${m}.`,`Часы ⌊${n}/3600⌋ = ${h}. Проверка: ${h}×3600 + ${m}×60 + ${ss} = ${n}.`]);
 }});

 register('B-2024S-6',{mechanism:'eight-bit-mask-shift-popcount',solution:steps([
  'i меняется от 1 до 8, а номера битов справа — от 0 до 7. Поэтому маска 00000001 << (i−1) последовательно выбирает каждый из восьми разрядов.',
  'Побитовое AND с маской оставляет только выбранный разряд. Ненулевой результат означает, что во входном byte там стояла единица; OR поставило бы единицу само.',
  'Для 11001011 единицы стоят в разрядах 7, 6, 3, 1, 0: всего 5. Сдвиг на i пропустил бы младший разряд; правильный вариант a.'
 ]),generate:c=>{
  const n=take(c,[0b10110110,0b11010101,0b01101001])+take(c,[0,2,8]),hits=[];for(let i=1;i<=8;i++)if(n&(1<<(i-1)))hits.push(i-1);const a=hits.length;
  return make('Сколько масок сработает',`byte = ${bit(n)}. Для i=1…8 выполняется: если (byte & (00000001 << (i−1))) ≠ 0, увеличить r, изначально r=0. Чему равно r?`,a,[a+1,a-1,8],[`Маски выбирают разряды 0…7 справа налево; исходный byte не меняется.`,`Ненулевые AND получаются для разрядов ${hits.join(', ')}.`,`Каждый такой разряд увеличивает r один раз: итог ${a}.`]);
 }});

 register('B-2024S-7',{mechanism:'one-based-fibonacci-two-base-cases',solution:steps([
  'Позиции начинаются с 1: fibo(1)=0, fibo(2)=1. Выражение n−1 даёт оба начальных значения, если A = (n=1) or (n=2).',
  'Для n>2 по определению складываются значения двух предыдущих позиций: B = fibo(n−1)+fibo(n−2). Остановка только на n=1 оставила бы вызов fibo(0) из fibo(2).',
  'Последовательность позиций 1…9: 0,1,1,2,3,5,8,13,21. Поэтому приведённый fibo(9) возвращает 21; A и B дают вариант i.'
 ]),generate:c=>{
  const n=take(c,[8,10,12]),a=[0,1];for(let i=2;i<=n;i++)a.push(a[i-1]+a[i-2]);
  return make('Рекурсия с нумерацией от 1',`f(1)=0, f(2)=1; при n>2 функция возвращает f(n−1)+f(n−2). Чему равно f(${n})?`,a[n-1],[a[n],a[n-2],2*a[n-2]],[`База задаёт позиции 1 и 2: 0, 1. Это не нумерация f(0)=0.`,`Последовательно получаем позиции 3…${n-1}: ${a.slice(2,n-1).join(', ')}.`,`f(${n}) = f(${n-1}) + f(${n-2}) = ${a[n-2]} + ${a[n-3]} = ${a[n-1]}.`]);
 }});

 function integerStack(nextFree){return c=>{
  const vals=take(c,[[14,27,39,48],[63,12,85,24],[31,52,16,77]]),capacity=nextFree?4:5;
  const ops=take(c,[[['push',vals[0]],['push',vals[1]],['pop'],['push',vals[2]],['push',vals[3]],['pop']],[['push',vals[0]],['push',vals[1]],['push',vals[2]],['pop'],['pop'],['push',vals[3]]],[['push',vals[0]],['pop'],['push',vals[1]],['push',vals[2]],['push',vals[3]],['pop']]]);
  const stack=[],out=[],trace=[];for(const [op,x]of ops){if(op==='push')stack.push(x);else out.push(stack.pop());trace.push(`${op}${op==='push'?'('+x+')':'()'}: ${list(stack)}`)}const pointer=stack.length+(nextFree?1:0),a=`вывод ${list(out)}; указатель ${pointer}`;
  return make(nextFree?'Стек: первая свободная ячейка':'Стек: указатель на вершину',`Массив стека имеет ${capacity} ячейки с индексацией от 1. ${nextFree?'index указывает на первую свободную ячейку, пусто при index=1; push пишет, затем увеличивает index; pop уменьшает index, затем читает.':'tos указывает на занятую вершину, пусто при tos=0; push сначала увеличивает tos; pop читает вершину, затем уменьшает tos.'} Стек пуст. Выполните ${ops.map(([op,x])=>op+'('+(x??'')+')').join(', ')}. Что вернули pop по порядку и чему равен указатель?`,a,[`вывод ${list(out.slice().reverse())}; указатель ${pointer+1}`,`вывод ${list(out)}; указатель ${pointer+1}`,`вывод ${list(out)}; указатель ${pointer-1}`],[`Отслеживаем только занятые ячейки: ${trace.slice(0,3).join('; ')}.`,`${trace.slice(3).join('; ')}.`,`Осталось ${stack.length} элементов. ${nextFree?'Первая свободная позиция равна числу элементов + 1':'Индекс вершины равен числу элементов'}: ${pointer}. pop возвращал ${list(out)}.`]);
 };}
 register('B-2024S-8',{mechanism:'stack-one-based-next-free-pointer',solution:steps([
  'index=1 означает пустой стек и первую свободную ячейку. max=4: после четырёх записей index=5, поэтому полный стек проверяется index > max.',
  'push сначала пишет content[index], затем index ← index+1. При index=4 последняя допустимая ячейка ещё свободна; проверка ≥max запретила бы её использовать.',
  'pop сначала делает index ← index−1, затем возвращает content[index], то есть последнюю занятую ячейку. A: index>max, B: index+1, C: index−1 — b.'
 ]),generate:integerStack(true)});

 register('B-2024S-9',{mechanism:'preorder-explicit-lifo-push-right-then-left',solution:steps([
  'Корень находится в stack[1], sp=1 указывает на занятую вершину. После извлечения последнего узла sp становится 0; A=0 завершает обход до обращения к stack[0].',
  'Preorder требует порядок «корень, левое поддерево, правое поддерево». Корень выводится сразу после извлечения.',
  'Стек извлекает последнее добавленное первым. Поэтому сначала кладут v.right, затем v.left: B=right, C=left. Левое поддерево будет обработано раньше правого; вариант b.'
 ]),generate:c=>{
  const edges=take(c,[[['A','B','C'],['B','D','E'],['C',null,'F']],[['A','B','C'],['B',null,'D'],['C','E','F']],[['A','B','C'],['B','D',null],['D',null,'E'],['C','F',null]]]),map=Object.fromEntries(edges.map(([n,l,r])=>[n,[l,r]])),st=['A'],out=[],trace=[];
  while(st.length){const x=st.pop();out.push(x);const [l,r]=map[x]||[];if(r)st.push(r);if(l)st.push(l);trace.push(`${x}: стек ${list(st)}`)}
  return make('Preorder через стек',`Дерево задано как узел:(левый,правый), ∅ означает отсутствие: ${edges.map(([n,l,r])=>`${n}:(${l||'∅'},${r||'∅'})`).join('; ')}. Остальные узлы — листья. В стек кладут A; после pop печатают узел, затем кладут правого и левого ребёнка именно в этом порядке. Каков вывод?`,seq(out),[seq(out.slice().reverse()),seq(out.slice().sort()),seq(['A','C','F','B','D','E'])],[`Стек LIFO; последним кладётся левый ребёнок, поэтому он извлекается раньше правого.`,trace.join('; ')+'.',`Вывод в порядке извлечения: ${seq(out)}.`]);
 }});

 register('B-2024S-10',{mechanism:'circular-list-tail-append-head-sentinel',solution:steps([
  'У непустого циклического списка хвост ссылается на listHead, а не на undefined. Поиск продолжается, пока tmp.next не listHead: A=listHead.',
  'Каждый шаг должен двигаться от текущего узла: tmp ← tmp.next, поэтому B=tmp.next. Возврат к постоянному listHead.next мог бы зациклить поиск.',
  'На найденном хвосте tmp.next ← newNode; newNode.next ← listHead замыкает круг. Для пустого списка новый узел становится головой и ссылается на себя; ответ b.'
 ]),generate:c=>{
  const a=take(c,[[17,28,39],[44],[11,23,35,47]]),n=take(c,[52,66,59]),result=a.concat(n),start=a[0],reads=Array.from({length:a.length+3},(_,i)=>result[i%result.length]);
  return make('Вставка в кольцо',`Кольцо от head: ${seq(a)} → head. В конец вставляют ${n}: ищут tmp.next=head, затем tmp.next=newNode и newNode.next=head. Начиная с head, прочитайте ${a.length+3} значений, каждый раз переходя по next. Какова последовательность?`,seq(reads),[seq(Array.from({length:reads.length},(_,i)=>a[i%a.length])),seq([n,...reads.slice(0,-1)]),seq([...result,n,start].slice(0,reads.length))],[`Хвост до вставки — ${a[a.length-1]}, его next указывает на head со значением ${start}.`,`После вставки ссылки: ${a[a.length-1]} → ${n} → ${start}; head не меняется.`,`При обходе замыкаем новый круг длины ${result.length}: ${seq(reads)}.`]);
 }});

 register('B-2024S-11',{mechanism:'selection-sort-minimum-unsorted-suffix-swap',solution:steps([
  'В проходе i позиция minPos=i уже кандидат. Остаток неотсортированного хвоста проверяют от i+1 до size, поэтому A=i+1.',
  'Для возрастания нужен меньший элемент: B означает data[j] < data[minPos]. После поиска меняют data[i] и data[minPos], значит C=data[i].',
  'В {12,11,13,5,6} первый проход ставит 5 вперёд: {5,11,13,12,6}; второй ставит 6: {5,6,13,12,11}. Затем 11 и 12 занимают места, итог {5,6,11,12,13}. Вариант e.'
 ]),generate:c=>{
  const a=take(c,[[24,9,17,4,13,8],[31,22,7,19,5,11],[18,3,15,12,6,9]]).slice(),before=a.slice(),passes=take(c,[2,3,2]),trace=[];for(let i=0;i<passes;i++){let p=i;for(let j=i+1;j<a.length;j++)if(a[j]<a[p])p=j;const val=a[p];[a[i],a[p]]=[a[p],a[i]];trace.push(`i=${i+1}: минимум ${val} на позиции ${p+1}, после обмена ${list(a)}`)}
  return make('Промежуточный массив selection sort',`Массив ${list(before)}, индексы от 1. Сортировка выбором в проходе i ищет минимум позиций i…n и меняет его с A[i]. Каков массив после ${passes} полных проходов?`,list(a),[list(before.slice().sort((a,b)=>a-b)),list(before),list(a.slice().reverse())],[`В каждом проходе закрепляется только один очередной минимум.`,trace.join('; ')+'.',`Первые ${passes} позиций уже окончательны, остальные ещё не обязаны быть отсортированы: ${list(a)}.`]);
 }});

 register('B-2024S-13',{mechanism:'typed-bracket-lifo-matching-and-empty-end',solution:steps([
  'Открывающие скобки кладутся в стек. Для закрывающей пустой стек означает отсутствие пары и немедленный false.',
  'Из стека снимается последняя открывающая. get_closing_bracket берёт chars[2], потому что chars[1] — открывающая. При несовпадении с c возвращают false: A = ≠ c, C=chars[2].',
  'Даже если все закрывающие совпали, в стеке могли остаться открывающие: B=stack.isEmpty(). Примеры дают true для ({})[], false для ({}[] и для ({)}[]; комбинация h.'
 ]),generate:c=>{
  const expr=take(c,['{[()]}([])','{[(])}[]','[({})](']),st=[],pair={'(':')','[':']','{':'}'},trace=[];let failure=0,reason='';for(let i=0;i<expr.length;i++){const x=expr[i];if(pair[x])st.push(x);else if(!st.length){failure=i+1;reason='стек пуст';break}else{const top=st.pop();if(pair[top]!==x){failure=i+1;reason=`для ${top} ожидалась ${pair[top]}, получена ${x}`;break}}trace.push(`${i+1}:${x} → ${st.join('')||'∅'}`)}
  const answer=failure?`false на позиции ${failure}`:st.length?'false после конца строки':'true после конца строки';
  return make('Где остановится проверка скобок',`Проверяется строка ${expr}. Позиции от 1. Открывающую кладут в стек; закрывающая должна совпадать с типом вершины. При ошибке немедленно false; после конца true только для пустого стека. Каков результат и момент возврата?`,answer,['true после конца строки','false после конца строки',`false на позиции ${Math.max(2,failure-1)}`,`false на позиции ${failure?failure+1:3}`],[`Стек до первой ошибки или конца: ${trace.join('; ')}.`,failure?`Позиция ${failure}: ${reason}.`:st.length?`После последнего символа осталось ${st.join('')}; их никто не закрыл.`:'Все пары совпали и стек пуст.',`Итог: ${answer}. Одинаковое количество скобок не заменяет проверку их вложенности.`]);
 }});
 register('B-2024A-2',{mechanism:'last-decimal-digit-eligibility-complete-purchase-groups',solution:steps([
  'Правило относится к последней цифре ID: prod_id mod 10 = 3. Целое деление на 10 возвращает остальные цифры, а не последнюю.',
  'Если ID подходит, за каждые три товара выдают один купон: число полных троек равно ⌊pur_prod/3⌋. Остаток pur_prod mod 3 означает товары без купона.',
  'При неподходящем ID исходное num_coupon=0 не меняется. При подходящем ID за неполную тройку не прибавляют купон. A и B соответствуют g.'
 ]),generate:c=>{
  const orders=take(c,[[[143,11],[234,8],[503,7]],[[783,14],[313,5],[330,12]],[[923,8],[813,16],[432,9]]]),counts=orders.map(([id,n])=>id%10===3?Math.floor(n/3):0),sum=counts.reduce((a,b)=>a+b,0);
  return make('Купоны по ID и полным тройкам',`Каждая строка — отдельная покупка товара: ${orders.map(([id,n])=>`ID ${id}, количество ${n}`).join('; ')}. Купон выдают за каждые три товара одной строки только если последняя цифра ID равна 3; остатки строк не объединяют. Сколько купонов всего?`,sum,[orders.reduce((s,[,n])=>s+Math.floor(n/3),0),sum+1,sum-1,orders.reduce((s,[id,n])=>s+(id%10===3?n%3:0),0)],orders.map(([id,n],i)=>`${id} mod 10 = ${id%10}: ${id%10===3?`⌊${n}/3⌋ = ${counts[i]} купонов, остаток ${n%3}`:'товар не участвует, 0 купонов'}.`).concat(`Сумма купонов ${counts.join(' + ')} = ${sum}.`));
 }});

 register('B-2024A-3',{mechanism:'one-pass-distinct-second-maximum-two-accumulators',solution:steps([
  'max1 и max2 начинают с −∞, поэтому алгоритм подходит и для отрицательных чисел. Если array[i] > max1, прежний максимум сначала переносится в max2, затем новый записывается в max1.',
  'Если новый максимум не найден, но array[i] > max2, меняют только max2 ← array[i]. Значит A сравнивает с max1, а B обновляет max2.',
  'Для {2,6,9,1,7,5} пары (max1,max2): (2,−∞), (6,2), (9,6), (9,6), (9,7), (9,7). Возвращается 7; вариант f. Отсутствие повторов прямо задано.'
 ]),generate:c=>{
  const a=take(c,[[8,26,14,35,31,19],[-12,-4,-18,-2,-7,-9],[42,16,38,9,51,47]]);let m1=-Infinity,m2=-Infinity;const trace=[];for(const x of a){if(x>m1){m2=m1;m1=x}else if(x>m2)m2=x;trace.push(`${x} → (${m1},${m2===-Infinity?'−∞':m2})`)}const sorted=a.slice().sort((a,b)=>b-a);
  return make('Поддерживаем два максимума',`Все элементы ${list(a)} различны. Изначально max1=max2=−∞. При x>max1: max2=max1; max1=x. Иначе при x>max2: max2=x. Что будет в max2 после прохода?`,m2,[m1,sorted[2],a[a.length-1],sorted[3]],[`Старый max1 сохраняем перед его заменой; max2 хранит второго по величине среди уже просмотренных.`,trace.join('; ')+'.',`Итоговая пара (${m1},${m2}); второй максимум ${m2}, независимо от порядка входных чисел.`]);
 }});

 register('B-2024A-4',{mechanism:'trial-division-repeated-prime-factors-until-one',solution:steps([
  'Начинаем с i=2. Если num mod i = 0, выводим i и заменяем num на целое частное num/i. Тот же i проверяется снова, чтобы сохранить повторяющиеся множители.',
  'Если остаток ненулевой, увеличиваем i. Для 12 получаем 12→6→3 при i=2, затем 3→1 при i=3: вывод 2×2×3. Для 78: 78→39→13→1 и 2×3×13.',
  'Условие num>1 нужно и для продолжения цикла, и для вывода разделителя ×: после последнего множителя его уже нет. A = num mod i = 0, B = num > 1 — c.'
 ]),generate:c=>{
  const n=take(c,[180,252,198]),factors=[],trace=[];let num=n;for(let d=2;num>1;){if(num%d===0){const before=num;num/=d;factors.push(d);trace.push(`${before}/${d}=${num}`)}else d++;}
  return make('Повторное деление на тот же множитель',`Процедура начинает num=${n}, i=2. При num mod i=0 выводит i и делит num на i, не меняя i; иначе увеличивает i. Останавливается при num=1. Каков вывод множителей?`,factors.join(' × '),[[...new Set(factors)].join(' × '),factors.slice(1).join(' × '),[...factors,1].join(' × ')],[`Делитель i остаётся прежним после успешного деления, пока его степень не извлечена полностью.`,trace.join('; ')+'.',`Произведение ${factors.join(' × ')} = ${n}; после остатка 1 разделитель и множитель 1 не выводятся.`]);
 }});

 register('B-2024A-8',{mechanism:'stable-priority-queue-interleaved-removals',solution:steps([
  'Меньшее число prio означает более высокий приоритет. При равенстве первым извлекается тот, кого добавили раньше: FIFO внутри группы.',
  'После E3,F2,G1,H1 два dequeue удаляют G, затем H без вывода. После I1,J1 следующий dequeue удаляет I, тоже без вывода.',
  'После добавления K2,L3,M1 остаются J1,M1,F2,K2,E3,L3. Финальный цикл выводит J,M,F,K,E,L — c; уже удалённые G,H,I не возвращаются.'
 ]),generate:c=>{
  const priorities=take(c,[[3,2,1,1,2,1,3],[2,1,3,1,1,2,3],[1,3,2,2,1,3,1]]),letters=['A','B','C','D','E','F','G'],queue=[],discard=[],trace=[];
  const order=()=>queue.sort((a,b)=>a.p-b.p||a.i-b.i);
  for(let i=0;i<7;i++){queue.push({name:letters[i],p:priorities[i],i});if(i===3||i===5){order();discard.push(queue.shift().name)}trace.push(`${letters[i]}${priorities[i]}: ${queue.map(x=>x.name+x.p).join(', ')}`)}order();const out=queue.map(x=>x.name);
  return make('Очередь с приоритетами',`Меньшее число — выше приоритет; при равенстве извлекают раньше добавленный. Добавьте ${letters.slice(0,4).map((x,i)=>x+'('+priorities[i]+')').join(', ')}, затем dequeue без вывода; добавьте E(${priorities[4]}), F(${priorities[5]}), затем ещё dequeue без вывода; добавьте G(${priorities[6]}). Каков порядок полного извлечения оставшихся?`,seq(out),[seq(out.slice().reverse()),seq(letters.filter(x=>!discard.includes(x))),seq(letters.slice(0,5)),seq(out.slice(1).concat(out[0]))],[`Первые четыре добавления: ${trace.slice(0,4).join('; ')}. Первое удаление: ${discard[0]}.`,`Второе удаление после E и F: ${discard[1]}; после него добавляется G.`,`Оставшиеся сортируются по приоритету и времени добавления: ${queue.map(x=>x.name+'('+x.p+')').join(', ')}. Вывод ${seq(out)}.`]);
 }});

 function graphTask(bfs){return c=>{
  const es=take(c,[[[1,2],[1,4],[2,3],[2,5],[4,5],[5,6]],[[1,3],[1,5],[3,2],[3,4],[5,6],[2,6]],[[1,2],[1,6],[2,4],[2,5],[4,3],[5,6]]]),n=6,g=Array.from({length:n},()=>Array(n).fill(0));for(const [a,b]of es)g[a-1][b-1]=g[b-1][a-1]=1;
  const seen=new Set(),out=[],trace=[];
  if(bfs){const q=[1];seen.add(1);while(q.length){const x=q.shift();out.push(x);for(let y=1;y<=n;y++)if(g[x-1][y-1]&&!seen.has(y)){seen.add(y);q.push(y)}trace.push(`после ${x}: очередь ${list(q)}`)}}else{const dfs=x=>{seen.add(x);out.push(x);trace.push(`вход в ${x}`);for(let y=1;y<=n;y++)if(g[x-1][y-1]&&!seen.has(y))dfs(y)};dfs(1)}
  return make(bfs?'BFS по матрице':'Рекурсивный DFS по матрице',`Матрица неориентированного графа (строки и столбцы 1…6):\n${g.map(row=>row.join(' ')).join('\n')}\nНачало в 1, соседей проверяют по возрастанию номера. ${bfs?'FIFO-очередь: вершину отмечают при добавлении, печатают при извлечении.':'DFS: вершину отмечают и печатают при входе, затем рекурсивно обходят каждого ещё не посещённого соседа.'} Каков вывод?`,seq(out),[seq([1,2,3,4,5,6]),seq(out.slice().reverse()),seq([out[0],out[2],out[1],...out.slice(3)]),seq([1,6,5,4,3,2])],[`Рёбра из строки 1 ведут к ${g[0].map((x,i)=>x?i+1:null).filter(Boolean).join(', ')}; начинаем с меньшего номера.`,trace.join('; ')+'.',`${bfs?'Пометка при добавлении исключает повтор в очереди':'Пометка перед рекурсией исключает повтор при возврате'}; итог ${seq(out)}.`]);
 };}
 register('B-2024A-9',{mechanism:'recursive-dfs-adjacency-matrix-ascending-neighbors',solution:steps([
  'По матрице у 1 соседи 2 и 4. traverse(1) сначала отмечает и печатает 1, затем рекурсивно идёт к 2 — меньшему номеру.',
  'У 2 соседи 1,3,5: 1 уже посещена, поэтому сначала 3. У 3 есть только 2, возвращаемся к 2 и идём к 5.',
  'У 5 соседи 2 и 4: идём к 4, затем возвращаемся. В исходном вызове 1 вершина 4 уже отмечена. Итог 1,2,3,5,4 — b.'
 ]),generate:graphTask(false)});

 register('B-2024A-10',{mechanism:'singly-linked-list-insert-at-one-based-position',solution:steps([
  'Для pos=1 новый узел становится головой: сначала newNode.next=listHead, затем listHead=newNode. Эта ветвь уже заполнена.',
  'Для pos>1 prev начинает с головы и проходит pos−2 ссылок, поэтому оказывается на позиции pos−1. При pos=2 переходов нет.',
  'newNode.next=prev.next сохраняет прежнее продолжение. Затем prev.next=newNode связывает предшественника с новым узлом: e. Присваивание локальной переменной prev не изменило бы ссылку в списке.'
 ]),generate:c=>{
  const a=take(c,[['A','B','C','D'],['L','M','N','P','Q'],['R','S','T']]),pos=take(c,[3,1,4]),value='X',out=a.slice();out.splice(pos-1,0,value);const prev=pos===1?'head':a[pos-2]+'.next',old=pos>a.length?'∅':a[pos-1];
  return make('Вставка на заданную позицию',`Список ${seq(a)} → ∅. Индексы от 1. Вставьте новый X на позицию ${pos}, сохранив все старые узлы. Какой список получится?`,seq(out),[seq(a.concat('X')),seq(['X',...a]),seq(a.map((x,i)=>i===pos-1?'X':x)),seq(out.slice().reverse())],[`Позиция ${pos} ${pos===1?'означает новую голову':`имеет предшественника ${a[pos-2]}`}.`,`Сначала X.next ← ${old}; это сохраняет прежнюю часть списка.`,`Затем ${prev} ← X. Цепочка от головы: ${seq(out)} → ∅.`]);
 }});

 register('B-2024A-11',{mechanism:'insertion-sort-adjacent-swaps-moving-index',solution:steps([
  'Перед проходом i префикс A[1…i−1] отсортирован. k=i указывает на добавляемый элемент, который нужно двигать влево до подходящего места.',
  'Если A[k−1] ≤ A[k], порядок уже верен и while заканчивается. Иначе меняют именно A[k] и A[k−1], а не фиксированную пару при исходном i.',
  'После обмена k ← k−1 продолжает продвижение того же элемента. При k=1 сравнение прекращается, чтобы не читать A[0]. Комбинация f.'
 ]),generate:c=>{
  const a=take(c,[[4,11,17,8,22],[3,9,14,2,20],[5,12,19,16,24]]).slice(),before=a.slice(),i=4;let k=i-1,swaps=0;const trace=[];while(k>0&&a[k-1]>a[k]){[a[k-1],a[k]]=[a[k],a[k-1]];swaps++;k--;trace.push(list(a))}const answer=`${list(a)}; обменов ${swaps}`;
  return make('Один шаг вставки соседними обменами',`Префикс первых трёх элементов ${list(before)} уже отсортирован. Выполните проход i=4: k=i; пока k>1 и A[k−1]>A[k], поменять соседей и уменьшить k. Индексы от 1. Каков массив и сколько обменов?`,answer,[`${list(before.slice().sort((a,b)=>a-b))}; обменов ${swaps+1}`,`${list(a)}; обменов ${swaps+1}`,`${list(before)}; обменов 0`],[`Добавляем значение ${before[3]} к отсортированному префиксу ${list(before.slice(0,3))}.`,`После каждого обмена: ${trace.join(' → ')}.`,`Остановка при ${k===0?'k=1':`A[${k}] ≤ A[${k+1}]`}; выполнено ${swaps} обменов, последний элемент вне прохода не менялся.`]);
 }});

 register('B-2025S-1',{mechanism:'gregorian-leap-year-400-before-100-before-4',solution:steps([
  'Кратность 400 — исключение из запрета для вековых лет. Её проверяют первой и возвращают true: A=year mod 400=0, B=true.',
  'После ложной первой проверки кратность 100 уже означает невисокосный год: C=year mod 100=0. Если поставить проверку 100 первой, годы, кратные 400, ошибочно отсеются.',
  'Остальные годы проверяются на кратность 4, затем возвращается false. Получается f; порядок нужен, потому что всякое кратное 400 также кратно 100 и 4.'
 ]),generate:c=>{
  const years=take(c,[[2100,2400,2032],[2200,2800,2033],[2300,3200,2036]]),leap=y=>y%400===0||y%100!==0&&y%4===0,answer=years.map(y=>leap(y)?'да':'нет').join(', ');
  return make('Три разных ветви високосности',`Год високосный, если делится на 400, либо делится на 4, но не на 100. Каковы ответы для ${list(years)} в этом порядке?`,answer,[years.map(y=>y%4===0?'да':'нет').join(', '),'нет, нет, нет','да, нет, да','нет, да, да','нет, да, нет'],years.map(y=>`${y}: ${y%400===0?'кратен 400 → да':y%100===0?'кратен 100, но не 400 → нет':y%4===0?'не кратен 100, кратен 4 → да':'не кратен 4 → нет'}.`));
 }});

 register('B-2025S-2',{mechanism:'perfect-number-proper-divisor-sum',solution:steps([
  'Проверяются положительные k до ⌊n/2⌋ включительно. Любой собственный делитель n не больше n/2, поэтому этот диапазон достаточен и исключает само n.',
  'A = n mod k = 0 выбирает делитель; B = sum ← sum+k складывает значения делителей, а не их количество.',
  'У приведённого 28 подходят 1,2,4,7,14. Сумма 1+2+4+7+14=28, значит true. Для n=1 сумма остаётся 0 и ответ false. A и B дают d.'
 ]),generate:c=>{
  const n=take(c,[28,36,48,120,496]),ds=[];for(let k=1;k<=Math.floor(n/2);k++)if(n%k===0)ds.push(k);const sum=ds.reduce((a,b)=>a+b,0),answer=`сумма ${sum}; ${sum===n?'true':'false'}`;
  return make('Проверка совершенного числа',`Функция для n=${n} суммирует k от 1 до ⌊n/2⌋ только при n mod k=0, затем возвращает sum=n. Каковы сумма и результат?`,answer,[`сумма ${sum+n}; false`,`сумма ${ds.length}; false`,`сумма ${sum}; ${sum===n?'false':'true'}`],[`Диапазон проверки 1…${Math.floor(n/2)} исключает само ${n}.`,`Делители: ${ds.join(', ')}; сумма ${ds.join(' + ')} = ${sum}.`,`Сравнение ${sum} = ${n} ${sum===n?'истинно':'ложно'}, поэтому ${sum===n?'true':'false'}.`]);
 }});

 register('B-2025S-3',{mechanism:'subtractive-gcd-post-update-trace',solution:steps([
  'Начальные m=98, n=56 не печатаются: output стоит после вычитания. Так как 98>56, сначала m=42; первая строка 42 56.',
  'Затем n=56−42=14: 42 14. Далее m=42−14=28: 28 14. Ещё одно вычитание даёт m=14: 14 14.',
  'При m=n цикл завершается и возвращает 14. Четыре строки совпадают с последовательностью (2), то есть b. Вычитается меньшее из большего без перестановки переменных.'
 ]),generate:c=>{
  const [x,y]=take(c,[[84,30],[45,75],[96,36]]);let m=x,n=y;const trace=[];while(m!==n){if(m>n)m-=n;else n-=m;trace.push([m,n])}const answer=trace.map(p=>p.join(',')).join(' → ');
  return make('Что печатает НОД вычитаниями',`m=${x}, n=${y}. Пока m≠n: если m>n, m←m−n, иначе n←n−m; затем вывести m,n. Каковы все напечатанные пары?`,answer,[[[x,y],...trace].map(p=>p.join(',')).join(' → '),trace.map(([a,b])=>[b,a].join(',')).join(' → '),trace.slice(0,-1).map(p=>p.join(',')).join(' → ')],[`Первое действие: ${x>y?`m=${x}−${y}=${x-y}`:`n=${y}−${x}=${y-x}`}; исходная пара ещё не выводилась.`,`После каждого вычитания: ${answer}.`,`Последняя пара равна (${m},${n}); её печатают перед следующей проверкой while, затем возвращают НОД ${m}.`]);
 }});

 register('B-2025S-4',{mechanism:'decimal-digit-encoded-binary-place-doubling',solution:steps([
  'number — целое, десятичные цифры которого изображают биты. n mod 10 и ⌊n/10⌋ извлекают эту запись справа налево; делить n на 2 здесь нельзя.',
  'place начинается с 1 и удваивается после каждого бита. В decimal добавляют remainder×place, поэтому A=remainder×place, B=2×place.',
  'Для записи 1100 извлекаются 0,0,1,1 с весами 1,2,4,8. Сумма 0+0+4+8=12; ответ g. При number=0 цикл не выполняется и возвращает 0.'
 ]),generate:c=>{
  const input=take(c,[101101,1100101,1001110]),ds=digits(input).reverse(),terms=ds.map((d,i)=>d*2**i),answer=terms.reduce((a,b)=>a+b,0);
  return make('Цифры 0 и 1 как двоичная запись',`На вход подано десятичное целое ${input}, чьи цифры трактуются как биты. Алгоритм берёт n mod 10, добавляет цифра×place, делит n на 10 нацело и удваивает place, начиная с 1. Какое десятичное значение вернётся?`,answer,[input,answer*2,Math.floor(answer/2),terms.slice(0,-1).reduce((a,b)=>a+b,0)],[`Справа налево цифры: ${ds.join(', ')}; их извлекают остатком от деления на 10.`,`Веса: ${ds.map((_,i)=>2**i).join(', ')}. Вклады: ${terms.join(' + ')}.`,`Сумма вкладов ${answer}; веса меняются в основании 2, хотя входная запись разбирается делением на 10.`]);
 }});

 register('B-2025S-6',{mechanism:'gray-to-binary-xor-successive-right-shifts',solution:steps([
  'y=x, z=x. На каждой итерации z сдвигается логически вправо на 1, постепенно доходя до 0. A = >>; сдвиг влево не собирает префиксы старших разрядов.',
  'Для x=00001100: z=00000110, y=00001010; затем z=00000011, y=00001001; затем z=00000001, y=00001000. Каждый раз выполняется y XOR z.',
  'Последняя итерация даёт z=00000000 и не меняет y. Получается 00001000, как в примере. B = y ^ z; вместе с >> это h. XOR накапливает чётность, AND и OR её не сохраняют.'
 ]),generate:c=>{
  const x=take(c,[0b10110110,0b01101101,0b11001010]);let y=x,z=x;const trace=[];while(z){z>>>=1;y^=z;trace.push(`z=${bit(z)}, y=${bit(y)}`)}
  return make('Перевод восьми битов кода Грея',`x=${bit(x)} — код Грея. Изначально y=x, z=x. Пока z≠0: z←z>>1 (логический сдвиг), y←y XOR z. Какой восьмибитный y вернётся?`,bit(y),[bit(x),bit(x^(x>>>1)),bit(y>>>1),bit((y<<1)&255)],[`Первый сдвиг берётся от z, не от уже изменённого y.`,trace.join('; ')+'.',`Результат — XOR исходного слова со всеми его правыми сдвигами: ${bit(y)}.`]);
 }});

 register('B-2025S-7',{mechanism:'recursive-binary-search-print-before-recursing',solution:steps([
  'Начальные low=1, high=6, mid=⌊(1+6)/2⌋=3. arr[3]=3 меньше target=5: печатается «call», затем поиск продолжается на 4…6.',
  'Во втором вызове mid=⌊(4+6)/2⌋=5 и arr[5]=5. Функция возвращает индекс 5 без вывода «call», потому что ветвь равенства ничего не печатает.',
  'Всего вызовов функции два, но вывод «call» один. Требуется число выводов, поэтому ответ 1, вариант b.'
 ]),generate:c=>{
  const arr=[3,7,11,16,22,29,35,42,50,61,73],target=take(c,[7,50,34]);let lo=1,hi=arr.length,calls=0,index=-1;const trace=[];while(lo<=hi){const mid=Math.floor((lo+hi)/2),x=arr[mid-1];trace.push(`${lo}…${hi}: mid=${mid}, A[mid]=${x}`);if(x===target){index=mid;break}calls++;if(x>target)hi=mid-1;else lo=mid+1;}
  return make('Считаем только вывод call',`Массив ${list(arr)}, индексы от 1. Рекурсивный бинарный поиск цели ${target} берёт mid=⌊(low+high)/2⌋. При несовпадении печатает call и вызывает поиск в половине без mid; при совпадении или low>high возвращает результат без печати. Сколько раз напечатает call при начальных границах 1…${arr.length}?`,calls,[calls+1,calls-1,calls+2],[`Трасса непустых интервалов: ${trace.join('; ')}.`,`Каждое несовпадение вызывает одну печать: их ${calls}. ${index===-1?`Затем интервал ${lo}…${hi} пуст.`:`Совпадение на позиции ${index} не печатает call.`}`,`Ответ ${calls}; первый вызов сам по себе не добавляет печать.`]);
 }});

 register('B-2025S-8',{mechanism:'stack-string-reversal-top-pointer-read-before-decrement',solution:steps([
  'sp=0 означает пустой стек. push увеличивает sp до записи, поэтому после n символов stack[n] — последний символ и sp=n.',
  'pop должен сначала сохранить stack[sp] в retvar, затем уменьшить sp. Если сначала уменьшить указатель, последний символ будет пропущен, а в конце прочитается stack[0].',
  'Разворачивающий цикл выполняется пока sp≠0: A=0. При пустой строке он вообще не вызывается. Нужный порядок чтения и уменьшения — B в варианте f.'
 ]),generate:c=>{
  const input=take(c,['PLANET','A7B2C9','STACK42']),answer=input.split('').reverse().join('');
  return make('Возвраты pop при развороте',`Стек с индексами от 1 пуст, sp=0. push: сначала ++sp, затем запись. В него последовательно кладут символы строки «${input}». pop читает stack[sp], затем --sp. Пока sp≠0, символ pop дописывают в результат. Какая строка получится?`,answer,[input,answer.slice(1)+input[0],input.slice(1)+input[0],answer.slice(0,-1)],[`После заполнения sp=${input.length}; снизу вверх лежат ${input.split('').join(', ')}.`,`pop возвращает по порядку ${answer.split('').join(', ')} и уменьшает sp от ${input.length} до 0.`,`Итог «${answer}»; ячейка 0 не читается и первый исходный символ извлекается последним.`]);
 }});

 register('B-2025S-9',{mechanism:'recursive-tree-equality-shape-values-both-subtrees',solution:steps([
  'Два пустых узла равны: первая проверка использует and. Если это не сработало, наличие хотя бы одного undefined означает различие структуры: вторая проверка использует or.',
  'После этих двух проверок оба узла существуют и можно сравнивать p.val с q.val. Различные значения сразу дают false.',
  'Даже при равных корнях должны совпасть оба соответствующих поддерева. Возвращается checkLeft and checkRight, а не or. A=and, B=or, C=and — c.'
 ]),generate:c=>{
  const cases=[{p:'8(3(1,∅),12)',q:'8(3(∅,1),12)',answer:'false: различается расположение потомка у 3',why:'В левом поддереве узла 3 сравниваются 1 и ∅; оба не пусты одновременно, но один пуст — false.'},{p:'8(3(1,5),12)',q:'8(3(1,6),12)',answer:'false: различаются значения правого потомка 3',why:'В соответствующих правых детях узла 3 сравниваются 5 и 6; различие значений даёт false.'},{p:'8(3(1,5),12(10,14))',q:'8(3(1,5),12(10,14))',answer:'true: структура и все соответствующие значения совпадают',why:'Соответствующие пары 8,3,1,5,12,10,14 равны; пустые дети листьев попарно пусты.'}],x=take(c,cases);
  return make('Равенство структуры и значений',`Запись v(L,R) задаёт узел и упорядоченных детей; число без скобок — лист, ∅ — пустое дерево. Сравните P=${x.p} и Q=${x.q}. Функция проверяет пустоту, значения и рекурсивно оба поддерева через AND. Какой результат и причина?`,x.answer,cases.map(z=>z.answer).concat('true: достаточно одинакового корня 8'),[`Корни обоих деревьев имеют значение 8, но этого недостаточно: проверяем левого с левым и правого с правым.`,x.why,`Итог ${x.answer.startsWith('true')?'true':'false'}: AND требует успешного сравнения всех соответствующих ветвей, переставлять детей нельзя.`]);
 }});

 register('B-2025S-10',{mechanism:'doubly-linked-list-delete-tail-predecessor-link',solution:steps([
  'Для непустого списка current движется вправо, пока current.next существует. Тогда остановка произойдёт на последнем существующем узле: A=current.next.',
  'Если current.prev существует, элементов несколько. Поле next у предыдущего узла должно стать undefined: B=current.prev.next. Сам current.next уже пуст и его повторное обнуление ничего не удалит.',
  'У единственного узла prev отсутствует: listHead=undefined делает список пустым. Пустой исходный список только печатает empty. Выбор A и B соответствует e.'
 ]),generate:c=>{
  const a=take(c,[[12,24,36,48],[17,29,41],[8,19,30,42,53]]),n=take(c,[2,1,3]),remaining=a.slice(0,-n),tail=remaining[remaining.length-1],answer=`${seq(remaining)}; ${tail}.next=∅`;
  return make('Несколько удалений хвоста',`Двусвязный список ${a.join(' ↔ ')} имеет head=${a[0]}, head.prev=∅, tail.next=∅. Выполните deleteLast ${n} раз: дойти до current.next=∅, затем current.prev.next=∅ (либо очистить head для одиночного узла). Какая цепочка остаётся от head и чему равен next нового хвоста?`,answer,[`${seq(a)}; ${a[a.length-1]}.next=∅`,`${seq(a.slice(n))}; ${a[a.length-1]}.next=∅`,`${seq(remaining)}; ${tail}.next=${a[a.length-n]}`],[`Первым удаляется ${a[a.length-1]}; изменяется next его предшественника, а не поле next уже пустого хвоста.`,`За ${n} вызовов удаляются ${a.slice(-n).reverse().join(', ')}.`,`Остаётся ${seq(remaining)}; новый хвост ${tail} не должен указывать на удалённый узел, поэтому next=∅.`]);
 }});

 function counting(zeroBased){return c=>{
  const arr=zeroBased?take(c,[[4,0,2,4,1,0,3,2],[5,3,0,5,2,3,3,1],[2,4,1,2,0,4,4,0]]):take(c,[[4,1,3,4,2,1,5,3],[5,2,5,1,3,2,2,4],[3,5,1,3,2,5,5,1]]),min=zeroBased?0:1,max=5,count=Array(max-min+1).fill(0);for(const x of arr)count[x-min]++;const out=[];for(let k=min;k<=max;k++)for(let j=0;j<count[k-min];j++)out.push(k);const answer=`частоты ${list(count)}; результат ${list(out)}`;
  return make(zeroBased?'Частоты с нулевого ключа':'Частоты ключей от 1',`Дан массив ${list(arr)}. Ключи ${min}…${max}; count[k] хранит число значений k. Сначала считают частоты, затем для каждого k по возрастанию записывают k ровно count[k] раз. Укажите частоты в порядке ключей ${min}…${max} и итоговый массив.`,answer,[`частоты ${list(out)}; результат ${list(out)}`,`частоты ${list(count)}; результат ${list([...new Set(out)])}`,`частоты ${list(count.slice().reverse())}; результат ${list(out)}`],[`Частоты по ключам: ${count.map((n,i)=>`${i+min} → ${n}`).join('; ')}.`,`Сумма частот ${count.join(' + ')} = ${arr.length}; каждый исходный элемент учтён.`,`Записываем сами ключи, сохраняя повторы: ${list(out)}. Частота — число повторов, а не выводимое значение.`]);
 };}
 register('B-2025S-11',{mechanism:'counting-sort-zero-based-frequency-vector',solution:steps([
  's индексируется ключами 0…10. Для {9,3,2,0,9,3,0,1,5,3,8} частоты: 0→2, 1→1, 2→1, 3→3, 5→1, 8→1, 9→2; остальных нет.',
  'Полный s = {2,1,1,3,0,1,0,0,1,2,0}. Сумма частот 11 совпадает с длиной входа; s не является отсортированным входным массивом.',
  'Во внутреннем цикле j считает повторы от 0 до s[i]−1, а печатать нужно ключ i. Вывод 0,0,1,2,3,3,3,5,8,9,9; A и B дают g.'
 ]),generate:counting(true)});
 register('B-2025A-1',{mechanism:'inclusive-array-index-range-even-value-sum',solution:steps([
  'i начинается с k, а while допускает i≤m: обе границы диапазона включены. Проверять нужно чётность значения array[i], а не номера i.',
  'Условие A = array[i] mod 2 = 0 выбирает чётные элементы; только они прибавляются к s. Нечётные значения всё равно должны быть пройдены.',
  'B = i ← i+1 стоит вне if и выполняется на каждой итерации. Так i достигнет m+1 и завершит цикл; уменьшение i не приближает к этой границе. Ответ a.'
 ]),generate:c=>{
  const [arr,k,m]=take(c,[[[8,5,12,7,18,4,11,6],2,7],[[3,14,9,22,5,16,8],3,7],[[20,7,6,15,10,3,12,4],1,6]]),picked=arr.slice(k-1,m).filter(x=>x%2===0),sum=picked.reduce((a,b)=>a+b,0),indexSum=arr.reduce((s,x,i)=>s+(i+1>=k&&i+1<=m&&(i+1)%2===0?x:0),0);
  return make('Чётное значение внутри диапазона',`Массив ${list(arr)}, индексы от 1. Цикл рассматривает i=${k}…${m} включительно и прибавляет A[i] только при A[i] mod 2=0. Какова итоговая сумма при начальном s=0?`,sum,[indexSum,sum+arr.filter(x=>x%2===0).length,sum+1,arr.slice(k-1,m).reduce((a,b)=>a+b,0)],[`В выбранном диапазоне значения ${list(arr.slice(k-1,m))}; индексы за его пределами не участвуют.`,`Среди них чётные ${list(picked)}. Проверяем значения, поэтому чётный индекс сам по себе не даёт слагаемого.`,`s = ${picked.join(' + ')} = ${sum}; после позиции ${m} i увеличивается до ${m+1} и цикл заканчивается.`]);
 }});

 register('B-2025A-2',{mechanism:'quadratic-array-mode-suffix-count-strict-record',solution:steps([
  'Для каждой позиции i счётчик c=1 уже учитывает arr[i]. В хвосте i+1…n прибавляют 1 только при arr[i]=arr[j]: это A.',
  'Сравниваются частоты, а не сами значения: если m_c<c, записывают m_c=c и m=arr[i]. Строгое сравнение сохраняет ранее найденную моду при равной частоте.',
  'В {2,1,1,9,6,6,2,5,6} значения 2 и 1 встречаются по два раза, 6 — трижды. Первый просмотр 6 насчитает все три; возвращается 6. A и B соответствуют c.'
 ]),generate:c=>{
  const arr=take(c,[[4,7,4,9,7,4,2,7,4],[8,3,8,3,6,3,8],[5,2,5,2,9,2,5,2]]);let mode=arr[0],best=1;const trace=[];for(let i=0;i<arr.length-1;i++){let count=1;for(let j=i+1;j<arr.length;j++)if(arr[i]===arr[j])count++;if(count>best){mode=arr[i];best=count}trace.push(`i=${i+1}: c=${count}, m=${mode}, m_c=${best}`)}
  return make('Мода и равенство частот',`Для ${list(arr)} алгоритм начинает m=A[1], m_c=1. Для каждого i считает c=1 плюс совпадения A[i] в хвосте i+1…n; меняет m только при c>m_c. Индексы от 1. Какое m вернётся?`,mode,[...new Set(arr)].filter(x=>x!==mode).concat(best,Math.max(...arr)+1),[`Первое появление каждого значения позволяет посчитать все его вхождения; последующие считают только остаток.`,trace.join('; ')+'.',`Итог m=${mode}, m_c=${best}. При равенстве частот новый кандидат прежнюю моду не перезаписывает.`]);
 }});

 register('B-2025A-3',{mechanism:'positive-contiguous-subarray-nested-sum-first-match',solution:steps([
  'Для каждого start сумма начинается с 0. end должен идти до N включительно: A=N; число targetSum не является границей индекса.',
  'На каждом end прибавляют новый элемент: B=sum+arr[end]. Присваивание только arr[end] потеряло бы ранее накопленную часть отрезка.',
  'Если sum>targetSum, положительные следующие элементы уже не уменьшат сумму, поэтому внутренний цикл можно прервать. В примере 6,3,2,5,1,1,7,3 при цели 14 первый найденный отрезок — позиции 4…7: 5+1+1+7=14.',
  'При равенстве выводятся границы и выполняется return: нужен первый найденный отрезок в порядке start, затем end. A и B дают b; для отрицательных элементов раннее прекращение не обосновано.'
 ]),generate:c=>{
  const [arr,target]=take(c,[[[4,7,2,6,3,5,8],11],[[8,3,5,2,7,4,6],14],[[3,6,2,9,5,4],17]]);let found=null;const trace=[];
  outer:for(let start=0;start<arr.length;start++){let sum=0;const states=[];for(let end=start;end<arr.length;end++){sum+=arr[end];states.push(`${end+1}:${sum}`);if(sum===target){found=[start+1,end+1];trace.push(`start=${start+1}, end:sum ${states.join(', ')}`);break outer}if(sum>target)break}trace.push(`start=${start+1}, end:sum ${states.join(', ')}`)}
  const answer=found?found.join(', '):'не найден';
  return make('Первый непрерывный отрезок',`Массив положительных чисел ${list(arr)}, цель ${target}. Индексы от 1. start перебирают от 1; для каждого start накапливают сумму при end=start…n. При превышении цели переходят к следующему start, при равенстве сразу возвращают start,end. Какие границы вернутся?`,answer,['не найден','1, 3','2, 5','3, 6',found?[found[0]-1,found[1]-1].join(', '):'1, 2'],[`Для нового start сумма снова 0; значения внутри отрезка должны идти подряд.`,trace.join('; ')+'.',found?`Первое равенство: ${arr.slice(found[0]-1,found[1]).join(' + ')} = ${target}, границы ${answer}.`:`Каждый start исчерпан или сумма превысила ${target}; положительные слагаемые не могут исправить превышение.`]);
 }});

 register('B-2025A-4',{mechanism:'reverse-decimal-digits-accumulator-times-ten',solution:steps([
  'num сохраняет исходное число для вывода, а temp — ещё не обработанную часть. Поэтому A = temp>0; num в цикле не меняется и не подходит для остановки.',
  'rm=temp mod 10 выделяет последнюю цифру; B=rev×10+rm сдвигает накопленную запись и дописывает эту цифру. C=⌊temp/10⌋ убирает её из остатка.',
  'Для 456: rev 0→6→65→654, temp 456→45→4→0. Для 23407: rev 0→7→70→704→7043→70432. Внутренний ноль сохраняется умножением на 10; вариант g.'
 ]),generate:c=>{
  const num=take(c,[50627,83041,47063]);let temp=num,rev=0;const trace=[];while(temp){const d=temp%10,old=rev;rev=rev*10+d;trace.push(`${temp}: rm=${d}, rev=${old}×10+${d}=${rev}`);temp=Math.floor(temp/10)}
  return make('Разворот с внутренним нулём',`Для num=${num}: temp=num, rev=0; пока temp>0, выполнить rm=temp mod 10; rev=rev×10+rm; temp=⌊temp/10⌋. Какое значение rev будет выведено вместе с исходным num?`,rev,[Number(String(num).replaceAll('0','').split('').reverse().join('')),digits(num).reduce((a,b)=>a+b,0),num,Math.floor(rev/10)],[`num остаётся ${num}; меняются только temp и rev.`,trace.join('; ')+'.',`Когда temp=0, rev=${rev}. Нулевую цифру тоже обрабатывают: она сдвигает уже собранное число на разряд.`]);
 }});

 register('B-2025A-5',{mechanism:'first-n-primes-trial-divisors-to-sqrt-count-output',solution:steps([
  'Каждый кандидат number≥2 начинает с isPrime=true. Если делитель i от 2 до ⌊√number⌋ найден, A=isPrime←false и внутренний цикл прекращается.',
  'Проверки до корня достаточно: у составного числа хотя бы один множитель не больше корня. Для 2 и 3 диапазон пуст, они остаются простыми.',
  'После вывода простого count увеличивают ровно на 1: B=count←count+1. Старт count=1 означает, что после N выводов получится N+1; составные кандидаты счётчик не меняют. Для N=6 выводятся 2,3,5,7,11,13; c.'
 ]),generate:c=>{
  const N=take(c,[7,9,11]),primes=[],rejected=[];let number=2;while(primes.length<N){let divisor=0;for(let i=2;i*i<=number;i++)if(number%i===0){divisor=i;break}if(divisor)rejected.push(`${number} делится на ${divisor}`);else primes.push(number);number++;}const answer=`последнее ${primes[N-1]}; count ${N+1}`;
  return make('Счётчик выведенных простых',`count=1, number=2. Пока count≤${N}, кандидат проверяют делителями 2…⌊√number⌋. Простое число выводят и увеличивают count на 1; number увеличивают после любого кандидата. Каковы последнее выведенное число и count после завершения?`,answer,[`последнее ${primes[N-1]}; count ${N}`,`последнее ${N}; count ${N+1}`,`последнее ${primes[N-2]}; count ${N}`],[`Составные кандидаты отклоняются: ${rejected.join('; ')}.`,`Выведено ${N} простых: ${primes.join(', ')}.`,`После последнего вывода count=${N+1}, условие count≤${N} ложно; последнее число ${primes[N-1]}.`]);
 }});

 register('B-2025A-7',{mechanism:'recursive-list-reversal-previous-node-parameter',solution:steps([
  'Вызов reverseList(head,elm) получает текущий узел и прежний узел. Если продолжение есть, сначала вызывают reverseList(head.next,head), поэтому A=head.next.',
  'Последний исходный узел становится listHead и возвращается через все уровни рекурсии как новая голова. Возврат не должен подменять его очередным head.',
  'На каждом уровне head.next=elm обращает ссылку к предшественнику: B=elm. У исходной головы elm=undefined, поэтому она становится хвостом. Ответ a. Код обращается к head.next до проверки пустоты и предполагает непустой вход.'
 ]),generate:c=>{
  const a=take(c,[[14,25,36,47],[9,18,27],[11,23,35,47,59]]),out=a.slice().reverse(),answer=`head=${out[0]}; ${seq(out)} → ∅`;
  return make('Возврат из рекурсивного разворота',`Непустой список ${seq(a)} → ∅. Вызывают reverseList(head,∅): если head.next существует, рекурсивно reverseList(head.next,head), иначе новая голова=head; после вызова head.next=elm. Какая голова и цепочка будут возвращены?`,answer,[`head=${a[0]}; ${seq(a)} → ∅`,`head=${a[0]}; ${seq(out)} → ∅`,`head=${out[0]}; ${seq(out)} → ${out[0]}`],[`Спуск проходит ${seq(a)}; elm на каждом шаге хранит предыдущий узел.`,`База возвращает последний узел ${out[0]}. При возврате ссылки становятся ${out.slice(0,-1).map((x,i)=>`${x}.next=${out[i+1]}`).join('; ')}.`,`На исходной голове ${a[0]}.next=∅. Все уровни возвращают одну новую голову ${out[0]}, итог ${seq(out)} → ∅.`]);
 }});

 register('B-2025A-8',{mechanism:'stack-one-based-occupied-top-pointer',solution:steps([
  'tos указывает на занятую вершину, а не на свободное место. Пусто при tos=0, полный стек при tos=10; допустимые ячейки stck имеют индексы 1…10.',
  'push сначала увеличивает tos на 1 и только затем пишет stck[tos]. Так первая запись попадёт в stck[1], а не в недопустимую stck[0].',
  'pop сначала сохраняет stck[tos] в item, затем уменьшает tos. Иначе чтение пропустит вершину. A=tos+1, B=чтение затем tos−1: b; после парных push и pop пустой стек вновь имеет tos=0.'
 ]),generate:integerStack(false)});

 register('B-2025A-9',{mechanism:'bfs-adjacency-matrix-fifo-mark-on-enqueue',solution:steps([
  'В очередь сначала помещается 1 и сразу отмечается посещённой. При извлечении 1 печатается 1, а её соседи 2 и 4 добавляются по возрастанию: очередь [2,4].',
  'Извлекаем 2, добавляем её непосещённых соседей 3 и 5: [4,3,5]. Извлекаем 4; её сосед 5 уже отмечен при добавлении, поэтому второй раз в очередь не попадает.',
  'Далее извлекаются 3 и 5; новых вершин нет. Порядок 1,2,4,3,5 соответствует c. FIFO сохраняет сначала все вершины ближнего уровня, затем следующего.'
 ]),generate:graphTask(true)});

 register('B-2025A-10',{mechanism:'singly-linked-list-insert-after-first-matching-value',solution:steps([
  'x начинает с head. Пока x не undefined, можно безопасно читать x.data; если совпадения нет, переходят к x.next. Поэтому A=not undefined.',
  'При первом x.data=targetData создаётся y. Сначала y.next=x.next сохраняет прежнее продолжение цепочки, затем x.next=y подключает новый узел.',
  'После вставки цикл завершается. Если совпадение не найдено, новый узел не создаётся и список не меняется. B=x.next, ответ d; присваивание y.next=x создало бы цикл.'
 ]),generate:c=>{
  const a=take(c,[['A','B','C','B','D'],['K','L','M','N'],['P','Q','R','S']]),target=take(c,['B','N','Z']),index=a.indexOf(target),out=a.slice();if(index>=0)out.splice(index+1,0,'X');const afterAll=[];for(const x of a){afterAll.push(x);if(x===target)afterAll.push('X')}
  return make('Вставить после первого совпадения',`Список ${seq(a)} → ∅. insertAfter('${target}','X') идёт от головы, вставляет X после первого совпавшего значения и прекращает поиск. Если совпадений нет, ничего не меняет. Какая цепочка получится?`,seq(out),[seq(['X',...a]),seq(a.concat('X')),seq(afterAll),seq(out.slice().reverse())],[`Проверяем значения слева направо: ${index>=0?`первое ${target} на позиции ${index+1}`:`значение ${target} отсутствует`}.`,index>=0?`Сначала X.next=${a[index+1]||'∅'}, затем ${target}.next=X; это сохраняет хвост.`:'Поиск достигает ∅ без создания узла; вставка в голову или конец не предусмотрена.',`Результат ${seq(out)}. ${index>=0?'После первой вставки поиск прекращается, повторные значения дальше не обрабатываются.':'Все старые ссылки остаются прежними.'}`]);
 }});

 register('B-2025A-11',{mechanism:'bubble-sort-shrinking-bound-no-swap-termination',solution:steps([
  'maxIdx=n−1 — последняя левая позиция сравниваемой пары. Нужно maxIdx>0: при maxIdx=1 ещё требуется сравнить элементы 1 и 2.',
  'exchange=true запускает первый проход; в начале каждого прохода флаг очищается. Любой обмен вновь ставит true. Цикл продолжается только если предыдущий проход имел обмен: B=exchange=true.',
  'В исходном примере пятый проход уже даёт {1,2,6,7,8,9,11,12,14,18}, но содержит обмен. Шестой проходит без обменов, ставит exchange=false и завершает цикл. A=maxIdx>0, ответ a.'
 ]),generate:c=>{
  const a=take(c,[[2,5,7,9,4,11],[6,1,3,5,2,8],[1,2,4,3,5,6]]).slice(),before=a.slice();let bound=a.length-1,exchange=true,passes=0,total=0;const trace=[];while(bound>0&&exchange){exchange=false;let swaps=0;for(let i=0;i<bound;i++)if(a[i]>a[i+1]){[a[i],a[i+1]]=[a[i+1],a[i]];exchange=true;swaps++}bound--;passes++;total+=swaps;trace.push(`проход ${passes}: ${list(a)}, обменов ${swaps}`)}
  return make('Сколько проходов до остановки',`quickBubble получает ${list(before)}. exchange=true, maxIdx=n−1; пока maxIdx>0 и exchange=true: очистить exchange, пройти пары i=1…maxIdx слева направо с обменом при A[i]>A[i+1], затем maxIdx--. При обмене exchange=true. Сколько полных проходов выполнится?`,passes,[passes-1,passes+1,before.length-1,total],[`Флаг очищается перед проходом, поэтому отсутствие обменов можно установить только после его выполнения.`,trace.join('; ')+'.',`Выполнено ${passes} проходов; ${exchange?'граница сравнений достигла нуля':'последний проход не имел обменов'}.`]);
 }});

 register('B-2025A-13',{mechanism:'bst-delete-right-subtree-minimum-successor-removal',solution:steps([
  'Поиск сравнивает key с node.key и рекурсивно меняет нужного ребёнка. Если найденный узел не имеет правого поддерева, его заменяют левым поддеревом.',
  'Если правое поддерево есть, преемник — его минимальный ключ. A=node.right начинает поиск в нём; B=node2.left is not undefined ведёт по левым ссылкам до минимума.',
  'Найденный ключ копируют в node.key и затем удаляют его прежний узел из правого поддерева. Поэтому C=node2.key, а не исходный key. Иначе остался бы дубликат.',
  'В вызове root←remove(root,2) возвращаемая ссылка сохраняет обновлённый корень дерева. Выражения node.right, наличие node2.left и node2.key соответствуют h.'
 ]),generate:c=>{
  const [root,left,right,succ,child]=take(c,[[40,20,70,50,55],[60,30,90,75,80],[35,15,65,45,52]]),answer=`корень ${succ}; левый ребёнок ${right} = ${child}`;
  return make('Удаление корня с преемником',`BST: корень ${root}, его левый ребёнок ${left}, правый ${right}; у ${right} левый ребёнок ${succ}; у ${succ} нет левого ребёнка, правый — ${child}. Все остальные дети пусты. remove при отсутствии правого поддерева возвращает левое; иначе копирует минимум правого поддерева и рекурсивно удаляет его прежний ключ. Удаляют ${root}. Каковы новый ключ корня и ключ левого ребёнка ${right}?`,answer,[`корень ${right}; левый ребёнок ${right} = ${succ}`,`корень ${succ}; левый ребёнок ${right} = ${succ}`,`корень ${succ}; левый ребёнок ${right} = ∅`],[`В правом поддереве начинаем с ${right}, идём влево к ${succ}; дальше влево нельзя. Минимум — ${succ}.`,`Копируем ${succ} на место ${root}, затем удаляем прежний ключ ${succ}. У этого узла есть правый ребёнок ${child}, поэтому алгоритм ещё раз копирует преемника: ключ становится ${child}.`,`Прежний лист ${child} удаляется. Новый корень имеет ключ ${succ}, левый ребёнок ${right} — ключ ${child}; все ключи встречаются ровно один раз.`]);
 }});
 register('B-2026S-1',{mechanism:'sequential-scalar-overwrite-array-index-evaluation',solution:steps([
  'Старт x=1,y=2,z=3, ar={0,0}. Присваивание y←x заменяет y на 1. Затем ar[x]←y при текущем x=1 записывает 1 в ar[1].',
  'z←y даёт z=1; x←z оставляет x=1. Начальные y=2 и z=3 уже перезаписаны и больше не участвуют.',
  'ar[2]←z+ar[1]=1+1=2. Выводятся ar[1],ar[2], то есть 1,2: вариант c. Присваивания выполняются последовательно, не одновременно.'
 ]),generate:c=>{
  const mode=v(c),base=take(c,[3,5,7]);let x=mode===1?2:1,y=9,z=11,ar=[base,base+2];const initial=`x=${x}, y=${y}, z=${z}, ar=${list(ar)}`,trace=[],code=[];
  const op=(line,fn)=>{code.push(line);fn();trace.push(`${line}: x=${x},y=${y},z=${z},ar=${list(ar)}`)};
  if(mode===0){op('y ← x+2',()=>y=x+2);op('ar[x] ← y',()=>ar[x-1]=y);op('z ← y+x',()=>z=y+x);op('x ← 2',()=>x=2);op('ar[x] ← z+ar[1]',()=>ar[x-1]=z+ar[0]);}
  else if(mode===1){op('y ← x',()=>y=x);op('ar[x] ← y',()=>ar[x-1]=y);op('z ← ar[1]+y',()=>z=ar[0]+y);op('x ← 1',()=>x=1);op('ar[x] ← z+ar[2]',()=>ar[x-1]=z+ar[1]);}
  else{op('y ← ar[2]',()=>y=ar[1]);op('ar[x] ← y',()=>ar[x-1]=y);op('z ← y−x',()=>z=y-x);op('x ← 2',()=>x=2);op('ar[x] ← z+ar[1]',()=>ar[x-1]=z+ar[0]);}
  return make('Индекс читается в момент присваивания',`Начальные ${initial}; массив индексируется от 1. Выполните строки кода последовательно. Что напечатает output ar[1], ar[2]?`,ar.join(', '),[ar.slice().reverse().join(', '),[base,base+2].join(', '),[ar[0],ar[1]+1].join(', ')],[trace.slice(0,2).join('; ')+'.',trace.slice(2,4).join('; ')+'.',trace[4]+`. Вывод ${ar.join(', ')}; новое x влияет только на последующие обращения.`],code.join('\n')+'\noutput ar[1], ar[2]');
 }});

 register('B-2026S-2',{mechanism:'independent-if-then-elseif-overwrites-earlier-result',solution:steps([
  'retvar начинается с w. При argval=92 первый if (>90) записывает a, но после endif запускается второй независимый if. Условие >70 истинно, поэтому a перезаписывается на b.',
  'При 72 первая проверка ложна, вторая >70 истинна: b. При −10 проверки >90, >70 и >60 ложны, но ≤60 истинна: d.',
  'Фактический вывод b,b,d — d. Задание прямо предупреждает об ошибке спецификации: нужно исполнить данный код. w не сохраняется ни для одного целого, потому что вторая цепочка покрывает все значения.'
 ]),generate:c=>{
  const vals=take(c,[[95,65,-3],[90,71,60],[91,70,61]]),run=x=>x>70?'b':x>60?'c':'d',answer=vals.map(run).join(', ');
  return make('Независимый if перезаписывает результат',`Вызовите f для ${list(vals)} по порядку. Исполняйте код как написано: первая проверка и следующая цепочка независимы. Какие три символа вернутся?`,answer,[vals.map(x=>x>90?'a':run(x)).join(', '),'a, b, d','b, b, b','b, c, d','b, c, c'],vals.map(x=>`${x}: первый if ${x>90?'записывает a':'оставляет w'}; вторая цепочка выбирает ${x>70?'>70':x>60?'>60':'≤60'} и записывает ${run(x)}.`),'f(x):\n  ret ← "w"\n  if x>90: ret ← "a"\n  endif\n  if x>70: ret ← "b"\n  elseif x>60: ret ← "c"\n  else: ret ← "d"\n  endif\n  return ret');
 }});

 register('B-2026S-4',{mechanism:'harshad-digit-sum-preserve-original-for-remainder',solution:steps([
  'num←n сохраняет исходное n для финальной проверки. При n<1 функция сразу возвращает false, поэтому сумма цифр положительного входа не будет нулевой.',
  'A=num mod 10 прибавляет последнюю цифру; B=⌊num/10⌋ убирает её. Для 156: num 156→15→1→0, sum 0→6→11→12.',
  'После цикла num=0, поэтому проверка num mod sum дала бы нулевой остаток для любого положительного входа. Нужна C=n mod sum=0: 156 mod 12=0, частное 13. Вариант f.'
 ]),generate:c=>{
  const n=take(c,[1729,258,1008]),ds=digits(n),sum=ds.reduce((a,b)=>a+b,0),rem=n%sum,answer=`sum=${sum}; ${rem===0?'true':'false'}`;
  return make('Делимость на сумму цифр',`n=${n}, num=n, sum=0. Пока num>0: sum+=num mod 10; num=⌊num/10⌋. Возвращается n mod sum=0. Укажите итоговую сумму и логический результат.`,answer,[`sum=${sum}; ${rem===0?'false':'true'}`,`sum=${ds.length}; true`,`sum=${sum+1}; false`],[`Извлекаются цифры справа налево: ${ds.slice().reverse().join(', ')}.`,`sum=${ds.join(' + ')}=${sum}; рабочее num после цикла 0, исходное n остаётся ${n}.`,`${n} = ${Math.floor(n/sum)}×${sum} + ${rem}; остаток ${rem}, результат ${rem===0?'true':'false'}.`]);
 }});

 register('B-2026S-7',{mechanism:'recursive-linear-search-descending-index-return-position',solution:steps([
  'linearSearch вызывает recursive(searchKey,N), то есть начинает с последней позиции массива {3,4,2,5,9}, N=5.',
  'При совпадении возвращается текущий index: A=index. Возврат 1 или index−1 не являлся бы позицией найденного элемента.',
  'При несовпадении B=index−1 сдвигает поиск на соседний элемент слева. При index<1 возвращается −1 до чтения массива. Постоянное N−1 не продвигало бы повторные вызовы; ответ d.'
 ]),generate:c=>{
  const arr=take(c,[[17,9,31,6,24,12],[25,8,19,43,11,37],[4,18,33,7,29,45]]),target=take(c,[9,43,26]),seen=[];let index=arr.length;while(index>=1){seen.push(`${index}:${arr[index-1]}`);if(arr[index-1]===target)break;index--;}const result=index>=1?index:-1,answer=`индекс ${result}; сравнений ${seen.length}`;
  return make('Рекурсивный поиск с конца',`Массив ${list(arr)} без повторов, индексы от 1. recursive(target,index) при index<1 возвращает −1; иначе сравнивает A[index] с ${target}, при совпадении возвращает index, при несовпадении вызывает index−1. Начальный index=${arr.length}. Каковы результат и число сравнений элементов с целью?`,answer,[`индекс ${result}; сравнений ${seen.length+1}`,`индекс ${result===-1?0:result-1}; сравнений ${seen.length}`,`индекс ${result}; сравнений ${Math.max(0,seen.length-1)}`],[`Сравнения выполняются справа налево, а не бинарным делением массива.`,`Пары индекс:значение ${seen.join(' → ')}.`,`Итоговый индекс ${result}; сравнений ${seen.length}. ${result===-1?'Вызов index=0 возвращает −1 без чтения и без нового сравнения элемента.':'При совпадении дальнейшей рекурсии нет.'}`]);
 }});

 register('B-2026S-8',{mechanism:'circular-queue-zero-based-front-rear-count-wrap',solution:steps([
  'count хранит число элементов независимо от front и rear. Запись допустима при count<capacity: A=<capacity. rear указывает на следующую свободную позицию.',
  'После чтения item[front] позиция очищается, count уменьшается, а front=(front+1) mod capacity: B. При capacity=7 переход после 6 ведёт на 0.',
  'На рисунке front=3,rear=1,count=5. enqueue(51) записывает item[1], затем rear=2,count=6. dequeue возвращает item[3]=17, затем front=4,count=5.',
  'Финальные показатели: front=4,rear=2,count=5. Логический порядок 13,27,19,34,51 пересекает границу массива; ответ e.'
 ]),generate:c=>{
  const [capacity,front0,initial]=take(c,[[7,5,[12,23,34,45]], [8,6,[18,29,40,51,62]], [6,4,[11,22,33,44,55]]]);let front=front0,count=initial.length,rear=(front+count)%capacity;const rear0=rear,slots=Array(capacity);initial.forEach((x,i)=>slots[(front+i)%capacity]=x);const ops=[['enq',71],['enq',82],['deq'],['deq'],['enq',93]],out=[],trace=[];
  for(const [op,x]of ops){let returned;if(op==='enq'){returned=count<capacity;if(returned){slots[rear]=x;rear=(rear+1)%capacity;count++}}else{if(count){returned=slots[front];slots[front]=undefined;front=(front+1)%capacity;count--}out.push(returned)}trace.push(`${op}(${x??''}) → ${returned}; front=${front},rear=${rear},count=${count}`)}const answer=`pop ${list(out)}; front=${front}, rear=${rear}, count=${count}`;
  return make('Переход через конец кольцевой очереди',`Ёмкость ${capacity}, индексы 0…${capacity-1}. Сначала front=${front0}, rear=${rear0}, count=${initial.length}; от front в порядке извлечения лежат ${list(initial)}. enqueue пишет в rear только при count<capacity и сдвигает rear на 1 по модулю ёмкости; dequeue читает front и так же сдвигает его. Выполните enqueue(71), enqueue(82), dequeue(), dequeue(), enqueue(93). Каковы два извлечённых значения и итоговые указатели с count?`,answer,[`pop ${list(out.slice().reverse())}; front=${front}, rear=${rear}, count=${count}`,`pop ${list(out)}; front=${rear}, rear=${front}, count=${count}`,`pop ${list(out)}; front=${front}, rear=${rear}, count=${count+1}`],[`Начальная занятая область идёт от ${front0} по кольцу; rear=${rear0} — место следующей записи.`,trace.slice(0,2).join('; ')+'.',trace.slice(2).join('; ')+'.',`Состояние после всех операций: ${answer}. Отклонённая запись в полную очередь не меняет rear или count.`]);
 }});

 register('B-2026S-9',{mechanism:'binary-tree-recursive-height-size-perfect-capacity',solution:steps([
  'getHeight(undefined)=0, а высота узла равна 1+max(высота слева, высота справа). Здесь высота измеряется числом уровней: лист имеет высоту 1.',
  'getSize должен посчитать текущий узел плюс оба поддерева: B=getSize(left)+getSize(right)+1. Без +1 листья имели бы размер 0.',
  'В двоичном дереве высоты h максимум узлов 1+2+…+2^(h−1)=2^h−1. Достижение этого максимума требует заполнить все уровни, поэтому A=size+1=pow(2,height).',
  'Правильное сочетание b. Сам код для пустого дерева тоже возвращает true: size=0,height=0 и 0+1=2^0; это следует из его базовых случаев.'
 ]),generate:c=>{
  const shapes=take(c,[[[null,null],[null,null]],[[[null,null],null],[null,null]],[[[null,null],[null,null]],[[null,null],[null,null]]]]);
  const size=t=>t?1+size(t[0])+size(t[1]):0,height=t=>t?1+Math.max(height(t[0]),height(t[1])):0,repr=t=>t?'●('+repr(t[0])+','+repr(t[1])+')':'∅';
  const n=size(shapes),h=height(shapes),perfect=n+1===2**h,answer=`height=${h}, size=${n}; ${perfect?'true':'false'}`;
  return make('Размер и высота бинарного дерева',`Структура дерева: ${repr(shapes)}. ●(L,R) — один узел с левым и правым поддеревьями, ∅ — пусто. Для пустого высота и размер 0; для узла height=1+max(leftHeight,rightHeight), size=1+leftSize+rightSize. Проверка: size+1=2^height. Каковы height, size и результат?`,answer,[`height=${h-1}, size=${n}; false`,`height=${h}, size=${n}; ${perfect?'false':'true'}`,`height=${h}, size=${n-1}; false`],[`Левое поддерево: высота ${height(shapes[0])}, размер ${size(shapes[0])}; правое: высота ${height(shapes[1])}, размер ${size(shapes[1])}.`,`С корнем height=1+max(${height(shapes[0])},${height(shapes[1])})=${h}; size=1+${size(shapes[0])}+${size(shapes[1])}=${n}.`,`Проверяем ${n}+1=${n+1} и 2^${h}=${2**h}: ${perfect?'равны, все уровни заполнены':'не равны, полного заполнения нет'}.`]);
 }});

 register('B-2026S-10',{mechanism:'recursive-merge-two-sorted-linked-lists-stable-tie',solution:steps([
  'Если одна голова undefined, возвращают оставшуюся цепочку другой: она уже отсортирована. Дальше оба узла существуют и можно сравнить их val.',
  'A=head1.val≤head2.val выбирает меньшую голову, при равенстве — из первого списка. После выбора head1 следующая рекурсия получает head1.next и прежний head2: B=head1.next.',
  'Иначе выбирают head2 и продолжают с head1 и head2.next: C=head2.next. За каждый шаг ровно один список укорачивается, остальные узлы не теряются. Ответ c.'
 ]),generate:c=>{
  const [a,b]=take(c,[[[2,6,9,14],[3,6,10,15]],[[1,5,12],[2,4,5,8,13]],[[4,7,11,18],[1,7,9,20]]]);let i=0,j=0;const out=[],trace=[];while(i<a.length&&j<b.length){const first=a[i]<=b[j];trace.push(`${a[i]}≤${b[j]}: ${first?'берём первый':'берём второй'}`);out.push(first?'A'+a[i++]:'B'+b[j++])}const remainder=[...a.slice(i).map(x=>'A'+x),...b.slice(j).map(x=>'B'+x)];out.push(...remainder);const valueOnly=out.map(x=>x.slice(1));
  return make('Слияние с сохранением источника при равенстве',`Два списка по возрастанию: A=${list(a)}, B=${list(b)}. Рекурсивное слияние берёт A при A.val≤B.val, иначе B; продвигает только выбранную голову. При пустом списке возвращает весь другой. Укажите порядок узлов с метками источника, например A2 означает узел 2 из A.`,seq(out),[seq(out.slice().reverse()),seq(a.map(x=>'A'+x).concat(b.map(x=>'B'+x))),seq(out.map(x=>x[0]==='A'&&b.includes(Number(x.slice(1)))?'B'+x.slice(1):x))],[trace.join('; ')+'.',`После исчерпания одного списка целиком присоединяется хвост ${seq(remainder)||'∅'}.`,`Итог ${seq(out)}; значения ${list(valueOnly)} отсортированы, а при равенстве узел A выбран раньше B.`]);
 }});

 register('B-2026S-11',{mechanism:'counting-sort-one-based-key-and-output-cursors',solution:steps([
  'Для каждого значения k=arr[i] увеличивается count[k]. В примере {3,6,1,5,3,4,5} частоты ключей 1…6 равны {1,0,2,1,2,1}; их сумма 7.',
  'Во второй фазе k — значение ключа, а i — следующая позиция результата. Проверять наличие надо по count[k]>0: A. count[i] смешало бы эти разные индексы.',
  'Ключ k записывают count[k] раз, после каждой записи увеличивая i на 1: B=i←i+1. Получается {1,3,3,4,5,5,6}, i в конце 8; ответ d.'
 ]),generate:counting(false)});

 register('B-2026S-16',{mechanism:'two-byte-utf8-six-bit-low-part-quotient',solution:steps([
  'Шаблон двух байтов — 110xxxxx 10xxxxxx: второй байт имеет 6 мест под младшие биты кодовой точки, первый — 5 мест под оставшиеся старшие биты.',
  'Шесть младших битов выделяются остатком по 2^6=64; старшие — целым частным от деления на 64. Поэтому оба пропуска равны 64, вариант c.',
  'Для U+00AE кодовая точка 174: 174=2×64+46. Первый байт 192+2=194 (11000010), второй 128+46=174 (10101110); возвращается {194,174}, именно в таком порядке.'
 ]),generate:c=>{
  const cp=take(c,[0x03A9,0x0416,0x07A5])+c.int(0,10),hi=Math.floor(cp/64),lo=cp%64,b1=192+hi,b2=128+lo,answer=`${b1}, ${b2}`;
  return make('Заполнение двух байтов UTF-8',`Кодовая точка U+${cp.toString(16).toUpperCase().padStart(4,'0')} равна ${cp} в десятичной записи и лежит в диапазоне 128…2047. Заполните шаблон 110xxxxx 10xxxxxx младшими 11 битами. Какие два десятичных байта получатся по порядку?`,answer,[`${b2}, ${b1}`,`${192+Math.floor(cp/32)}, ${128+cp%32}`,`${hi}, ${lo}`,`${b1}, ${b2+1}`],[`В младшей группе 6 бит: ${cp}= ${hi}×64 + ${lo}.`,`Первый байт: 192+${hi}=${b1} (${bit(b1)}); второй: 128+${lo}=${b2} (${bit(b2)}).`,`Проверка полезных битов: (${b1}−192)×64+(${b2}−128)=${cp}. Ответ ${answer}.`]);
 }});
})();
