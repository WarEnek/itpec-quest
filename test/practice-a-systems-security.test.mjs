import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url),sandbox=vm.createContext({});
const run=file=>vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),sandbox,{filename:file});
for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js'])run(file);
const L=sandbox.QuestLessons,K=sandbox.ChallengeKit,scopes=[];
for(const file of ['lessons-systems.js','lessons-security-production.js']){
 const before=new Set(L.entries.keys());run('integration/'+file);
 scopes.push([...L.entries.keys()].filter(id=>!before.has(id)));
}
const ids=scopes.flat(),course=JSON.parse(fs.readFileSync(new URL('vendor/data.json',root),'utf8'));
const questions=course.questions.filter(q=>ids.includes(q.id)),byId=new Map(questions.map(q=>[q.id,q]));
const clone=value=>JSON.parse(JSON.stringify(value));
const original=new Map(ids.map(id=>[id,{entry:L.entries.get(id),refs:{...L.entries.get(id)},data:clone(L.entries.get(id))}]));
// A neighbouring B overlay must not be replaced or even inspected for registration.
const sentinel={generate:()=>{},practiceGenerate:()=>({answer:'B untouched'})};
L.entries.set('B-test-neighbour',sentinel);
run('integration/lessons-zz-practice-a-systems-security.js');
L.install();
const seeds=Array.from({length:24},(_,i)=>Math.imul(i+1,2654435761)>>>0);
const roles=['method','transfer','proof'];
function context(id,seed,role){
 const r=K.rng(Math.imul(seed^0x9e3779b9,0x85ebca6b)>>>0||1);
 const int=(a,b)=>a+Math.floor(r()*(b-a+1));
 return {r,int,pick:a=>a[int(0,a.length-1)],seed,role,q:byId.get(id)};
}
const key=value=>String(value).normalize('NFKC').toLowerCase().replace(/[−–]/g,'-').replace(/\s/g,'').replaceAll(',','.');
const number=value=>Number(String(value).replaceAll(',','.'));
const rounded=(value,places=2)=>String(Number(value.toFixed(places)));
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const numbers=text=>(text.match(/\d+(?:,\d+)?/g)||[]).map(number);
function capture(text,re){const match=text.match(re);assert(match,'Cannot parse task: '+text);return match.slice(1).map(number);}
function schedule(arrival,burst,priority){
 const remaining=[...burst],finish=Array(burst.length).fill(0);let clock=0;
 while(remaining.some(v=>v>0)){
  let selected=-1;
  for(let i=0;i<burst.length;i++)if(remaining[i]>0&&arrival[i]<=clock&&(selected<0||priority[i]<priority[selected]))selected=i;
  clock++;if(selected>=0&&--remaining[selected]===0)finish[selected]=clock;
 }
 return finish;
}

