/* Question-specific authored algorithms. Standalone, no COURSE dependency. */
(()=>{
 'use strict';
 const {register,fmt}=QuestLessons;
 const NL=String.fromCharCode(10);
 const S=(...rows)=>rows.map(s=>{const i=s.indexOf('|');return{title:s.slice(0,i),text:s.slice(i+1)}});
 const C=(title,prompt,answer,wrong,...rows)=>({title,prompt,answer:String(answer),wrong:wrong.map(String),steps:S(...rows)});
 const F=(n,p=4)=>fmt(Number(n.toFixed(p)));
 const V=a=>'{'+a.map(x=>typeof x==='number'?F(x):x).join('; ')+'}';
 const mode=({seed,role})=>((Number(seed)>>>0)+({method:0,transfer:1,proof:2}[role]||0))%3;
 const warm=r=>{r();r();r()};
 const sum=a=>a.reduce((s,x)=>s+x,0);
 const letters='ABCDEFGHJKLMNPQRSTUVWXYZ';
 const word=(int,n)=>Array.from({length:n},()=>letters[int(0,letters.length-1)]).join('');
 const reverse=s=>[...s].reverse().join('');
 const numeric=(answer,wrongs)=>[...new Set(wrongs.map(String))].filter(v=>v!==String(answer));

 function palindromeTask(ctx){
  const {r,int}=ctx;warm(r);const half=word(int,int(3,5)),odd=int(0,1),kind=mode(ctx);
  let str=half+(odd?word(int,1):'')+reverse(half);
  if(kind!==0){const a=[...str],at=kind===1?int(0,half.length-2):half.length-1;a[a.length-1-at]=a[at]==='Z'?'Y':'Z';str=a.join('')}
  const checks=[];let ok=true;
  for(let i=0;i<Math.floor(str.length/2);i++){const j=str.length-1-i;checks.push(`${i+1}↔${j+1}: ${str[i]} ${str[i]===str[j]?'=':'≠'} ${str[j]}`);if(str[i]!==str[j]){ok=false;break}}
  const result=(b,n)=>`${b}; сравнений: ${n}`,answer=result(ok,checks.length);
  return C('Встречные указатели',`Строка «${str}». Индексы с 1. left=1, right=${str.length}. Пока left<right сравнивают символы: при различии сразу возвращают false, иначе left увеличивают на 1, right уменьшают на 1. Если различий нет, возвращают true. Каковы результат и число сравнений символов?`,answer,numeric(answer,[result(!ok,checks.length),result(ok,checks.length+1),result(ok,Math.max(0,checks.length-1)),result(true,str.length)]),`Пары|${checks.join('; ')}.`,`Остановка|${ok?'Указатели встретились или пересеклись; центральный символ не требует пары.':'Первая несовпавшая пара завершает проверку, оставшиеся пары не сравнивают.'}`,`Итог|Результат ${ok}, выполнено ${checks.length} сравнений. Полная успешная проверка длины ${str.length} потребовала бы floor(${str.length}/2) = ${Math.floor(str.length/2)} сравнений.`);
 }

 register('B-2024S-12',{mechanism:'minimal-two-ended-palindrome-comparison',solution:S(
  'Инвариант|i начинается с 1, j — с len. После каждой совпавшей пары i растёт, j уменьшается; уже проверены одинаковые по расстоянию от краёв символы.',
  'Граница|Всего разных пар floor(len/2). Поэтому i принимает значения 1…floor(len/2), что записывается i < (len ÷ 2) + 1 при целочисленном делении.',
  'Центр и ранний выход|Для MADAM длина 5: сравниваем 1↔5 и 2↔4, центральную D с собой не сравниваем. При первом различии цикл прекращается ещё раньше.',
  'Ответ|Подходит b. Условия с меньшей границей пропускают нужные пары; повторная проверка тех же пар нарушила бы требование минимума итераций.'),generate:palindromeTask});

 register('B-2024S-14',{mechanism:'cosine-dot-product-normalization',solution:S(
  'Скалярное произведение|Для {2,2,1,0,4} и {3,1,1,1,2}: sxy = 2×3 + 2×1 + 1×1 + 0×1 + 4×2 = 17.',
  'Квадраты длин|sxx = 4+4+1+0+16 = 25; syy = 9+1+1+1+4 = 16. Накопители складывают квадраты каждой координаты.',
  'Нормировка|Знаменатель sqrt(sxx×syy) = sqrt(25×16) = 20. Значение функции 17/20 = 0,85.',
  'Округление|До одного десятичного знака 0,85 округляется до 0,9 — вариант i. Деление выполняется после накопления всех координат.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=4+mode(ctx),a=Array.from({length:n},()=>int(1,5)),b=Array.from({length:n},()=>int(0,5));b[0]=a[0]+1;b[1]=0;
  const dot=sum(a.map((x,i)=>x*b[i])),xx=sum(a.map(x=>x*x)),yy=sum(b.map(x=>x*x)),ans=F(dot/Math.sqrt(xx*yy),3);
  return C('Косинусная близость',`Для векторов a=${V(a)}, b=${V(b)} вычислите (Σaᵢbᵢ)/sqrt((Σaᵢ²)(Σbᵢ²)). Округлите до 3 знаков после запятой.`,ans,numeric(ans,[F(dot/(xx+yy),3),F(dot/xx,3),F(dot/yy,3),F(dot*dot/(xx*yy),3),F(Math.sqrt(xx*yy)/dot,3)]),`Произведения|${a.map((x,i)=>`${x}×${b[i]}`).join(' + ')} = ${dot}.`,`Нормы|Σaᵢ² = ${xx}; Σbᵢ² = ${yy}; произведение = ${xx*yy}.`,`Деление|${dot}/sqrt(${xx*yy}) ≈ ${ans}. Округляем только итог.`);
 }});

 register('B-2024S-15',{mechanism:'ngram-window-inclusive-bounds',solution:S(
  'Размер окна|При старте i окно из n слов содержит индексы i, i+1, …, i+n−1. Поэтому B = i+n−1.',
  'Последний старт|Конец не должен превышать length: i+n−1 ≤ length, откуда i ≤ length−n+1. Поэтому A = length−n+1.',
  'Проверка примера|В «ITPEC includes members from 6 countries» шесть слов. При n=3 старты 1…4, последнее окно — слова 4…6: «from 6 countries».',
  'Ответ|Комбинация i. length−n потеряла бы последнее окно, а конец i+n добавил бы лишнее слово и мог выйти за массив.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=2+mode(ctx),len=n+int(3,6),words=Array.from({length:len},(_,i)=>'w'+(i+int(10,12)*10));
  const count=len-n+1,last=words.slice(-n).join(' '),answer=`${count} окон; последнее: ${last}`;
  return C('Скользящие n-граммы',`Текст: «${words.join(' ')}». Слова разделены пробелами. Постройте все последовательные окна длины ${n} со сдвигом на одно слово. Сколько окон получится и какое будет последним?`,answer,[`${count-1} окон; последнее: ${words.slice(len-n-1,len-1).join(' ')}`,`${len} окон; последнее: ${last}`,`${count} окон; последнее: ${words.slice(-(n-1)).join(' ')}`],`Границы|В тексте ${len} слов; окно длины ${n}, старт i, конец i+${n-1}.`,`Количество|Последний старт ${len}−${n}+1 = ${count}; значит, стартов и окон ${count}.`,`Последнее окно|Индексы ${count}…${len} дают «${last}».`);
 }});

 register('B-2024S-16',{mechanism:'sine-series-term-recurrence-stopping',solution:S(
  'Начальное состояние|vn=x — член x/1!, k=1 — его степень и индекс факториала, sum=x. Числовое значение x в оригинале не дано.',
  'Соседний член|После k←k+2 степень вырастает на 2, знак меняется, факториал получает множители (k−1)k. Поэтому vn←−vn×x²/((k−1)×k).',
  'Остановка|Продолжаем, пока abs(vn)>epsi. Малый по модулю член сначала рассчитывается и прибавляется, затем следующая проверка прекращает цикл.',
  'Ответ|A: >epsi, B: −vn×x²/((k−1)×k), комбинация h. Сравнение без модуля ошибочно остановилось бы на любом отрицательном члене.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const x=int(3,18)/10,eps=[.001,.0001,.00001][mode(ctx)];let term=x,total=x,k=1,prev=total;const trace=[`k=1: vn=${F(term,7)}, sum=${F(total,7)}`];let positive=x;
  while(Math.abs(term)>eps){k+=2;term=-term*x*x/((k-1)*k);prev=total;total+=term;positive+=Math.abs(term);trace.push(`k=${k}: vn=${F(term,7)}, sum=${F(total,7)}`)}
  const answer=`${F(total,6)}; последний k=${k}`;
  return C('Синус по соседним членам',`x=${fmt(x)} радиана, ε=${fmt(eps)}. Изначально k=1, vn=x, sum=x. Пока |vn|>ε: k←k+2; vn←−vn×x²/((k−1)k); sum←sum+vn. Чему равны sum (до 6 знаков) и последний k?`,answer,[`${F(prev,6)}; последний k=${k-2}`,`${F(positive,6)}; последний k=${k}`,`${F(total,6)}; последний k=${k+2}`],`Начало|${trace[0]}.`,`Итерации|${trace.slice(1).join('; ')}.`,`Остановка|Последний |vn|=${F(Math.abs(term),8)} ≤ ${fmt(eps)}. Этот член уже включён: sum≈${F(total,6)}, k=${k}.`);
 }});

 register('B-2024A-1',{mechanism:'two-cohort-transition-matrix-vector',solution:S(
  'Ориентация|N[1]=5000 велосипедистов, N[2]=100000 остальных. В P строки задают группу назначения, столбцы — исходную группу.',
  'Велосипедисты|pa=1−0,3=0,7 сохраняет велосипедистов, pb=0,02 добавляет новых: 0,7×5000+0,02×100000=3500+2000=5500.',
  'Остальные|pc=0,3 переводит бывших велосипедистов, pd=1−0,02=0,98 сохраняет остальных: 1500+98000=99500.',
  'Проверка|5500+99500=105000 — исходная численность сохранена. Формулы используют первую и вторую строки P соответственно; ответ a.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const a=int(12,50)*100,b=int(60,180)*100,leave=int(15,40),join=int(3,12),na=a*(100-leave)/100+b*join/100,nb=a*leave/100+b*(100-join)/100;
  return C('Переход между двумя группами',`В этом году ${a} человек пользуются велопрокатом, ${b} — нет. За год ${leave}% пользователей прекращают пользоваться, а ${join}% прежних непользователей начинают. Других изменений населения нет. Каковы две численности следующего года: пользователи; непользователи?`,V([na,nb]),[V([a*(100-leave)/100,b*(100-join)/100]),V([a*leave/100+b*join/100,a*(100-leave)/100+b*(100-join)/100]),V([nb,na])],`Первая группа|Остаются ${a}×${100-leave}%=${a*(100-leave)/100}; приходят ${b}×${join}%=${b*join/100}; всего ${na}.`,`Вторая группа|Приходят ${a}×${leave}%=${a*leave/100}; остаются ${b}×${100-join}%=${b*(100-join)/100}; всего ${nb}.`,`Сохранение|${na}+${nb}=${a+b}, как до перехода. Обе новые численности рассчитаны из старых, а не последовательно друг из друга.`);
 }});

 register('B-2024A-5',{mechanism:'geometric-mean-product-root',solution:S(
  'Произведение|product начинается с 1 — нейтрального элемента умножения. После цикла он содержит произведение всех n элементов.',
  'Корень|Геометрическое среднее есть корень степени n из произведения, то есть product^(1/n). В pow первый аргумент — основание, второй — показатель.',
  'Тип деления|1÷n здесь вычисляется как действительное число. Целочисленное деление при n>1 ошибочно дало бы 0.',
  'Ответ|A=product, B=1÷n — b. Конкретный массив в вопросе не задан, поэтому числовое среднее из условия получить нельзя.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=3+mode(ctx),a=Array.from({length:n},()=>int(2,12)),p=a.reduce((s,x)=>s*x,1),ans=F(p**(1/n),3);
  return C('Произведение и корень',`Найдите геометрическое среднее чисел ${V(a)}: сначала произведение, затем корень степени числа элементов. Округлите до 3 знаков.`,ans,numeric(ans,[F(sum(a)/n,3),F(p/n,3),F(Math.sqrt(p),3),F(p**(1/(n+1)),3)]),`Накопитель|Начинаем с 1; произведение ${a.join('×')} = ${p}.`,`Степень|Чисел ${n}, поэтому берём показатель 1/${n}, а не квадратный корень по умолчанию.`,`Результат|${p}^(1/${n}) ≈ ${ans}.`);
 }});

 register('B-2024A-6',{mechanism:'quadratic-discriminant-real-roots',solution:S(
  'Дискриминант|Из ax²+bx+c=0 получаем D=b²−4ac. В программе квадрат b записывается b×b; b×2 означало бы удвоение.',
  'Две ветви|При D>0 величина sqrt(D)>0, поэтому (−b±sqrt(D))/(2a) даёт два разных корня. При D=0 обе формулы дают −b/(2a).',
  'Область задачи|a≠0 и D≥0 заданы условием, поэтому отрицательный дискриминант здесь не обрабатывается. Конкретных коэффициентов нет.',
  'Ответ|A=b×b−4×a×c, B: discriminant>0, C: discriminant=0; комбинация h.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const root1=int(-6,5),root2=mode(ctx)===1?root1:root1+int(1,5),a=int(1,4),b=-a*(root1+root2),c=a*root1*root2,D=b*b-4*a*c;
  const answer=V([root1,root2]);
  return C('Корни по дискриминанту',`Для уравнения a·x²+b·x+c=0 заданы a=${a}, b=${b}, c=${c}. Вычислите дискриминант и корни. В ответе укажите пару корней по возрастанию; двойной корень повторите дважды.`,answer,numeric(answer,[V([-root2,-root1]),V([root1*a,root2*a]),V([root1-1,root2+1]),V([root1+1,root2+1])]),`Дискриминант|D=(${b})²−4×${a}×(${c})=${D}.`,`Ветвь|${D===0?'D=0: корень двойной.':'D>0: существуют два различных действительных корня.'} sqrt(D)=${Math.sqrt(D)}.`,`Формула|(${ -b} ± ${Math.sqrt(D)})/${2*a} даёт ${root1} и ${root2}; пара ${answer}.`);
 }});

 const lcsTable=(a,b)=>{const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1]);return d};
 register('B-2024A-7',{mechanism:'lcs-prefix-recurrence',solution:S(
  'Состояние|lcs(str1,str2,m,n) работает с префиксами длины m и n. Если один пуст, общая подпоследовательность имеет длину 0.',
  'Совпадение|Равные последние символы можно включить: 1+lcs(m−1,n−1). Порядок сохраняется, но символы не обязаны идти подряд.',
  'Различие|Если последние символы разные, пробуем отбросить один из них: max(lcs(m,n−1),lcs(m−1,n)). Значит A=n−1, B=n — c.',
  'Проверка примера|Для ABXDZ и ABCD подпоследовательность ABD имеет длину 3. Длина 4 невозможна: в первой строке нет C, а во второй нет X и Z.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=5+mode(ctx),a=Array.from({length:n},()=>letters[int(0,4)]).join(''),b=Array.from({length:n+1},()=>letters[int(0,4)]).join(''),d=lcsTable(a,b),ans=d[a.length][b.length];
  let i=a.length,j=b.length,common='';while(i&&j){if(a[i-1]===b[j-1]){common=a[i-1]+common;i--;j--}else if(d[i-1][j]>=d[i][j-1])i--;else j--}
  return C('Общая подпоследовательность',`Найдите длину LCS строк «${a}» и «${b}». Символы разрешено пропускать, но их порядок менять нельзя. Используйте: при совпадении последних символов 1+LCS(i−1,j−1), иначе max(LCS(i−1,j), LCS(i,j−1)).`,ans,numeric(ans,[Math.max(0,ans-1),ans+1,n,n-1,0]),`База|Таблица имеет нулевую строку и столбец для пустых префиксов. Столбцы соответствуют ∅, ${[...b].join(', ')}.`,`Префиксы|${d.slice(1).map((row,k)=>`${a.slice(0,k+1)}: ${V(row)}`).join('; ')}.`,`Итог|Последняя ячейка равна ${ans}. ${common?`Один пример общей подпоследовательности — «${common}».`:'Общих символов нет.'} Максимум ветвей учитывает возможность пропустить символ с любой стороны.`);
 }});

 register('B-2024A-12',{mechanism:'minimal-two-ended-palindrome-comparison',solution:S(
  'Указатели|left=1, right=число элементов. Пока left<right сравниваются симметричные края ещё не проверенной части.',
  'Успешная пара|Продолжать можно при s[left]=s[right]. После этого left←left+1 и right←right−1 сужают непроверенную часть на два символа.',
  'Неуспех и граница|При несовпадении ok=false и break. Для noon пары n=n и o=o дают true; для night уже n≠t даёт false.',
  'Ответ|Комбинация b. right+1 выходит наружу, а вычитание left пропускает часть симметричных пар.'),generate:palindromeTask});

 register('B-2024A-13',{mechanism:'linear-probing-circular-hash-insertion',solution:S(
  'Начальный адрес|hashFunction(key)=(key mod 1000)+1 даёт индекс от 1 до 1000. Входные ключи не повторяются, свободная ячейка гарантирована.',
  'Коллизия|Занятая ячейка определяется по hashTable[index][1]≠undefined. Сравнение только с новым key не определяет свободное место.',
  'Пробирование|При index<1000 двигаемся на index+1, при index=1000 возвращаемся к 1. Цикл обходит таблицу по кругу до свободной ячейки.',
  'Ответ|A: поле ключа не undefined; B: index←1. Это e. После выхода записывается вся пара {key,data}.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const size=int(7,12),start=size-mode(ctx),count=int(2,4),keys=Array.from({length:count},(_,i)=>start-1+size*(i+1)),key=start-1+size*(count+2),positions=keys.map((_,i)=>(start-1+i)%size+1),dest=(start-1+count)%size+1;
  return C('Коллизии с переходом края',`Таблица размером ${size}, индексы 1…${size}, сначала пуста. h(k)=(k mod ${size})+1. Последовательно вставили ключи ${V(keys)}. При коллизии двигаются на следующий индекс, после ${size} — на 1. Куда вставится новый ключ ${key}?`,dest,numeric(dest,[start,positions[positions.length-1],dest%size+1,(dest+size-2)%size+1]),`Прежние вставки|У всех ключей начальный адрес ${start}; заняты индексы ${V(positions)}.`,`Новый ключ|(${key} mod ${size})+1=${start}; последовательность проверок: ${[...positions,dest].join(' → ')}.`,`Свободная ячейка|Первые ${count} проверенных ячеек заняты, индекс ${dest} свободен; запись выполняется туда.`);
 }});

 register('B-2024A-14',{mechanism:'five-quantiles-floor-n-minus-one',solution:S(
  'Индекс|findRank вычисляет j=floor(q×(n−1)) и читает sortedData[j+1], поскольку массив индексируется с 1.',
  'Подстановка|Здесь n=10, n−1=9. Для q={0;0,25;0,5;0,75;1} получаем j={0;2;4;6;9}.',
  'Выбор элементов|Индексы j+1 равны {1;3;5;7;10}. В заданном отсортированном массиве это {0,1;0,3;0,5;0,7;1}.',
  'Ответ|Вариант e. Код выбирает существующие элементы через floor, без усреднения и без интерполяции между ними.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=[10,12,14][mode(ctx)],a=[];let v=int(0,8);for(let i=0;i<n;i++){v+=int(1,8);a.push(v)}const q=[0,.25,.5,.75,1],idx=q.map(p=>Math.floor(p*(n-1))),answer=V(idx.map(i=>a[i]));
  return C('Пять рангов',`Отсортированный массив ${V(a)}. Для q={0; 0,25; 0,5; 0,75; 1} выбирают элемент с индексом floor(q·(n−1))+1, индексы с 1. Какой массив из пяти значений получится?`,answer,numeric(answer,[V(q.map(p=>a[Math.ceil(p*(n-1))])),V(q.map(p=>a[Math.min(n-1,Math.floor(p*n))])),V(idx.map(i=>a[Math.max(0,i-1)])),V(idx.map(i=>a[Math.min(n-1,i+1)]))]),`Параметры|n=${n}; n−1=${n-1}.`,`Индексы|floor(q·${n-1}) = ${V(idx)}; после +1 индексы ${V(idx.map(i=>i+1))}.`,`Элементы|Читаем именно эти позиции: ${answer}. Усреднение соседних значений не предусмотрено.`);
 }});

 const matMul=(a,b)=>a.map(row=>b[0].map((_,j)=>sum(row.map((x,k)=>x*b[k][j]))));
 register('B-2024A-15',{mechanism:'three-state-markov-matrix-power',solution:S(
  'Ориентация матрицы|Строка задаёт сегодняшнее состояние, столбец — завтрашнее. dmat изначально равна P и уже описывает один день.',
  'Умножение|Переход i→j за следующий шаг суммирует пути через k: smat[i,j] += dmat[i,k]×pmat[k,j]. Новая матрица должна считаться отдельно от старой.',
  'Число повторов|Чтобы получить P³, после начального P нужны ещё два умножения на P: сначала P², затем P³. Поэтому A=2, выражение B использует i,k и k,j — вариант a.',
  'Числовая проверка|Строка 2 матрицы P²: {0,225;0,62;0,155}. Из солнца в дождь за три дня: 0,225×0,3 + 0,62×0,2 + 0,155×0,25 = 0,23025.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const weights=Array.from({length:3},()=>{const a=int(2,8),b=int(2,8);return[a,b,20-a-b]}),p=weights.map(row=>row.map(x=>x/20)),days=mode(ctx)===2?4:3,from=int(0,2),to=(from+1+mode(ctx))%3;
  // Integer numerators avoid binary floating-point ambiguity at decimal half ties.
  const prob=(numerator,denominator)=>fmt(Math.floor((numerator*200000+denominator)/(2*denominator))/100000);
  const rowText=(row,den)=>'{'+row.map(x=>fmt(x/den)).join('; ')+'}';
  let counts=weights.map(row=>[...row]),before=counts;const trace=[`1 шаг: ${rowText(counts[from],20)}`];
  for(let k=2;k<=days;k++){before=counts;counts=matMul(counts,weights);trace.push(`${k} шага: ${rowText(counts[from],20**k)}`)}
  const den=20**days,answer=prob(counts[from][to],den);
  return C('Несколько переходов',`Марковская цепь имеет состояния 1, 2, 3. Строки — «откуда», столбцы — «куда». P=${p.map(V).join(' / ')}. Найдите вероятность перейти из состояния ${from+1} в ${to+1} ровно за ${days} шага, округлив до 5 знаков; при точной половине округляйте вверх.`,answer,numeric(answer,[prob(weights[from][to],20),prob(before[from][to],20**(days-1)),prob(counts[to][from],den),prob(den-counts[from][to],den),prob(matMul(counts,weights)[from][to],den*20),prob(counts[from][to],den*2),prob(counts[from][to],den*3)]),`Начало|P описывает один переход. Для ${days} шагов нужно P^${days}, то есть ещё ${days-1} умножений после P.`,`Промежуточные состояния|Распределение из состояния ${from+1}: ${trace.join('; ')}. Значения перед следующим умножением не округляются.`,`Последний расчёт|${before[from].map((x,k)=>`${fmt(x/20**(days-1))}×${fmt(p[k][to])}`).join(' + ')} = ${counts[from][to]}/${den} ≈ ${answer}. Берём столбец ${to+1} и округляем только итог.`);
 }});

 function hammingTask(ctx,extended){
  const {r,int}=ctx;warm(r);const n=int(6,10),a=word(int,n);let b=[...a];const changed=[];for(let i=0;i<n;i++)if(int(0,2)===0){b[i]=a[i]==='Z'?'X':'Z';changed.push(i+1)}
  if(!changed.length){b[2]=a[2]==='Z'?'X':'Z';changed.push(3)}b=b.join('');if(mode(ctx)===1)b+=word(int,int(2,4));if(mode(ctx)===2)b=b.slice(0,-int(1,3));
  const limit=Math.min(a.length,b.length),diff=Array.from({length:limit},(_,i)=>i).filter(i=>a[i]!==b[i]),tail=Math.abs(a.length-b.length),answer=extended?diff.length+tail:tail?-1:diff.length;
  return C(extended?'Различия и лишние символы':'Хэмминг с проверкой длины',`Строки «${a}» и «${b}». ${extended?'Сравнивают одинаковые позиции общей части и прибавляют число лишних символов более длинной строки.':'Если длины различаются, немедленно возвращают −1; иначе считают несовпадения на одинаковых позициях.'} Что вернёт функция?`,answer,numeric(answer,[diff.length,tail,diff.length+tail,limit-diff.length,-1,diff.length+tail+1]),`Длины|${a.length} и ${b.length}; общая часть ${limit}, разность длин ${tail}.`,`Проверки|${!extended&&tail?'Длины не равны: ранний возврат срабатывает до цикла сравнения.':`В общей части различаются позиции ${diff.length?diff.map(i=>i+1).join(', '):'— ни одной'}. Число несовпадений ${diff.length}.`}`,`Результат|${extended?`${diff.length} + ${tail} = ${answer}. Это именно расширенное правило из условия.`:tail?'Возвращается −1, общая часть не оценивается.':`cnt увеличился ${answer} раз, ответ ${answer}.`}`);
 }
 register('B-2024A-16',{mechanism:'extended-hamming-add-length-difference',solution:S(
  'Безопасная длина|minLength сначала length1; если length2<length1, заменяем его на length2. Цикл не обращается за границу более короткой строки.',
  'Совпадающие позиции|Увеличиваем distance только при разных символах на одном индексе. Для 101010 и 111000 различия в позициях 2 и 5, их два.',
  'Необщий хвост|К distance прибавляется абсолютная разность длин. Для 101010 и 111000111: 2 различия в первых шести позициях + 3 лишних символа = 5.',
  'Ответ|A: length2<length1, B: is not equal to, C: distance+remainingLength — d. Возврата −1 в этой версии нет.'),generate:ctx=>hammingTask(ctx,true)});

 register('B-2025S-5',{mechanism:'square-of-sum-of-square-roots',solution:S(
  'Внутренние операции|sqrt(x)=pow(x,0.5), sqrt(y)=pow(y,0.5). Сначала получаем оба корня.',
  'Порядок|Требуется квадрат всей суммы: pow(pow(x,0.5)+pow(y,0.5),2), а не сумма отдельных квадратов. Последняя потеряла бы 2sqrt(xy).',
  'Проверка примера|calc(4,9): sqrt(4)=2, sqrt(9)=3; (2+3)²=25, тогда как 4+9=13.',
  'Ответ|Внешний pow охватывает всю сумму в варианте a.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const a=int(2,8),b=int(3,10)+mode(ctx),x=a*a,y=b*b,ans=(a+b)**2;
  return C('Вложенные степени',`Вычислите pow(pow(${x},0.5)+pow(${y},0.5),2), где pow(u,v)=u^v.`,ans,[x+y,a+b,F(Math.sqrt(x*x+y*y),3)],`Корни|pow(${x},0.5)=${a}; pow(${y},0.5)=${b}.`,`Сумма|Складываем до внешнего возведения в степень: ${a}+${b}=${a+b}.`,`Квадрат|(${a+b})²=${ans}. Перекрёстный член 2×${a}×${b} входит в результат.`);
 }});

 register('B-2025S-12',{mechanism:'equal-length-hamming-or-minus-one',solution:S(
  'Ранняя проверка|Если массивы имеют разную длину, функция немедленно возвращает −1. Сравнение общей части не выполняется.',
  'Индекс и счётчик|i указывает текущую позицию в обоих массивах, cnt хранит число различий и начинается с 0. Поэтому сравнивают s1[i]≠s2[i], а не элементы с индексом cnt.',
  'Проверка примеров|apple/april отличаются на позициях 3,4,5: результат 3. apple/pie имеют длины 5 и 3: результат −1. В отдельной иллюстрации APPLE/APRIE различий два.',
  'Ответ|Условие s1[i]≠s2[i] дано в h. Эта функция отличается от расширенной метрики, которая прибавляет длину хвоста.'),generate:ctx=>hammingTask(ctx,false)});

 register('B-2025S-13',{mechanism:'enumerate-maximum-contiguous-subarrays',solution:S(
  'Начало отрезка|Внешний цикл фиксирует i и обнуляет sum. Чтобы сумма относилась к отрезку, начинающемуся в i, внутренний j должен начинаться с i.',
  'Конец отрезка|После sum←sum+T[j] накоплена сумма T[i]…T[j]. При улучшении first=i, last=j; равенство суммы старому max не обновляет границы.',
  'Пример|В заданном массиве от i=4 накопления идут 4, 3, 5, 6, 1, 5. Максимум 6 достигается для {4,−1,2,1}, индексы 4…7; ни один другой старт не даёт больше.',
  'Ответ|A=i и B=j — c. Начальный max=T[1]−1 позволяет выбрать непустой отрезок даже тогда, когда все элементы отрицательны.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const kind=mode(ctx),n=int(6,8),a=Array.from({length:n},()=>kind===1?-int(1,9):int(-7,8));if(kind===2){a[0]=3;a[1]=-3;a[2]=3}
  let best=a[0]-1,first=0,last=0;const trace=[];for(let i=0;i<n;i++){let total=0,row=[];for(let j=i;j<n;j++){total+=a[j];row.push(total);if(total>best){best=total;first=i+1;last=j+1}}trace.push(`i=${i+1}: ${V(row)}`)}
  const answer=V([best,first,last]);
  return C('Полный перебор отрезков',`T=${V(a)}, индексы с 1. max=T[1]−1. Для i=1…n: sum=0; для j=i…n: sum+=T[j]; только если sum>max, запоминают max=sum, first=i, last=j. Пустой отрезок не разрешён. Какой вывод {max;first;last}?`,answer,numeric(answer,[V([Math.max(0,best),first-1,last-1]),V([sum(a),1,n]),V([best,first,last+1]),V([best,first+1,last])]),`Перебор|Каждая строка содержит суммы от фиксированного i до j=i…n: ${trace.join('; ')}.`,`Обновление|Максимум обновляется только при строгом увеличении, поэтому равная поздняя сумма сохраняет прежние границы.`,`Итог|Выбран отрезок ${first}…${last}: ${V(a.slice(first-1,last))}, сумма ${best}; вывод ${answer}.`);
 }});

 register('B-2025S-14',{mechanism:'cosine-degree-conversion-term-recurrence',solution:S(
  'Единицы|Вход z задан в градусах, а ряд Маклорена использует радианы: y=z×π/180.',
  'Соседний член|term начинается с 1. На шаге n степень растёт на 2, знак меняется, факториал получает множители (2n)(2n−1): term←term×(−y²/((2n)(2n−1))).',
  'Критерий|С малым порогом сравнивают abs(term), а не сумму cosy. Малое очередное слагаемое характеризует остановку ряда; общая сумма может быть близка к 1.',
  'Ответ|A=term, B=squared — f. Член, на котором выполнено условие остановки, к этому моменту уже прибавлен к cosy.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const z=int(2,14)*10,y=z*Math.PI/180,eps=[.001,.0001,.00001][mode(ctx)];let term=1,total=1,n=0,prev=total;const trace=[];
  while(Math.abs(term)>eps){n++;term*=-(y*y)/(2*n*(2*n-1));prev=total;total+=term;trace.push(`n=${n}: term=${F(term,8)}, cosy=${F(total,8)}`)}const answer=`${F(total,6)}; n=${n}`;
  return C('Косинус в градусах',`z=${z}°, ε=${fmt(eps)}. Переведите y=z·π/180. Начало: term=1, cosy=1, n=0. Пока |term|>ε: n++; term*=−y²/(2n(2n−1)); cosy+=term. Каковы cosy (до 6 знаков) и n при выходе?`,answer,[`${F(prev,6)}; n=${n-1}`,`${F(total,6)}; n=${n+1}`,`${F(1-y*y/2,6)}; n=1`],`Радианы|y=${z}×π/180≈${F(y,8)}.`,`Члены|${trace.join('; ')}.`,`Выход|Последний модуль ${F(Math.abs(term),8)} ≤ ${fmt(eps)}, член включён. Получаем ${answer}.`);
 }});

 register('B-2025S-15',{mechanism:'minkowski-coordinate-powers-and-root',solution:S(
  'Разности|Для {3,1,5,2} и {4,6,2,3} модули разностей равны {1,5,3,1}. Знак отдельной разности не влияет на расстояние.',
  'Степень 1|Складываем 1+5+3+1=10, затем возводим в 1/1: остаётся 10.',
  'Степень 2|Сумма квадратов 1+25+9+1=36, внешний показатель 1/2 даёт sqrt(36)=6. Пара {10;6} соответствует f.',
  'Большие степени|При росте n вклад максимальной разности 5 преобладает; после корня степени n расстояние стремится к 5. Внешний корень пропускать нельзя.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=mode(ctx)+1,a=Array.from({length:4},()=>int(-5,9)),d=Array.from({length:4},()=>int(1,6)),b=a.map((x,i)=>x+(i%2?-d[i]:d[i])),power=sum(d.map(x=>x**n)),answer=F(power**(1/n),4);
  return C('Расстояние со степенью',`p1=${V(a)}, p2=${V(b)}. Вычислите (Σ|p1ᵢ−p2ᵢ|^${n})^(1/${n}). Деление в показателе вещественное. Округлите до 4 знаков.`,answer,numeric(answer,[F(power),F(sum(d)),F(Math.sqrt(sum(d.map(x=>x*x)))),F(Math.max(...d)),F(power/n),F(sum(d)/d.length)]),`Разности|Модули координатных разностей: ${V(d)}.`,`Степени|${d.map(x=>`${x}^${n}`).join(' + ')} = ${power}.`,`Корень|${power}^(1/${n}) ≈ ${answer}. Все координаты входят в сумму до извлечения корня.`);
 }});

 const crapsGame=sums=>{const point=sums[0];if(point===7||point===11)return true;if([2,3,12].includes(point))return false;for(const value of sums.slice(1)){if(value===point)return true;if(value===7)return false}throw Error('Unfinished authored craps game')};
 register('B-2025S-16',{mechanism:'craps-trials-monte-carlo-relative-error',solution:S(
  'Одна партия|Первый бросок 7 или 11 выигрывает, 2,3,12 проигрывает. Иная сумма становится целью; новые броски продолжаются до этой цели или 7.',
  'Продолжение|Оба признака завершения должны отсутствовать: newsum≠sum AND newsum≠7. OR оставался бы истинным даже при выигрыше или проигрыше, поскольку цель не равна 7.',
  'Оценка|Одна итерация внешнего цикла — одна полная партия, n=10000. Оценка вероятности result=wins_sum/n, а не отношение выигрышей к проигрышам.',
  'Ошибка и ответ|При pt=244/495≈0,492929 относительная ошибка abs((result−pt)/pt). Конкретный result без случайных бросков не задан. Три выражения дают c.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const bank=[[7],[11],[2],[3],[12],[4,6,5,4],[5,6,8,7],[6,8,9,6],[8,9,10,7],[9,4,9],[10,4,6,10]],games=[[7],[2],...Array.from({length:4+mode(ctx)},()=>bank[int(0,bank.length-1)])],n=games.length,wins=games.filter(crapsGame).length,pt=244/495,pm=wins/n,er=Math.abs((pm-pt)/pt),ans=`Pm=${F(pm)}; Er=${F(er)}`;
  return C('Партии и относительная ошибка',`Даны суммы двух кубиков по отдельным завершённым партиям: ${games.map((g,i)=>`${i+1}: ${V(g)}`).join(' | ')}. На первом броске 7/11 — победа, 2/3/12 — поражение; иначе цель равна первой сумме, далее повтор цели выигрывает, 7 проигрывает. Найдите Pm=победы/партии и Er=|(Pm−Pt)/Pt|, Pt=244/495. Округлите обе величины до 4 знаков.`,ans,[`Pm=${F(wins/(n-wins))}; Er=${F(Math.abs((wins/(n-wins)-pt)/pt))}`,`Pm=${F(pm)}; Er=${F(Math.abs(pm-pt))}`,`Pm=${F(pm)}; Er=${F(pm/pt)}`],`Исходы|${games.map((g,i)=>`Партия ${i+1}: ${g.length>1?'цель '+g[0]+', последний бросок '+g[g.length-1]+', ':''}${crapsGame(g)?'победа':'поражение'}`).join('; ')}.`,`Частота|${wins} побед из ${n} партий: Pm=${wins}/${n}≈${F(pm)}. Броски внутри партии не увеличивают знаменатель.`,`Ошибка|Pt=244/495. |(${wins}/${n}−244/495)/(244/495)|≈${F(er)}. Округление выполняется после расчёта.`);
 }});

 register('B-2025A-6',{mechanism:'receiver-class-mutation-with-subclass-argument',solution:S(
  'Объекты|f1 — Rectangle с length=5, width=2. f2 — Cuboid с length=9, width=4, height=7. Это два разных объекта.',
  'Получатель вызова|В f1.enlarge(f2) метод вызывается у f1. Его Rectangle.enlarge прибавляет длину и ширину аргумента к полям самого f1.',
  'Новое состояние|f1.length=5+9=14, f1.width=2+4=6. Аргумент f2 не изменяется; высота не становится полем Rectangle.',
  'Вывод|f1.output() печатает только (14,6), ответ e. Класс аргумента не превращает получателя в Cuboid.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const kind=mode(ctx),a=[int(2,8),int(2,8)],b=[int(3,9),int(3,9),int(2,8)],c=[int(1,4),int(1,4),int(1,4)],source=kind===2?b.map((x,i)=>x+c[i]):b,times=kind===1?2:1,final=a.map((x,i)=>x+times*source[i]);
  const task=C('Получатель метода',`Rectangle.enlarge(shape) прибавляет к своим length и width одноимённые поля shape. Cuboid наследует Rectangle, имеет height и свой enlarge, прибавляющий все три поля. Методы изменяют только получателя. Вывод Rectangle содержит два числа. Что напечатает программа?`,V(final),[V(a),V(source),V([...final,source[2]]),V(a.map((x,i)=>x+source[i]))].filter(v=>v!==V(final)),`Объекты|f1 начинается с ${V(a)}, f2 с ${V(b)}. ${kind===2?`Сначала f2.enlarge(g) меняет f2 на ${V(source)}.`:'Аргумент f2 остаётся отдельным объектом.'}`,`Вызовы f1|${times} раз прибавляем к f1 длину ${source[0]} и ширину ${source[1]}: ${a[0]}+${times}×${source[0]}=${final[0]}, ${a[1]}+${times}×${source[1]}=${final[1]}.`,`Вывод|f1 остаётся Rectangle, поэтому печатает ${V(final)} без высоты.`);
  task.code=[`f1 ← Rectangle(${a.join(', ')})`,`f2 ← Cuboid(${b.join(', ')})`,...(kind===2?[`g ← Cuboid(${c.join(', ')})`,'f2.enlarge(g)']:[]),...Array(times).fill('f1.enlarge(f2)'),'f1.output()'].join(NL);return task;
 }});

 register('B-2025A-12',{mechanism:'naive-substring-window-index-trace',solution:S(
  'Начала окон|Если seq длиннее str, возвращаем false. Иначе последний старт равен strlen−seqlen+1, чтобы окно целиком помещалось.',
  'Индекс символа|i — старт окна в str, j — номер символа в seq. При j=1 нужен str[i], следовательно общий индекс str[i+j−1].',
  'Успешный выход|После каждого совпадения j увеличивается. Если все seqlen символов совпали, j становится seqlen+1; только тогда возвращаем true.',
  'Ответ|A=str[i+j−1], B: j=seqlen+1 — e. В apple последовательность ple подряд есть, а a и e с пропуском середины не образуют подстроку.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const kind=mode(ctx),prefix=Array.from({length:int(2,4)},()=> 'A').join(''),str=kind===0?prefix+'BACA':kind===1?'ABAB'+prefix+'C':'BAC'+prefix+'BAC',seq=kind===0?'ABA':kind===1?'AAC':'ACB';
  let found=0,comparisons=0;const attempts=[];for(let i=0;i<=str.length-seq.length;i++){let j=0;while(j<seq.length){comparisons++;if(str[i+j]!==seq[j])break;j++}attempts.push(`i=${i+1}: ${j===seq.length?'совпали все '+j:'совпало '+j+', затем различие'}`);if(j===seq.length){found=i+1;break}}
  const ans=`${found>0}; сравнений: ${comparisons}`;const t=C('Окна поиска подстроки',`str=«${str}», seq=«${seq}». Перебирают старты i от 1 до strlen−seqlen+1, в каждом окне сравнивают str[i+j−1] с seq[j], j=1…seqlen. При первом различии переходят к следующему старту; первое полное совпадение сразу возвращает true, иначе false. Каковы результат и общее число сравнений символов?`,ans,[`${found===0}; сравнений: ${comparisons}`,`${found>0}; сравнений: ${comparisons+1}`,`${found>0}; сравнений: ${Math.max(0,comparisons-1)}`],`Границы|Последний старт ${str.length}−${seq.length}+1=${str.length-seq.length+1}; индекс символа окна i+j−1.`,`Трасса|${attempts.join('; ')}.`,`Результат|Всего ${comparisons} сравнений; ${found?`первое совпадение начинается в ${found}, после него поиск прекращается.`:'полного совпадения нет, возвращается false.'}`);return t;
 }});

 register('B-2025A-14',{mechanism:'magic-square-line-sums-or-rejection',solution:S(
  'Накопление|rowSum[i] складывает m[i,j] по строке, colSum[i] — m[j,i] по столбцу. Диагонали читаются как m[i,i] и m[i,4−i].',
  'Условие успеха|Сначала проверено равенство диагоналей. Для каждого k дополнительно нужны rowSum[k]=colSum[k] и rowSum[k]=dia1Sum.',
  'Условие отказа|Внутри if возвращают false, поэтому нужно отрицание успеха: rowSum[k]≠colSum[k] OR rowSum[k]≠dia1Sum. Одного нарушения достаточно.',
  'Проверка примера|Для {{4,9,2},{3,5,7},{8,1,6}} строки, столбцы и обе диагонали дают 15, отказа нет. Нужное выражение — d; AND пропустил бы случаи с одним нарушением.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);let m=[[4,9,2],[3,5,7],[8,1,6]];for(let z=int(0,3);z>0;z--)m=m[0].map((_,j)=>m.map(row=>row[j]).reverse());const kind=mode(ctx);
  if(kind===1)[m[0][0],m[0][1]]=[m[0][1],m[0][0]];
  if(kind===2)[m[1][2],m[2][1]]=[m[2][1],m[1][2]];
  const rows=m.map(sum),cols=[0,1,2].map(j=>sum(m.map(row=>row[j]))),d1=m[0][0]+m[1][1]+m[2][2],d2=m[0][2]+m[1][1]+m[2][0],bad=rows.findIndex((v,k)=>v!==cols[k]||v!==d1);
  const answer=d1!==d2?'false: проверка диагоналей':bad<0?'true: все проверки пройдены':`false: k=${bad+1}`;
  return C('Первый отказ проверки квадрата',`Матрица по строкам: ${m.map(V).join(' / ')}. Сначала вычисляют суммы строк, столбцов и диагоналей. Если диагонали различны, возвращают false. Иначе для k=1…3 возвращают false при rowSum[k]≠colSum[k] OR rowSum[k]≠dia1Sum. После всех проверок — true. Где завершится проверка?`,answer,numeric(answer,['true: все проверки пройдены','false: проверка диагоналей','false: k=1','false: k=2','false: k=3']),`Суммы|Строки ${V(rows)}, столбцы ${V(cols)}; диагонали ${d1} и ${d2}.`,`Порядок|${d1!==d2?'Диагонали не равны, цикл по k уже не выполняется.':bad<0?'Диагонали равны; каждая строка равна своему столбцу и общей диагональной сумме.':`Диагонали равны. Первая неуспешная пара k=${bad+1}: строка ${rows[bad]}, столбец ${cols[bad]}, диагональ ${d1}.`}`,`Результат|${answer}. Для отказа достаточно одного истинного неравенства в OR.`);
 }});

 register('B-2025A-15',{mechanism:'idf-document-presence-smoothed-denominator',solution:S(
  'Что считается|df — число документов, содержащих term, а не общее число вхождений слова. Внутри документа проверяем words[j]=term.',
  'Один документ — один вклад|При первом совпадении флаг isContainsTerm становится true, внутренний цикл прекращается. После документа termCount увеличивается только при true.',
  'Формула вопроса|Здесь IDF=ln(N/(1+df)). В примере три документа, ITPEC есть в первом и третьем: N=3, df=2, ln(3/3)=0.',
  'Ответ|A: words[j]=term; B: isContainsTerm=true — f. Нельзя заменять заданную формулу другой распространённой версией IDF.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=int(4,7),kind=mode(ctx),df=kind===1?n:kind===2?0:int(1,n-2),docs=Array.from({length:n},(_,i)=>i<df?Array(int(2,4)).fill('delta').concat(['blue','data']).join(' '):'blue data green'),occ=sum(docs.map(s=>s.split(' ').filter(x=>x==='delta').length)),val=Math.log(n/(1+df)),answer=`df=${df}; IDF=${F(val)}`;
  return C('Считаем документы',`Точный термин: «delta». Корпус: ${docs.map((s,i)=>`${i+1}: «${s}»`).join('; ')}. Слова разделяются пробелом и сравниваются точно. Найдите df и IDF=ln(N/(1+df)), округляя IDF до 4 знаков.`,answer,numeric(answer,[`df=${occ}; IDF=${F(Math.log(n/(1+occ)))}`,`df=${df}; IDF=${F(Math.log((n+1)/(1+df)))}`,`df=${df+1}; IDF=${F(Math.log(n/(2+df)))}`,`df=${df}; IDF=${F(Math.log(n/Math.max(1,df)))}`]),`Документы|${docs.map((s,i)=>`${i+1}: ${s.split(' ').includes('delta')?'есть термин, вклад 1':'термина нет, вклад 0'}`).join('; ')}.`,`Подсчёт|N=${n}, df=${df}. Даже ${occ} суммарных вхождений дают только ${df} документов.`,`Формула|ln(${n}/(1+${df}))=ln(${n}/${1+df})≈${F(val)}. Отрицательное значение допустимо у именно этой формулы, если слово есть во всех документах.`);
 }});

 register('B-2025A-16',{mechanism:'jaccard-union-initialize-with-second-set',solution:S(
  'Начальная база|В объединение заранее включаем всё множество B: uCount=nB. Цикл затем обрабатывает только элементы A.',
  'Общий элемент|Если A[i] найден в B, увеличиваем iCount и ставим found=true. В uCount этот элемент уже учтён через B.',
  'Новый элемент|Если A[i] отсутствует в B, добавляем 1 к uCount. Поэтому в итоге uCount=|B|+|A∖B|=|A∪B|.',
  'Пример и ответ|Для A={3,4,6,7}, B={2,4,5}: iCount=1, uCount=3+3=6, J=1/6. Начальное nB — вариант c; индексы циклов начинаются с 0.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const base=int(1,20),kind=mode(ctx),common=kind===1?0:int(1,3),extraA=kind===2?0:int(2,4),extraB=int(2,4),shared=Array.from({length:common},(_,i)=>base+i),a=[...shared,...Array.from({length:extraA},(_,i)=>base+10+i)],b=[...shared,...Array.from({length:extraB},(_,i)=>base+20+i)],union=b.length+extraA;
  const answer=`iCount=${common}; uCount=${union}; J=${F(common/union)}`;
  return C('Пересечение и объединение',`Множества A=${V(a)}, B=${V(b)}, повторов внутри каждого нет. Алгоритм начинает iCount=0, uCount=|B|. При обходе A общий с B элемент увеличивает iCount, отсутствующий в B — uCount. Каковы итоговые счётчики и J=iCount/uCount (до 4 знаков)?`,answer,[`iCount=${common}; uCount=${a.length+b.length}; J=${F(common/(a.length+b.length))}`,`iCount=${common}; uCount=${b.length}; J=${F(common/b.length)}`,`iCount=${common+1}; uCount=${union}; J=${F((common+1)/union)}`].filter(v=>v!==answer),`Начало|uCount=|B|=${b.length}. Все элементы B уже входят в объединение.`,`Обход A|Общие элементы ${V(shared)} дают iCount=${common}; ${extraA} элементов только из A увеличивают uCount на ${extraA}.`,`Итог|uCount=${b.length}+${extraA}=${union}; J=${common}/${union}≈${F(common/union)}.`);
 }});

 register('B-2026S-3',{mechanism:'manhattan-absolute-coordinate-differences',solution:S(
  'Вклад координаты|Манхэттенское расстояние складывает |S[i]−T[i]|. Модуль делает вклад неотрицательным и не зависящим от направления разности.',
  'Накопление|p начинается с 0. На каждой итерации нужно p←p+abs(S[i]−T[i]); после n шагов учтены все координаты.',
  'Проверка свойства|Если S=T, каждая разность равна нулю и расстояние 0. abs(S[i]+T[i]) этого не гарантирует; вычитание вкладов дало бы неверный знак.',
  'Ответ|Вариант b. В исходном вопросе конкретные значения массивов не заданы.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=4+mode(ctx),a=Array.from({length:n},()=>int(-8,9)),b=Array.from({length:n},()=>int(-8,9)),diff=a.map((x,i)=>x-b[i]),abs=diff.map(Math.abs),answer=sum(abs);
  return C('Сумма расстояний по осям',`S=${V(a)}, T=${V(b)}. Каково манхэттенское расстояние Σ|Sᵢ−Tᵢ|?`,answer,numeric(answer,[Math.abs(sum(diff)),sum(a.map((x,i)=>Math.abs(x+b[i]))),sum(diff.map(x=>x*x)),F(Math.sqrt(sum(diff.map(x=>x*x))),3),Math.max(...abs)]),`Разности|Sᵢ−Tᵢ: ${V(diff)}.`,`Модули|Берём модуль каждой разности отдельно: ${V(abs)}.`,`Сумма|${abs.join('+')}=${answer}. Противоположные знаки разных координат не сокращаются.`);
 }});

 register('B-2026S-5',{mechanism:'nested-procedure-call-output-order',solution:S(
  'Вход proc1|Первая команда — вызов proc2. Выполнение proc1 приостанавливается до возврата из вызванной процедуры.',
  'Внутри proc2|Она сначала выводит B, затем вызывает proc3, которая выводит C. После этого proc2 возвращается в proc1.',
  'Продолжение proc1|Следующая команда proc1 снова вызывает proc3: выводится ещё C. Затем собственная последняя команда proc1 выводит A.',
  'Последовательность|Общий вывод B,C,C,A — e. Объявление процедур не выводит символы; их порядок определяется фактическими вызовами.'),generate:ctx=>{
  const kind=mode(ctx),programs=[{main:['call:p','call:q','out:A'],p:['out:B','call:q','out:D'],q:['out:C']},{main:['out:A','call:p','out:E'],p:['call:q','out:B','call:q'],q:['out:C','out:D']},{main:['call:q','call:p','call:q'],p:['out:B','call:q','out:A'],q:['out:C']}],p=programs[kind],out=[],trace=[];
  function run(name){trace.push('вход '+name);for(const op of p[name]){const [type,value]=op.split(':');if(type==='call')run(value);else{out.push(value);trace.push('вывод '+value+' из '+name)}}trace.push('возврат '+name)}run('main');const answer=out.join(', '),wrong=[out.slice().reverse().join(', '),out.filter((_,i)=>i!==1).join(', '),[...out.slice(1),out[0]].join(', ')];
  const task=C('Порядок вложенных вызовов','Вызывается main(). Каждый вызов выполняется полностью до продолжения вызывающей процедуры. В каком порядке появятся символы?',answer,numeric(answer,wrong),`Стек вызовов|${trace.join(' → ')}.`,`Продолжение|После возврата выполняется команда сразу за вызовом, а не начало процедуры. Каждый отдельный вызов q печатает свои символы заново.`,`Вывод|${answer}.`);
  task.code=Object.entries(p).map(([name,ops])=>[`${name}():`,...ops.map(op=>{const [t,v]=op.split(':');return '  '+(t==='call'?v+'()':`output "${v}"`)})].join(NL)).join(NL+NL);return task;
 }});

 register('B-2026S-6',{mechanism:'normalized-quadratic-real-and-imaginary-roots',solution:S(
  'Нормировка|Из a1·x²+b1·x+c1=0 при a1≠0 вводят b=−b1/(2a1), c=c1/a1. Получается x²−2bx+c=0, то есть (x−b)²=b²−c.',
  'Нуль и положительное val|val=b²−c. При val=0 оба корня равны b; при val>0 они равны b±sqrt(val). Знак b уже включён в определение.',
  'Отрицательное val|При val<0 действительный sqrt(val) недопустим. Вычисляют tmp=sqrt(−val)>0 и печатают b±tmp·i.',
  'Ответ|A=b и B=sqrt(−val), комбинация d. В исходнике нет конкретного набора коэффициентов; ответ определяется преобразованием формулы.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const kind=mode(ctx),a=int(1,4),center=int(-5,5),t=int(1,5),val=kind===0?0:kind===1?t*t:-t*t,b1=-2*a*center,c1=a*(center*center-val);
  const answer=val===0?`двойной корень ${center}`:val>0?V([center-t,center+t]):`${center} ± ${t}i`;
  return C('Три ветви квадратного уравнения',`Для a1·x²+b1·x+c1=0 даны a1=${a}, b1=${b1}, c1=${c1}. Алгоритм задаёт b=−b1/(2a1), c=c1/a1, val=b²−c; при val<0 корни комплексные. Какой результат он получит?`,answer,numeric(answer,[`двойной корень ${-center}`,V([center-t,center+t]),`${center} ± ${t}i`,`${-center} ± ${t}i`,V([center-t-1,center+t+1])]),`Нормировка|b=−(${b1})/(2×${a})=${center}; c=${c1}/${a}=${c1/a}.`,`Ветвь|val=${center}²−(${c1/a})=${val}; ${val===0?'нужен двойной корень.':val>0?'нужны два действительных корня.':'нужна комплексная ветвь.'}`,`Корни|${val===0?`Оба равны b=${center}.`:val>0?`sqrt(val)=${t}; b±${t} даёт ${answer}.`:`sqrt(−val)=sqrt(${t*t})=${t}; корни ${answer}.`}`);
 }});

 register('B-2026S-12',{mechanism:'isomorphic-strings-bidirectional-pair-consistency',solution:S(
  'Длины|Замена символов не меняет число позиций. При разных длинах функция сразу возвращает false.',
  'Однозначность|Если s1[i]=s1[j], соответствующие s2[i] и s2[j] должны совпадать. Их различие — первый повод вернуть false.',
  'Взаимная однозначность|Если s1[i]≠s1[j], символы s2[i] и s2[j] должны различаться. Иначе две исходные буквы слились в одну, как в ab→cc.',
  'Ответ|A: s2[i]≠s2[j], B: s2[i]=s2[j] — d. egg→add допустимо; foo→bar нарушает постоянство замены o.'),generate:ctx=>{
  const patterns=['ABACAB','ABCCBA','AABBCA'],src=patterns[mode(ctx)],map={A:'X',B:'Y',C:'Z'},good=[...src].map(x=>map[x]).join('');const w1=[...good];w1[src.lastIndexOf('A')]='W';const w2=good.replaceAll('Z','Y'),w3=good.slice(0,-1);const wrong=[w1.join(''),w2,w3];
  return C('Сохранение рисунка повторов',`Исходная строка «${src}». Какую строку можно получить постоянной взаимно однозначной заменой символов: одна исходная буква всегда даёт одну и ту же, разные исходные буквы не сливаются?`,good,wrong,`Допустимая замена|A→X, B→Y, C→Z даёт «${good}». Порядок позиций сохраняется.`,`Проверка постоянства|«${wrong[0]}» даёт W для одного A, хотя другие A заменены на X. Это нарушает первую проверку пар.`,`Обратная проверка|В «${wrong[1]}» B и C обе заменены на Y; «${wrong[2]}» короче исходной строки. Оба случая недопустимы.`);
 }});

 function extract(txt){let index=0,at,rows=[],values=[];const valid=c=>Boolean(c)&&/^[A-Za-z0-9._-]$/.test(c);while((at=txt.indexOf('@',index))>=0){let left='',right='';for(let i=at-1;i>=index&&valid(txt[i]);i--)left=txt[i]+left;for(let i=at+1;i<txt.length&&valid(txt[i]);i++)right+=txt[i];if(left&&right)values.push(left+'@'+right);rows.push(`@ в ${at+1}, нижняя граница ${index+1}: имя «${left}», домен «${right}»${left&&right?', принят':', пропущен'}`);index=at+1}return{rows,values}}
 register('B-2026S-13',{mechanism:'email-outward-scan-at-sign-boundary',solution:S(
  'Имя слева|Символ @ не входит в validChars. Начинаем с atIndex−1, идём влево до index и добавляем найденные символы в начало candidate, чтобы восстановить правильный порядок.',
  'Домен справа|Если имя непустое, добавляем @ и читаем допустимые символы вправо от atIndex+1. Адрес сохраняется только при наличии хотя бы одного символа домена.',
  'Следующий поиск|index←atIndex+1 позволяет найти следующий @. Для a@b@c первая итерация даёт a@b, вторая — b@c: предыдущий @ задаёт нижнюю границу имени.',
  'Ответ|Нужно decrease i from atIndex−1 to index — a. Это упрощённое правило по заданному алфавиту, без дополнительных требований к реальному домену.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=int(2,20),kind=mode(ctx),txt=kind===0?`(u${n}.a@site.org), next: b_${n}@box-net!`:kind===1?`a${n}@b${n}@c${n}; @host; end@`: `x${n}+y${n}@node; q${n}@srv. done`;
  const {rows,values}=extract(txt),answer=V(values);const alt=kind===0?V([values[0]]):kind===1?V([`a${n}@b${n}@c${n}`]):V([`x${n}+y${n}@node`,`q${n}@srv`]);
  return C('Разбор текста вокруг @',`Текст: «${txt}». Допустимые символы имени и домена: латинские буквы, цифры, точка, _ и -. Для каждого @ читают имя влево до недопустимого символа или позиции сразу после прошлого @; домен — вправо до недопустимого символа. Оба должны быть непустыми. Следующий поиск начинается сразу после текущего @. Какие строки попадут в результат по порядку?`,answer,numeric(answer,[alt,V(values.slice().reverse()),V([...values,'@host']),V([])]),`Сканирование|${rows.join('; ')}.`,`Границы|Символы +, пробел, скобки и знаки ;,! останавливают сканирование; точка допустима даже в конце домена по этому учебному правилу.`,`Результат|${answer}. Имя собирается добавлением слева, поэтому порядок его символов не переворачивается.`);
 }});

 register('B-2026S-14',{mechanism:'percentile-strict-lower-count-n-minus-one',solution:S(
  'Числитель|Для каждого arr[i] count считает все оценки arr[j], строго меньшие его. Поэтому j должен пройти весь массив 1…n, а не только элементы до i.',
  'Знаменатель|Формула из условия делит на n−1 — количество остальных учеников. Сам arr[i] не увеличит count, поскольку не меньше себя; вычитать 1 из count не нужно.',
  'Пример|Для {30,60,80,72,15} числа меньших {1,2,4,3,0}. Деление на 4 и умножение на 100 дают {25,50,100,75,0}.',
  'Ответ|A=n, B=count/(n−1)×100 — f. При равных оценках они не считаются меньшими; другие методы обработки связок здесь не используются.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const n=5+mode(ctx),a=Array.from({length:n},()=>int(1,10)*10);if(mode(ctx)!==0)a[1]=a[0];const counts=a.map(x=>a.filter(v=>v<x).length),values=counts.map(k=>100*k/(n-1)),answer=V(values);
  return C('Процентили при равенствах',`Оценки ${V(a)}. Для каждой оценки посчитайте строго меньшие среди всех оценок и вычислите 100·count/(n−1). Верните массив в исходном порядке, каждое число округлите до 4 знаков.`,answer,[V(counts.map(k=>100*k/n)),V(a.map(x=>100*(a.filter(v=>v<=x).length-1)/(n-1))),V(values.slice().sort((x,y)=>x-y)),V(counts.map(k=>100*Math.max(0,k-1)/(n-1))),V(counts.map(k=>100*(k+1)/n))].filter(v=>v!==answer),`Меньшие значения|Для оценок по порядку число строго меньших: ${V(counts)}. Равные значения в count не входят.`,`Знаменатель|n=${n}, остальных учеников n−1=${n-1}; сам ученик не учтён в числителе из-за строгого сравнения.`,`Результат|${counts.map(k=>`${k}×100/${n-1}=${F(100*k/(n-1))}`).join('; ')}. Массив ${answer}.`);
 }});

 register('B-2026S-15',{mechanism:'bag-of-words-counts-fixed-vocabulary',solution:S(
  'Порядок координат|Словарь фиксирован: {He,is,a,an,good,boy,honest,the}. Регистр и пунктуация игнорируются, но разные слова a и an не сливаются.',
  'Документ III|«He is a good boy. An honest boy is good.»: he=1, is=2, a=1, an=1, good=2, boy=2, honest=1, the=0. Вектор {1,2,1,1,2,2,1,0}.',
  'Документ IV|«He is an honest boy. The good boy is honest.»: he=1, is=2, a=0, an=1, good=1, boy=2, honest=2, the=1. Вектор {1,2,0,1,1,2,2,1}.',
  'Ответ|Пара дана в i. Bag of Words считает все вхождения каждого слова, а не только наличие, и сохраняет порядок словаря, не текста.'),generate:ctx=>{
  const {r,int}=ctx;warm(r);const dict=['red','blue','bird','the','flies','and'],a=['The',...Array(int(2,4)).fill(mode(ctx)===0?'red':'blue'),'bird','flies','and','the','bird'],b=['Blue','bird',...Array(int(2,4)).fill('flies'),mode(ctx)===2?'red':'and'];
  const count=words=>dict.map(w=>words.filter(x=>x.toLowerCase()===w).length),v1=count(a),v2=count(b),answer=`I=${V(v1)}; II=${V(v2)}`;
  return C('Счётчики словаря',`Словарь по порядку: ${V(dict)}. Документ I: «${a.join(' ')}.» Документ II: «${b.join(' ')}!» Регистр и пунктуацию игнорируют. Каковы два вектора частот Bag of Words в порядке словаря?`,answer,[`I=${V(v1.map(v=>v?1:0))}; II=${V(v2.map(v=>v?1:0))}`,`I=${V(v2)}; II=${V(v1)}`,`I=${V(v1.slice().reverse())}; II=${V(v2.slice().reverse())}`],`Нормализация|Удаляем точку и !, переводим слова в нижний регистр. Каждое вхождение остаётся отдельным.`,`Подсчёт|${dict.map((w,i)=>`${w}: I=${v1[i]}, II=${v2[i]}`).join('; ')}.`,`Проверка|Суммы частот ${sum(v1)} и ${sum(v2)} совпадают с числом слов ${a.length} и ${b.length}; результат ${answer}.`);
 }});
})();
