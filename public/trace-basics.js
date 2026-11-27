(()=>{
 'use strict';
 const set=(name,expr,value,reads=[],why)=>({op:'set',text:name+' ← '+expr,name,expr,value,reads,why});
 const ret=name=>({op:'return',text:'return '+name,value:v=>v[name]});
 const register=(id,title,methods,pattern,params,examples,body)=>QuestTrace.register({id,title,methods,pattern,examples,functions:{main:{params,body}}});
 register('digits','Сумма цифр: отделить, добавить, укоротить',['sum-digits','harshad-number'],
  'mod 10 отделяет последнюю цифру. Целое частное ÷ 10 удаляет её. Сохраняем исходное число, если оно понадобится после цикла.', ['n'],
  [{label:'352: три разных цифры',args:[352],expected:10},{label:'1004: нули внутри',args:[1004],expected:5},{label:'0: тело цикла пустое',args:[0],expected:0}],
  [set('num','n',v=>v.n,['n']),set('sum','0',()=>0),{op:'while',text:'while (num > 0)',test:v=>v.num>0,reads:['num'],body:[
   set('digit','num mod 10',v=>v.num%10,['num'],(a,b)=>a.num+' = '+Math.floor(a.num/10)+' × 10 + '+b.digit+'. Остаток '+b.digit+' — последняя цифра; записываем digit.'),
   set('sum','sum + digit',v=>v.sum+v.digit,['sum','digit'],(a,b)=>'Уже накоплено '+a.sum+'. Прибавляем извлечённую цифру '+a.digit+': '+a.sum+' + '+a.digit+' = '+b.sum+'.'),
   set('num','num ÷ 10',v=>Math.floor(v.num/10),['num'],(a,b)=>a.num+' ÷ 10 = '+(a.num/10)+'. Оставляем только целую часть '+b.num+': последняя цифра удалена.')
  ]},ret('sum')]);
 register('reverse-digits','Разворот цифр: сдвинуть результат и дописать',['reverse-digits'],
  'Умножение result на 10 освобождает место справа для новой цифры. Остаток исходного числа становится следующей цифрой результата.', ['num'],
  [{label:'352 → 253',args:[352],expected:253},{label:'120 → 21: ведущий ноль исчезает',args:[120],expected:21},{label:'7: одна цифра',args:[7],expected:7}],
  [set('result','0',()=>0),{op:'while',text:'while (num > 0)',test:v=>v.num>0,reads:['num'],body:[set('digit','num mod 10',v=>v.num%10,['num']),set('result','result × 10 + digit',v=>v.result*10+v.digit,['result','digit'],(a,b)=>a.result+' × 10 = '+a.result*10+' освобождает разряд справа. Дописываем '+a.digit+': '+a.result*10+' + '+a.digit+' = '+b.result+'.'),set('num','num ÷ 10',v=>Math.floor(v.num/10),['num'])]},ret('result')]);
 register('gcd','НОД: вычитать меньшее из большего',['gcd-subtract'],
  'Общие делители пары не меняются, когда из большего вычитаем меньшее. При равенстве найден НОД. Здесь входы — положительные целые.', ['a','b'],
  [{label:'18 и 12',args:[18,12],expected:6},{label:'15 и 15: цикл не нужен',args:[15,15],expected:15},{label:'7 и 4: взаимно простые',args:[7,4],expected:1}],
  [{op:'while',text:'while (a ≠ b)',test:v=>v.a!==v.b,reads:['a','b'],body:[{op:'if',text:'if (a > b)',test:v=>v.a>v.b,reads:['a','b'],then:[set('a','a − b',v=>v.a-v.b,['a','b'])],else:[set('b','b − a',v=>v.b-v.a,['a','b'])]}]},ret('a')]);
 register('even-sum','Условие внутри цикла: сумма чётных',['even-sum'],
  'Цикл перебирает все значения, а if выбирает подходящие. Счётчик i и накопитель sum имеют разные роли. Этот пример именно о чётности, не о делителях.', ['limit'],
  [{label:'1…6: 2 + 4 + 6',args:[6],expected:12},{label:'1…5: верхний край нечётный',args:[5],expected:6},{label:'1…1: ничего не прибавляем',args:[1],expected:0}],
  [set('sum','0',()=>0),{op:'for',text:'for (increase i from 1 to limit by 1)',name:'i',from:()=>1,to:v=>v.limit,body:[{op:'if',text:'if (i mod 2 = 0)',test:v=>v.i%2===0,reads:['i'],why:(v,yes)=>v.i+' = '+Math.floor(v.i/2)+' × 2 + '+v.i%2+'. Остаток '+v.i%2+(yes?' равен 0: число чётное.':' не равен 0: число нечётное.'),then:[set('sum','sum + i',v=>v.sum+v.i,['sum','i'])]}]},ret('sum')]);
 register('grades','Ветвление: сначала самый высокий порог',['grade-thresholds'],
  'В цепочке if / else выполняется только одна ветка. В двух независимых if присваивание может повториться: это другой алгоритм, не путай их.', ['score'],
  [{label:'49: ниже обоих порогов',args:[49],expected:'F'},{label:'50: ровно граница',args:[50],expected:'P'},{label:'80: верхняя граница',args:[80],expected:'D'},{label:'65: середина',args:[65],expected:'P'}],
  [{op:'if',text:'if (score ≥ 80)',test:v=>v.score>=80,reads:['score'],then:[set('grade','"D"',()=> 'D')],else:[{op:'if',text:'if (score ≥ 50)',test:v=>v.score>=50,reads:['score'],then:[set('grade','"P"',()=> 'P')],else:[set('grade','"F"',()=> 'F')]}]},ret('grade')]);
 register('discount','Логика: достаточно одного основания',['boolean-discount'],
  'or требует хотя бы одно true; and требует все true. Удобно назвать отдельные основания, а затем соединить их.', ['age','isMember'],
  [{label:'10 лет, без абонемента',args:[10,false],expected:10},{label:'30 лет, с абонементом',args:[30,true],expected:10},{label:'30 лет, без абонемента',args:[30,false],expected:20},{label:'60 лет: граничный случай',args:[60,false],expected:10}],
  [set('young','age ≤ 10',v=>v.age<=10,['age']),set('senior','age ≥ 60',v=>v.age>=60,['age']),{op:'if',text:'if (young or senior or isMember)',test:v=>v.young||v.senior||v.isMember,reads:['young','senior','isMember'],then:[set('price','10',()=>10)],else:[set('price','20',()=>20)]},ret('price')]);
 register('assignment','Присваивание: сохранить старое значение',['assignment-trace'],
  'Правая часть читается до записи левой. Без временной переменной a ← b; b ← a не обменяет значения: старое a уже потеряно.', ['a','b'],
  [{label:'a = 3, b = 8',args:[3,8],expected:[8,3]},{label:'a = 0, b = 5',args:[0,5],expected:[5,0]},{label:'одинаковые значения',args:[4,4],expected:[4,4]}],
  [set('tmp','a',v=>v.a,['a']),set('a','b',v=>v.b,['b']),set('b','tmp',v=>v.tmp,['tmp']),set('result','{a, b}',v=>[v.a,v.b],['a','b']),ret('result')]);
 register('binary-digits','Разбор двоичных цифр с весами 1, 2, 4…',['binary-decimal'],
  'Здесь num содержит десятичную запись из цифр 0 и 1. mod 10 отделяет цифру, а weight хранит вес двоичного разряда.', ['num'],
  [{label:'1011₂ → 11',args:[1011],expected:11},{label:'1000₂ → 8',args:[1000],expected:8},{label:'0₂ → 0',args:[0],expected:0}],
  [set('weight','1',()=>1),set('result','0',()=>0),{op:'while',text:'while (num > 0)',test:v=>v.num>0,reads:['num'],body:[set('digit','num mod 10',v=>v.num%10,['num']),set('result','result + digit × weight',v=>v.result+v.digit*v.weight,['result','digit','weight']),set('weight','weight × 2',v=>v.weight*2,['weight']),set('num','num ÷ 10',v=>Math.floor(v.num/10),['num'])]},ret('result')]);
})();