// Independent numerical oracles parse task inputs, never its steps or audit.
function numericAnswer(id,raw){
 const p=raw.prompt,n=numbers(p);let m;
 switch(id){
  case 'A-2024S-8':return rounded(100*n[0]/(100+n[0]));
  case 'A-2024S-9':case 'A-2025A-9':{
   const [seek,over,rpm,rate,size]=n;return rounded(seek+over+30000/rpm+size/(id==='A-2025A-9'?1024:1)/rate*1000);
  }
  case 'A-2024S-13':{
   const burst=n.slice(1,6),priority=n.slice(6,11),finish=schedule(Array(5).fill(0),burst,priority);return String(mean(finish));
  }
  case 'A-2024S-14':return String((n[0]-n[2])*n[1]);
  case 'A-2024A-8':return rounded(100/(n[0]*n[3]+n[1]*n[4]+n[2]*n[5]));
  case 'A-2024A-9':return String(n[0]*(1-n[2]/100)+n[1]*n[2]/100);
  case 'A-2024A-12':return rounded((1-(1-n[0])*(1-n[1]))*n[2]*(1-(1-n[3])*(1-n[4])),4);
  case 'A-2024A-15':{
   m=p.match(/прихода: ([\d, ]+) мс, длительности: ([\d, ]+) мс/);assert(m,p);
   const a=m[1].split(', ').map(number),b=m[2].split(', ').map(number);let clock=0;
   return a.map((at,i)=>{const start=Math.max(clock,at);clock=start+b[i];return start-at;}).join('; ');
  }
  case 'A-2024A-17':return String(Math.floor(n[2]*1e6/(n[0]*n[1]/8)/60));
  case 'A-2024A-44':return String(Math.round(n[0]*n[1]/n[2]));
  case 'A-2025S-8':return rounded(n[0]/n[1]);
  case 'A-2025S-10':return rounded((n[3]-n[1])/((n[0]-n[2])+(n[3]-n[1])));
  case 'A-2025S-12':return rounded(1-(1-n[0])**2-n[0]**2,4);
  case 'A-2025S-13':{
   const size=n[0],frame=n[4],address=n[7];return String(frame*size+address%size);
  }
  case 'A-2025S-14':{
   m=p.match(/приходят в ([\d, ]+) мс, требуют ([\d, ]+) мс CPU и имеют приоритеты ([\d, ]+)\./);assert(m,p);
   const a=m[1].split(', ').map(number),b=m[2].split(', ').map(number),pri=m[3].split(', ').map(number),finish=schedule(a,b,pri);
   return String(mean(finish.map((f,i)=>f-a[i]-b[i])));
  }
  case 'A-2025S-15':return rounded(n[0]*n[1]*n[2]/8*n[3]/1e6);
  case 'A-2025S-43':case 'A-2025A-43':return rounded((n[2]-n[0])*n[4]*(100-n[5])/100,10);
  case 'A-2025A-8':{
   m=p.match(/B приходит в 0 мс и требует ([\d,]+) мс; A приходит в ([\d,; ]+) мс и каждый раз требует ([\d,]+) мс/);assert(m,p);
   const b=number(m[1]),events=m[2].split('; ').map(number),a=number(m[3]),end=number(p.match(/\[0; ([\d,]+)\)/)[1]);
   const unit=Math.min(.25,a,b),jobs=[{at:0,left:b/unit,pri:2},...events.map(at=>({at:at/unit,left:a/unit,pri:1}))];let idle=0;
   for(let tick=0;tick<end/unit;tick++){
    const ready=jobs.filter(j=>j.left>0&&j.at<=tick).sort((x,y)=>x.pri-y.pri||x.at-y.at);
    if(ready.length)ready[0].left--;else idle++;
   }return String(idle*unit);
  }
  case 'A-2025A-12':return rounded(n[0]*(1-(1-n[2])**n[1])*(1-(1-n[4])**n[3]),4);
  case 'A-2025A-13':{
   const burst=n.slice(1);let clock=0;return String(mean(burst.map(v=>clock+=v)));
  }
  case 'A-2025A-15':{
   const capacity=n[0],pages=p.match(/обращений: ([\d, ]+)\./)[1].split(', ').map(number),last=new Map();let victim;
   pages.forEach((page,tick)=>{
    victim=undefined;if(!last.has(page)&&last.size===capacity){victim=[...last].sort((a,b)=>a[1]-b[1])[0][0];last.delete(victim);}last.set(page,tick);
   });return String(victim);
  }
  case 'A-2026S-11':return rounded(n[0]/8*n[2]/n[1]);
  case 'A-2026S-14':return rounded(100*(1-(n[1]/100)**n[0]));
  case 'A-2026S-15':{
   m=p.match(/нужно ([\d, ]+) мс CPU.*квант (\d+) мс/);assert(m,p);
   const burst=m[1].split(', ').map(number),left=[...burst],queue=burst.map((_,i)=>i),finish=[];let clock=0;
   while(queue.length){const i=queue.shift(),slice=Math.min(left[i],number(m[2]));clock+=slice;left[i]-=slice;if(left[i])queue.push(i);else finish[i]=clock;}
   return String(mean(finish.map((f,i)=>f-burst[i])));
  }
  case 'A-2024S-10':return String(127-n[0]-n[1]);
  case 'A-2025S-4':{
   const [base,delta]=n,pairs=p.match(/проверки L\/R: ([\d/; ]+)\./)[1].split('; ').map(pair=>pair.split('/').map(number));
   return pairs.map(([l,r])=>l===r?`${base}/${base}`:l>r?`${base+delta}/${base-delta}`:`${base-delta}/${base+delta}`).join('; ');
  }
  case 'A-2024S-33':{
   const [first,second]=[...p.matchAll(/код (\d) (?:разрешает только|— только)/g)].map(m=>number(m[1]));return String(second&~first);
  }
  case 'A-2024A-28':{
   const blocks=[...p.matchAll(/([PCK])=([01]{8})/g)].map(m=>[m[1],parseInt(m[2],2)]),data=Object.fromEntries(blocks);
   return (Object.values(data).reduce((a,b)=>a^b)).toString(2).padStart(8,'0');
  }
  case 'A-2024S-27':return String(2**n[0]);
  case 'A-2026S-34':{
   const rows=n[0],code=raw.code;let truth;
   if(code.includes('<')){const [a,b]=capture(code,/(\d+)<(\d+)/);truth=a<b;}
   else {const [a,b]=capture(code,/'(\d+)'='(\d+)'/);truth=a===b;}
   assert(code.endsWith('DROP TABLE tickets;'));
   return `SELECT вернёт ${truth?rows:1} строк; затем таблица tickets будет удалена`;
  }
  case 'A-2024S-54':{
   const budget=p.includes('часов (')?number(p.match(/\((\d+) минут\)/)[1]):number(p.match(/доступен (\d+) минут/)[1]);
   const specs=[...p.matchAll(/(?:Для X: |для Y: |для Z: )(\d+) мин\/шт\., (?:прибыль )?([\d,]+) долл\.\/шт\., (?:спрос )?не более (\d+) шт/g)].map(m=>m.slice(1).map(number));assert.equal(specs.length,3,p);
   let best=0;
   // Enumerate X/Y and use the maximum feasible Z: independent integer optimum.
   for(let x=0;x<=specs[0][2]&&x*specs[0][0]<=budget;x++)for(let y=0;y<=specs[1][2]&&x*specs[0][0]+y*specs[1][0]<=budget;y++){
    const z=Math.min(specs[2][2],Math.floor((budget-x*specs[0][0]-y*specs[1][0])/specs[2][0]));
    best=Math.max(best,x*specs[0][1]+y*specs[1][1]+z*specs[2][1]);
   }return String(best);
  }
  case 'A-2024S-56':{
   const [limit,a,b]=n;let best=0;for(let x=0;x<=limit;x++)for(let y=0;y<=limit-x;y++)best=Math.max(best,a*x+b*y);return String(best);
  }
  case 'A-2024S-57':case 'A-2026S-59':return String((n[1]+n[2]+n[5])/(n[0]-n[3]-n[4]));
  case 'A-2024S-59':return String(n[1]+(n[3]-n[1])/(n[2]-n[0])*(n[4]-n[0]));
  case 'A-2024A-57':{
   const pairs=[...p.matchAll(/\((\d+); (\d+)\)/g)].map(m=>m.slice(1).map(number)),mx=mean(pairs.map(v=>v[0])),my=mean(pairs.map(v=>v[1]));
   const covariance=pairs.reduce((s,[x,y])=>s+(x-mx)*(y-my),0);
   return covariance<0?'Корреляция отрицательная':covariance>0?'Корреляция положительная':'Линейная корреляция равна нулю';
  }
  case 'A-2024A-58':{
   const [,,, ,stockA,stockB,px,py]=n;let best=0;
   for(let x=0;x<=stockA/2;x++)for(let y=0;y<=stockB/2;y++)if(2*x+y<=stockA&&x+2*y<=stockB)best=Math.max(best,x*px+y*py);return String(best);
  }
  case 'A-2024A-59':return rounded((n[1]+n[3])/(n[0]*(1-n[2]/100)),10);
  case 'A-2025S-54':return String((n[0]*n[2]+n[1]*n[3])*n[5]+n[1]*n[4]-n[6]-n[7]);
  case 'A-2025S-60':return String((n[0]-n[2])/n[1]);
  case 'A-2026S-52':{
   const [createMonths,createRate,modifyMonths,modifyRate,evalMonths,evalRate,buy,aModify,aEval,external,cModify,cEval,dCreate,dEval]=n;
   return String(Math.min(buy+aModify*modifyMonths*modifyRate+aEval*evalMonths*evalRate,external,cModify*modifyMonths*modifyRate+cEval*evalMonths*evalRate,dCreate*createMonths*createRate+dEval*evalMonths*evalRate));
  }
  default:return null;
 }
}

// Question-specific scenario predicates, independent of row index/audit/steps.
// Each rule identifies a fact in the prompt and its justified answer prefix.
const scenarioRules={
 'A-2024S-17':[[/закрыт декорацией/,'Повторить запись'],[/вдвое больше/,'Умножить координаты'],[/локтя актёра вращает колено/,'Сопоставить записанные']],
 'A-2024A-10':[[/десятках далёких/,'Собрать разнесённые'],[/аппаратные ошибки/,'Проверить состояние носителя'],[/страницы непрерывно/,'Устранить нехватку RAM']],
 'A-2024A-14':[[/Q с приоритетом 1/,'Работающий процесс становится ready'],[/Q с приоритетом 4/,'Работающий процесс остаётся running'],[/просит чтение с диска/,'Запросивший ввод-вывод']],
 'A-2025S-9':[[/Команда PUSH/,'SP —'],[/Команда RET/,'PC —'],[/команду POP/,'IR —']],
 'A-2025S-11':[[/в ОС платформы/,'Провайдер обновляет ОС'],[/рассчитывает скидку/,'Команда приложения'],[/бывшему сотруднику/,'Клиент отзывает']],
 'A-2025S-16':[[/числовое измерение/,'Датчик'],[/выбирает направление/,'Контроллер'],[/поворачивает вал/,'Привод']],
 'A-2025S-48':[[/не могут переходить/,'Настроить совместимый'],[/паспортные данные/,'Оставить закрытые'],[/публичные свободны/,'Перенести разрешённые']],
 'A-2025A-10':[[/длиной 80 мм/,'Увеличить размеры'],[/ступеньки между слоями/,'Снизить высоту'],[/выступ начинается над пустотой/,'Добавить поддерживающие']],
 'A-2025A-11':[[/за 20 мс/,'Обрабатывать на местном'],[/Для недельного анализа/,'Обрабатывать общую историческую'],[/перегружает канал/,'Передавать в центр агрегаты']],
 'A-2025A-17':[[/целиком внутри/,'Чёрный'],[/на четверть/,'Светло-серый'],[/на три четверти/,'Тёмно-серый'],[/совсем не пересекает/,'Белый']],
 'A-2025A-54':[[/картонных коробках/,'RFID —'],[/металлический контейнер/,'Убрать металлическое'],[/другой стандарт/,'Использовать совместимый']],
 'A-2026S-9':[[/сохранить для декодирования/,'IR —'],[/следующей инструкции/,'PC —'],[/специальный адресный регистр/,'MAR —']],
 'A-2026S-10':[[/найден в L1/,'Из L1'],[/есть в L2/,'Из L2'],[/нет в обоих кэшах/,'Из RAM']],
 'A-2026S-16':[[/пропущенной скобке/,'Исправить синтаксис'],[/unresolved symbol/,'Подключить объектный'],[/при запуске загрузчик/i,'Обеспечить доступность']],
 'A-2026S-43':[[/У водоканала/,'Сначала восстановить управление'],[/У больницы/,'Сначала восстановить назначение'],[/У платёжной компании/,'Сначала восстановить расчёты']],
 'A-2024S-28':[[/не показывает его/,'Загрузиться из доверенной'],[/передачу пароля/,'Изолировать машину'],[/Узел уже изолирован/,'Восстановить систему']],
 'A-2024S-29':[[/нашёл оба простых/,'Можно вычислить'],[/Диффи—Хеллмана/,'Нужен подход к дискретному'],[/маленький n/,'Увеличить размер RSA']],
 'A-2024S-30':[[/вывел свой вредоносный сайт/,'SEO poisoning'],[/сохранил поддельный IP/,'DNS cache poisoning'],[/получил письмо/,'Фишинг —']],
 'A-2024S-31':[[/Сейчас хеш.*совпадает/,'Предъявленная версия'],[/хеш предъявленного файла отличается/,'Метка не удостоверяет'],[/меткой в 19:00/,'Доказательство существования']],
 'A-2024S-32':[[/круглосуточно разбирать/,'SOC —'],[/отказа маршрутизатора/,'NOC —'],[/однократно и независимо/,'Независимой команде']],
 'A-2024A-27':[[/Пароль ещё не вводили/,'Открыть банк'],[/Код ещё не сообщили/,'Не передавать'],[/ввёл пароль/,'Сменить раскрытый']],
 'A-2024A-29':[[/Какой ключ используется для шифрования/,'Открытый ключ получателя'],[/восстановления текста/,'Закрытый ключ получателя'],[/источник не проверен/,'Проверить принадлежность']],
 'A-2024A-30':[[/подставляет свой ключ/,'Проверить подлинность ключа'],[/меняет сумму/,'Проверить целостность'],[/вчерашнее платёжное/,'Отклонить повтор']],
 'A-2024A-31':[[/точные пары/,'Credential stuffing'],[/один распространённый пароль/,'Password spraying'],[/единственного логина/,'Словарный перебор']],
 'A-2024A-33':[[/получает только журнал VPN/,'Централизованно собрать'],[/часы серверов расходятся/,'Согласовать часы'],[/только хранит строки/,'Настроить правило']],
 'A-2025S-27':[[/Один рекурсивный резолвер/,'Очистить ложную запись'],[/в его hosts/,'Исправить локальный файл'],[/изменил запись в авторитетной/,'Восстановить правильную запись']],
 'A-2025S-30':[[/Карты отправляют курьером/,'Передать индивидуальный'],[/потерял карту/,'Немедленно заблокировать'],[/один и тот же PIN/,'Заменить общий PIN']],
 'A-2025S-32':[[/временная блокировка/,'Фильтровать вредоносный'],[/склеивает введённое/,'Исправить серверный SQL'],[/не передающий HTTP/,'Закрыть ненужный']],
 'A-2025S-33':[[/пришло с 192\.0\.2\.10/,'Pass'],[/пришло с 192\.0\.2\.20/,'Fail'],[/не содержит ни одной/,'None —'],[/две разные записи/,'PermError —']],
 'A-2025A-27':[[/ещё не подключали/,'Передать найденный'],[/уже запустил/,'Отключить уже заражённый'],[/автоматически исполнять/,'Запретить автоматический']],
 'A-2025A-28':[[/создать цифровую подпись/,'Подписать закрытым'],[/неизменённый отчёт/,'Проверить подпись подлинным'],[/изменили одну сумму/,'Отклонить изменённый']],
 'A-2025A-31':[[/зеркальную копию/,'IDS —'],[/в разрыв сетевого пути/,'IPS —'],[/тело HTTP-формы/,'WAF —']],
 'A-2025A-32':[[/ожидаемый ответ/,'Порт доступен'],[/явный отказ RST/,'Соединение явно отвергнуто'],[/до тайм-аута/,'Отсутствие ответа']],
 'A-2026S-29':[[/удалили часть записей/,'Целостность —'],[/копию прочитал посторонний/,'Конфиденциальность —'],[/перестал отвечать/,'Доступность —']],
 'A-2026S-30':[[/тайно отправляет пароли/,'Троян —'],[/сам использует сетевую ошибку/,'Червь —'],[/добавляет себя в другие исполняемые/,'Вирус —']],
 'A-2026S-31':[[/сейчас массово шифруются/,'Изолировать узел'],[/новая среда проверена/,'Восстановить данные'],[/Инцидента ещё нет/,'Проверить восстановление']],
 'A-2026S-32':[[/полностью прекращает/,'Избежание —'],[/вводят шифрование/,'Снижение —'],[/страхуют определённые/,'Передача —'],[/официально оставляют/,'Принятие —']],
 'A-2026S-33':[[/впервые сообщает/,'Принять сообщение'],[/Временная изоляция уже выполнена/,'Сохранить доказательства'],[/Расследование установило/,'Согласовать изоляцию']],
 'A-2024A-52':[[/только после его окончательного/,'Подключить технологов'],[/разные версии отверстий/,'Согласовать единую'],[/предлагает новый размер/,'Проверить совместимость']],
 'A-2024A-54':[[/увеличили со 100 до 150/,'Пересчитать количество'],[/заказ запланирован на 18-е/,'Сдвинуть дату'],[/30 из них бракованы/,'Исправить учёт']],
 'A-2024A-55':[[/Заказы малы/,'Гибкая ячейка'],[/годами выпускает/,'Специализированная линия'],[/операцию никто не умеет/,'Обучить участников']],
 'A-2025A-52':[[/методом термообработки/,'Процессная инновация'],[/новую функцию обнаружения/,'Продуктовая инновация'],[/строго прежним методом/,'Передача неизменного']],
 'A-2025A-58':[[/D=1 дефект/,'Оба плана принимают'],[/D=2 дефекта/,'Только более мягкий'],[/D=4 дефекта/,'Оба плана отклоняют']],
 'A-2026S-54':[[/фотографии деталей с метками/,'Обучение с учителем'],[/Робот пробует способы/,'Обучение с подкреплением'],[/Инженер вручную/,'Фиксированное правило']],
 'A-2026S-58':[[/пяти случайным прогонам/,'Добавить достаточно'],[/выбирает цену и спрос независимо/,'Выбирать связанные'],[/цены десятилетней давности/,'Исправить модель']],
 // Reused banks already change concrete corrective actions/results.
 'A-2024S-4':[[/Печь/,'Увеличить нагрев и повторно'],[/уровень/,'Уменьшить подачу насоса и проверять'],[/тахометр/,'Увеличить управляющий момент, затем']],
 'A-2024S-11':[[/обратной стороной/,'Сделать разъём'],[/открытом защитном/,'Заблокировать запуск'],[/вводят 25/,'Отклонять значение']],
 'A-2024A-11':[[/Газовая установка/,'Пружина закрывает'],[/Подъёмник/,'Тормоз прижат'],[/обрыв провода/i,'Разомкнуть питание']],
 'A-2024A-13':[[/ранее выгруженную/,'Загрузить страницу из swap'],[/впервые читает/,'Прочитать соответствующий'],[/свободных кадров RAM нет/,'Сохранить изменённую']],
 'A-2025S-29':[[/Бухгалтер уволился/,'Компания отзывает учётную запись'],[/исключить из собственного/,'Разработку серверного'],[/возможному сбою/,'Проверить соответствие сроков']],
 'A-2025S-44':[[/MTD=8/,'План с RTO=6'],[/MTD сократили/,'Сократить RTO до 4'],[/ещё 1 ч/,'2 ч']],
 'A-2026S-12':[[/по 6 ТБ/,'RAID 1'],[/по 4 ТБ/,'Данные остаются'],[/по 10 ТБ/,'На этих двух дисках требования']],
 'A-2025S-28':[[/Сервис отчётов/,'Reference'],[/Сервис синхронизации/,'Reference + Update'],[/Загрузчик только вставляет/,'Update']],
 'A-2025S-31':[[/размер и дата/,'Текущий криптографический'],[/разрешённое обновление/,'Содержимое изменилось'],[/эталонными хешами в том же/,'Хранить доверенные']],
 'A-2025A-29':[[/Бухгалтерия спрашивает/,'Только бухгалтерия'],[/кроме группы поддержки/,'Все пользователи R1'],[/Офисы A и B/,'Только обращение офиса A']],
 'A-2025A-30':[[/сам создаёт поставщика/,'Возможность —'],[/грозит увольнение/,'Давление —'],[/недоплачивает/,'Самооправдание —']],
 'A-2025A-33':[[/WAF без поддержки TLS пока не установлен/,'Поставить WAF'],[/его заменить нельзя/,'Добавить отдельный'],[/функция выключена/,'Настроить завершение'],[/снова шифрует его перед WAF/,'Убрать повторное']],
 'A-2026S-28':[[/уже нужен пароль/,'Код из заранее'],[/отпечаток пальца/,'Персональная смарт-карта'],[/входят со смарт-картой/,'Ввод личного PIN']],
 'A-2024S-58':[[/сложно настроить/,'Совместно улучшить инструкцию'],[/позже обещанного/,'Согласовать работу продаж'],[/неудобно держать/,'Изучить реальные сценарии']],
 'A-2025S-58':[[/изношенный уплотнитель/,'Изношенный уплотнитель'],[/Куда поместить/,'На причинную ветвь'],[/неверная инструкция/,'Инструкция рассматривается']]
};
scenarioRules['A-2024A-32']=scenarioRules['A-2024S-30'];
scenarioRules['A-2026S-56']=scenarioRules['A-2024S-58'];
function validOptions(id,raw){
 const numeric=numericAnswer(id,raw),options=[String(raw.answer),...raw.wrong.map(String)];
 if(numeric!==null)return options.filter(value=>key(value)===key(numeric));
 const rules=scenarioRules[id];assert(rules,'Missing independent oracle: '+id);
 const matches=rules.filter(([pattern])=>pattern.test(raw.prompt));assert.equal(matches.length,1,id+' ambiguous scenario: '+raw.prompt);
 const prefix=matches[0][1];
 // Exact permission choices avoid Reference matching Reference + Update.
 return options.filter(value=>id==='A-2025S-28'?value===prefix:value.startsWith(prefix));
}

test('overlay covers all runtime registrations in both files, only adds practiceGenerate',()=>{
 assert.deepEqual(scopes.map(scope=>scope.length),[50,55]);assert.equal(ids.length,105);
 assert.equal(L.entries.size,106);assert.strictEqual(L.entries.get('B-test-neighbour'),sentinel);
 for(const id of ids){
  assert(id.startsWith('A-'));const entry=L.entries.get(id),before=original.get(id);
  assert.strictEqual(entry,before.entry);assert.equal(typeof entry.practiceGenerate,'function');
  assert.deepEqual(Object.keys(entry).sort(),[...Object.keys(before.refs),'practiceGenerate'].sort());
  for(const field of Object.keys(before.refs))assert.strictEqual(entry[field],before.refs[field],id+' changed '+field);
  const data=clone(entry);delete data.practiceGenerate;assert.deepEqual(data,before.data);
 }
});

test('105 tasks × 24 hashed seeds × 3 roles: independently one valid choice and ≥3 outcomes per role',()=>{
 let authored=0,reused=0;
 for(const id of ids){
  const entry=L.entries.get(id);let hasAudit=false;
  for(const role of roles){
   const outcomes=new Set();
   for(const seed of seeds){
    const raw=entry.practiceGenerate(context(id,seed,role));hasAudit=Boolean(raw.audit);
    assert.deepEqual(clone(raw),clone(entry.practiceGenerate(context(id,seed,role))),id+' nondeterministic');
    const choices=[String(raw.answer),...raw.wrong.map(String)];
    assert(choices.length>=3,id+' fewer than 3 choices');
    assert.equal(new Set(choices.map(key)).size,choices.length,id+' duplicate/equivalent choices');
    assert.equal(validOptions(id,raw).length,1,id+' incorrect answer or independently valid distractor: '+JSON.stringify(raw));
    assert.equal(validOptions(id,raw)[0],String(raw.answer),id+' designated answer is invalid');
    if(hasAudit)assert(choices.length>=4,id+' authored bank needs 4 choices');
    assert(raw.title&&raw.prompt.length>20);assert(raw.steps.length>=3,id+' incomplete own teaching');
    for(const step of raw.steps)assert(step.title?.trim()&&step.text?.trim().length>20,id+' empty teaching step');
    assert(!/\[\s*\?\s*\]|Восстанови число|___/.test(raw.prompt),id+' masked prompt');
    if(raw.audit?.kind==='scenario')assert(!raw.prompt.includes(String(raw.answer)),id+' full answer leaked');
    outcomes.add(key(raw.answer));
   }assert(outcomes.size>=3,id+' insufficient outcome diversity for '+role);
  }hasAudit?authored++:reused++;
 }assert.deepEqual({authored,reused},{authored:48,reused:57});
});

test('numerical reuse and already-varied actions preserve raw tasks except choice cleanup and extra own checks',()=>{
 for(const id of ids)for(const role of roles)for(const seed of seeds){
  const entry=L.entries.get(id),raw=entry.practiceGenerate(context(id,seed,role));if(raw.audit)continue;
  const old=original.get(id).refs.generate(context(id,seed,role)),expected=clone(old),actual=clone(raw);
  const seen=new Set([key(old.answer)]);expected.wrong=clone(old.wrong.filter(value=>{const k=key(value);if(seen.has(k))return false;seen.add(k);return true;}));
  if(raw.steps.length>old.steps.length){assert.deepEqual(clone(raw.steps.slice(0,old.steps.length)),clone(old.steps));actual.steps=clone(old.steps);}
  assert.deepEqual(actual,expected,id+' altered reused data/answer/code/table');
 }
});

test('current scoped practice route yields pairwise different normalized correct answers without original guide',()=>{
 for(const q of questions)for(const seed of seeds){
  const method=K.evidence(q,K.rng(seed+37),'practice'),route=K.transfer(q,course,seed,'','practice'),tasks=[method,route,route.proof];
  assert.equal(new Set(tasks.map(L.correct)).size,3,q.id+' repeated method/transfer/proof answer');
  for(const task of tasks){assert.equal(task.choices.filter(c=>c.correct).length,1);assert(task.steps.length>=3);assert.equal(task.guide,null);}
 }
});

test('loading optional overlay leaves legacy exam output byte-for-byte unchanged',()=>{
 const legacy=vm.createContext({});
 for(const file of ['vendor/concepts.js','vendor/challenges.js','integration/answer-order.js','integration/lessons.js','integration/lessons-systems.js','integration/lessons-security-production.js'])vm.runInContext(fs.readFileSync(new URL(file,root),'utf8'),legacy);
 for(const q of questions)for(const role of roles)for(const seed of seeds.slice(0,3)){
  assert.deepEqual(clone(L.exercise(q,seed,role,'exam')),clone(legacy.QuestLessons.exercise(q,seed,role,'exam')),q.id+' legacy output changed');
 }
});

test('scoped help finds a persisted route whose transfer/proof differ from the worked answer, including A-2025A-33 proof regression',()=>{
 const game=vm.createContext({K,QuestLessons:L,C:course,byId:Object.fromEntries(questions.map(q=>[q.id,q])),s:{active:null},taskCache:null});
 vm.runInContext(`function exerciseFormat(){return 'practice'}function teachingTask(){const a=s.active,q=byId[a.qid],t=K.transfer(q,C,a.seed,'','practice');return a.teachFrom==='method'?K.evidence(q,K.rng(a.seed+37),'practice'):a.teachFrom==='proof'?t.proof:t}`,game);
 vm.runInContext(fs.readFileSync(new URL('integration/lesson-ui.js',root),'utf8'),game);
 for(const q of questions)for(const seed of seeds)for(const teachFrom of roles){
  game.s.active={qid:q.id,seed,phase:'teach',teachFrom,exerciseFormat:'practice-v2'};
  const worked=vm.runInContext('teachingTask()',game);game.retryLesson();
  const route=K.transfer(q,course,game.s.active.seed,'','practice');
  for(const task of [route,route.proof])assert.notEqual(L.correct(task),L.correct(worked),q.id+' help '+teachFrom+' seed '+seed);
 }
});
