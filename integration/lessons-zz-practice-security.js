/* Practice-only security parallels. Load AFTER lessons-z-b-exam-security.js.
 * No existing generator, guide, solution, or assessment route is replaced.
 * practiceSecurity is an independent, versioned fact/candidate audit contract;
 * it contains neither a correct flag nor the old exam audit.
 */
(()=>{
 'use strict';
 const L=globalThis.QuestLessons;
 const roles={method:0,transfer:1,proof:2};
 const variant=(c,n=3)=>((Number(c.seed)>>>0)+(roles[c.role]||0))%n;
 const step=(title,text,table)=>({title,text,...(table?{table}:{})});
 const table=(columns,rows)=>({columns,rows:rows.map(row=>row.map(String))});
 const option=(text,value,why)=>({text,value,why});
 const slot=(name,...options)=>({name,options});
 const attach=(id,generate)=>{
  const entry=L.entries.get(id);
  if(!entry?.examGenerate)throw Error('Security practice needs exam overlay '+id);
  entry.practiceGenerate=generate;
 };
 function complete(c,id,title,prompt,code,slots,derivation,model,facts){
  const vectors=[slots.map(()=>0)];
  for(let j=1;j<Math.max(...slots.map(s=>s.options.length));j++)for(let i=0;i<slots.length;i++){
   if(j<slots[i].options.length){const v=slots.map(()=>0);v[i]=j;vectors.push(v);}
  }
  const candidates=vectors.slice(0,8).map(v=>({
   text:v.map((j,i)=>slots[i].name+' = '+slots[i].options[j].text).join('; '),
   values:v.map((j,i)=>slots[i].options[j].value)
  }));
  const answer=candidates[0].text,wrong=candidates.slice(1).map(p=>p.text);
  if(wrong.length<3||new Set([answer,...wrong]).size!==candidates.length)throw Error('Practice security choices '+id);
  const rejected=candidates.slice(1).map((p,k)=>'«'+p.text+'» — '+vectors[k+1].flatMap((j,i)=>j?[slots[i].name+': '+slots[i].options[j].why]:[]).join(' '));
  return {title,prompt:prompt+'\n\nЗаполните таблицу (порядок фиксирован):\nПропуск | Подстановка\n'+slots.map(s=>s.name+' | ___'+s.name+'___').join('\n'),code,answer,wrong,format:'exam',
   steps:[...derivation,
    step('Проверяем каждый другой вариант',rejected.join('\n')),
    step('Итоговая комбинация',answer+'. Все требования выполняются одновременно.')],
   audit:{practiceSecurity:{schema:1,origin:id,model,facts,slotLabels:slots.map(s=>s.name),candidates}}
  };
 }
 const pickSlot=(name,good,pool)=>slot(name,good,...pool.filter(o=>o.text!==good.text));
 const keyText=k=>k.part+'Key('+k.owner+')';
 const keys=['Server','Authority','Writer','Reader'].flatMap(owner=>['public','private'].map(part=>({owner,part})));
 function keySlot(name,op,owner){
  const part=['sign','decrypt','issue'].includes(op)?'private':'public',good={owner,part};
  return pickSlot(name,option(keyText(good),good,''),keys.map(k=>option(keyText(k),k,
   k.owner!==owner?`Операция ${op} относится к ${owner}, а эта часть принадлежит ${k.owner}; обратная проверка владельца не совпадёт.`:
    part==='private'?`Для ${op} нужен секрет ${owner}; публичная часть известна всем и не выполняет эту операцию.`:
     `Для ${op} нужна открытая часть ${owner}; подстановка закрытой части нарушает направление операции и её интерфейс.`)));
 }
 const keyRule=op=>['sign','issue'].includes(op)?'подписать закрытым; проверить открытым того же автора':op==='decrypt'?'раскрыть закрытым ключом адресата':op==='encrypt'?'зашифровать открытым ключом адресата':'проверить открытым ключом автора';

 attach('B-2024S-17',c=>{
  const id='B-2024S-17',carrier=['link','attachment','qr'][variant(c)];
  const paths={link:'письмо содержит обычную ссылку; вложений и QR нет',attachment:'письмо без ссылок в тексте содержит PDF; кнопка внутри PDF открывает форму, QR нет',qr:'в письме только изображение QR; декодирование открывает форму, вложений и обычных ссылок нет'};
  const routes={link:'переход по ссылке в тексте письма',attachment:'кнопка внутри PDF-вложения',qr:'декодирование QR-кода из письма'};
  return complete(c,id,'Канал доставки поддельной формы',`Известный сайт — staff.example.org. ${paths[carrier]}. Конечный адрес staff.example.org.login.example.net принадлежит постороннему и сохраняет введённый пароль. SQL не изменяется; между двумя настоящими узлами никто не перехватывает соединение. A — класс атаки, B — непосредственно подтверждённый канал перехода.`,undefined,[
   slot('A',option('phishing','phishing',''),option('SQL injection','sql','В трассе нет изменения SQL; пароль получает чужая форма.'),option('man-in-the-middle','mitm','Нет посредника между настоящими узлами: пользователь соединяется с другим сайтом.')),
   pickSlot('B',option(routes[carrier],carrier,''),Object.entries(routes).map(([tag,text])=>option(text,tag,`В письме отсутствует этот носитель. Установленная цепочка: ${paths[carrier]}.`)))
  ],[step('От адреса к владельцу','staff.example.org.login.example.net заканчивается доменом example.net, а не staff.example.org. HTTPS не превращает чужой сайт в известный.'),
   step('Трасса перехода',`${paths[carrier]} → 1 чужая форма → 1 раскрытый пароль. Ложная доверенная роль ради секрета означает phishing; B восстанавливаем по реальному носителю, а не по наличию HTTPS.`)],'delivery',{carrier,fakeSite:true,sqlChanged:false,intercepted:false});
 });

 attach('B-2024S-18',c=>{
  const id='B-2024S-18',v=variant(c),operations=[
   [{op:'certify',owner:'Server'},{op:'encrypt',owner:'Reader'},{op:'sign',owner:'Writer'}],
   [{op:'verify',owner:'Authority'},{op:'decrypt',owner:'Reader'},{op:'verify',owner:'Writer'}],
   [{op:'issue',owner:'Authority'},{op:'encrypt',owner:'Reader'},{op:'verify',owner:'Writer'}]
  ][v],descriptions={certify:'ключ сервера, записываемый в сертификат',issue:'ключ центра для создания подписи сертификата',verify:'ключ для проверки подписи указанного автора',encrypt:'ключ для отправки тайного письма указанному адресату',decrypt:'ключ для раскрытия полученного письма',sign:'ключ автора для подписи ответа'};
  return complete(c,id,'Восстанавливаем ключи на разных этапах PKI',`У Server, Authority, Writer, Reader разные проверенные пары ключей. Authority подписывает сертификат Server; Writer подписывает письмо, затем шифрует для Reader. Закрытые части не публикуются. В таблице пропуски относятся к следующим РАЗНЫМ операциям: ${operations.map((o,i)=>`${'ABC'[i]} — ${descriptions[o.op]} (${o.owner})`).join('; ')}. publicKey и privateKey — соответственно открытая и закрытая части.`,undefined,
   operations.map((o,i)=>keySlot('ABC'[i],o.op,o.owner)),[
    step('Не переносим ключ между этапами','Создание и проверка подписи — две разные операции. Сертификат содержит publicKey(Server), но подпись под ним создаётся privateKey(Authority).'),
    ...operations.map((o,i)=>step('Выводим '+ 'ABC'[i],`${descriptions[o.op]} (${o.owner}): ${o.op==='certify'?'публикуется только открытая часть сервера':keyRule(o.op)}. Сначала определяем владельца, потом направление операции.`))
   ],'keys',{operations});
 });

 attach('B-2024S-19',c=>{
  const id='B-2024S-19',v=variant(c),scope=['database-temporary','account','database-permanent'][v];
  const descriptions={
   'database-temporary':'Второй инцидент: HTTP-ввод изменил SQL. B — фильтр HTTP перед приложением до исправления кода.',
   account:'Первый инцидент: подставлены ранее утёкшие верные пары разных аккаунтов. B — независимое доказательство личности помимо пароля.',
   'database-permanent':'Второй инцидент: HTTP-ввод изменил SQL. B — изменение самого построения запросов, отделяющее данные от SQL-команд, не внешний фильтр.'
  };
  const causes={sql:'SQL injection',stuffing:'credential stuffing',brute:'online brute force'},controls={waf:'WAF',mfa:'multi-factor authentication',parameters:'параметризованные SQL-запросы',disk:'шифрование диска БД'};
  const cause=v===1?'stuffing':'sql',control=['waf','mfa','parameters'][v];
  return complete(c,id,'Причина и защита выбранного участка',`Интернет → HTTPS-сервер DMZ → БД по служебной учётной записи. Прямого внешнего подключения БД нет. Канал уже зашифрован. Есть два инцидента: утёкшие пары для входа и SQL, изменённый через HTTP-поле. Сейчас A и B относятся ТОЛЬКО к следующему участку: ${descriptions[scope]} A — название механизма.`,undefined,[
   pickSlot('A',option(causes[cause],cause,''),Object.entries(causes).map(([k,t])=>option(t,k,v===1?'Использованы известные верные пары разных аккаунтов, не подбор одного аккаунта и не SQL.':'Лог показывает изменение структуры SQL, не подбор или повтор паролей.'))),
   pickSlot('B',option(controls[control],control,''),Object.entries(controls).map(([k,t])=>option(t,k,`Контрпример: ${k==='disk'?'приложение законно читает расшифрованную БД и исполняет опасный запрос':k==='mfa'?'веб-запрос к БД не является входом человека':k==='waf'?'внешний фильтр не меняет смешивание ввода с SQL-кодом и не добавляет второй фактор':'SQL-параметризация не подтверждает личность; это изменение кода, не заданный временный HTTP-фильтр'}.`)))
  ],[step('Выбираем участок',descriptions[scope]),step('Проверяем трассу',v===1?'Верный утёкший пароль даёт true для первого фактора; второй независимый фактор атакующему неизвестен. Число неверных паролей может быть 0.':v===0?'Вредоносный HTTP проходит разрешённый порт. WAF анализирует HTTP-поле до приложения; это временное снижение риска, не исправление SQL.':'Ввод с кавычкой становится значением параметра, а не новым OR в запросе. Структура команды остаётся прежней; именно это исправляет смешивание кода и данных.')],
   'incident-control',{scope,sqlChanged:true,leakedPairs:true});
 });

 attach('B-2024S-20',c=>{
  const id='B-2024S-20',v=variant(c),requirements=[
   {publicWeb:true,telemetry:false,administration:true},
   {publicWeb:false,telemetry:true,administration:true},
   {publicWeb:true,telemetry:true,administration:false}
  ][v],flows=[['PUBLIC','DMZ','HTTPS 443','publicWeb'],['DMZ','PRIVATE','TLS telemetry 6514','telemetry'],['PRIVATE','DMZ','SSH 22','administration']];
  const slots=flows.map((f,i)=>slot('ABC'[i],option(requirements[f[3]]?'ALLOW':'DENY',requirements[f[3]],''),option(requirements[f[3]]?'DENY':'ALLOW',!requirements[f[3]],`Пробный НОВЫЙ пакет ${f[0]} → ${f[1]} ${f[2]} ${requirements[f[3]]?'должен пройти, но будет заблокирован':'должен блокироваться, но получит доступ'}.`)));
  // Three binary blanks already provide four distinct candidate policies.
  return complete(c,id,'Пропуски в направленных правилах экрана',`Зоны фиксированы: PUBLIC — Интернет, DMZ — сервер, PRIVATE — ПК и коллектор. Экран stateful, ответы разрешены автоматически; таблица регулирует только НОВЫЕ соединения. Любое неназванное направление запрещено. Требования: публичный HTTPS ${requirements.publicWeb?'разрешён':'запрещён (сервис только внутренний)'}; отправка TLS-телеметрии сервером на внутренний коллектор ${requirements.telemetry?'разрешена только на 6514':'запрещена'}; управление SSH из PRIVATE ${requirements.administration?'разрешено':'запрещено (управление только из выделенной сети вне таблицы)'}.\n${flows.map((f,i)=>`${f[0]} → ${f[1]} ${f[2]}: ___${'ABC'[i]}___`).join('\n')} A,B,C — действия правила, ALLOW/DENY для новых сессий.`,undefined,slots,[
   step('Направление и состояние','Инициатор находится слева стрелки. Разрешённый ответ не даёт права начать новое соединение в обратную сторону.'),
   step('Три пробных пакета',flows.map((f,i)=>`${'ABC'[i]}: первый пакет ${f[0]} → ${f[1]} ${f[2]} → ${requirements[f[3]]?'ALLOW':'DENY'}.`).join('\n'))
  ],'firewall',{requirements,flows});
 });

 attach('B-2024A-17',c=>{
  const id='B-2024A-17',vector=['os-hole','mail','known-binary'][variant(c)];
  const evidence={
   'os-hole':'После первого запуска заражались только ПК без исправления ОС; почтовый фильтр и свежий антивирус одинаковы у всех. A должен закрыть сетевую уязвимость ОС.',
   mail:'Вредоносный документ поступает только через почтовый шлюз; он распознаётся проверенным почтовым правилом и должен быть остановлен до доставки. Уязвимостей ОС для распространения нет.',
   'known-binary':'Известный вредоносный исполняемый файл запускают с локального USB; исправления ОС стоят, почтового события нет. Свежая проверенная сигнатура антивируса останавливает его перед исполнением.'
  },controls={patch:'установка исправления ОС',spam:'почтовый фильтр с проверенным правилом',antivirus:'антивирусная проверка перед исполнением'};
  const good={'os-hole':'patch',mail:'spam','known-binary':'antivirus'}[vector];
  return complete(c,id,'Остановить конкретный путь и вернуть документы',`${evidence[vector]} После заражения текущие файлы зашифрованы, синхронное зеркало повторило повреждение. Чистый снимок до заражения изолирован от записи; между снимком и заражением изменений нет. A — указанная профилактика, B — источник прежних файлов после очистки ОС.`,undefined,[
   pickSlot('A',option(controls[good],good,''),Object.entries(controls).map(([k,t])=>option(t,k,`Контрпример: ${k==='spam'?'локальный запуск или сетевой пакет не проходит почтовый шлюз':k==='patch'?'исправление ОС не отфильтровывает доставляемый документ или разрешённый USB-файл':vector==='mail'?'антивирусная проверка перед исполнением происходит после доставки, а A должен остановить документ до доставки':'свежий антивирус уже есть у заражённых ПК и не закрывает показанную сетевую уязвимость ОС'}.`))),
   slot('B',option('изолированная чистая резервная копия','backup',''),option('синхронное зеркало','mirror','После шифрования зеркало содержит тот же повреждённый файл: прежних версий 0.'),option('шифрование диска','disk','В запущенной ОС доступ к файлам уже расшифрован; старую версию эта мера не хранит.'))
  ],[step('Разделяем стадии',evidence[vector]),step('Трасса восстановления','До атаки: файл F в изолированной копии. После: Enc(F) в рабочей папке и на зеркале. Очистка ОС + восстановление копии возвращают F; переключение Enc(F) → Enc(F) не помогает.')],
   'malware-control',{vector,snapshotClean:true,snapshotWritable:false,mirrorCorrupted:true});
 });

 attach('B-2024A-18',c=>{
  const id='B-2024A-18',pool=[26,62,94][variant(c)],length=8+c.int(0,5),value=length*Math.log2(pool),answer=Math.floor(value),nums=[Math.ceil(value),Math.floor((length-1)*Math.log2(pool)),length*Math.floor(Math.log2(pool)),answer+2].filter((n,i,a)=>n!==answer&&a.indexOf(n)===i);
  const labels=[answer,...nums],candidates=labels.map(n=>({text:n+' бит',values:[n]}));
  return {title:'Энтропия независимых позиций',prompt:`Каждая из ${length} позиций пароля независимо и равновероятно выбирается из ${pool} разрешённых символов; обязательных категорий нет. E = ⌊L × log₂R⌋. Повтор символа не сокращает длину. Заполните E = ____ бит.`,
   code:'○ integer entropy(integer L, integer R)\n  real value ← L × log2(R)\n  return floor(value)',answer:answer+' бит',wrong:nums.map(n=>n+' бит'),format:'exam',
   steps:[step('Считаем пространство',`Для каждой позиции ${pool} вариантов; всего ${pool}^${length} строк. Логарифм произведения превращает его в ${length} × log₂${pool}.`),
    step('Округляем только в конце',`${length} × ${Math.log2(pool).toFixed(9)} ≈ ${value.toFixed(9)}. ${answer} ≤ ${value.toFixed(9)} < ${answer+1}, значит нижнее целое ${answer}.`),
    step('Проверяем каждый другой вариант',nums.map(n=>`«${n} бит» — ${n<answer?'ниже нижнего целого: потеряна позиция или дробная часть каждой позиции':'выше нижнего целого: округление вверх или лишнее прибавление'}. На трассе floor(${value.toFixed(9)}) = ${answer}, не ${n}.`).join('\n')),
    step('Итог',`${answer} бит в данной равновероятной модели; это не гарантия стойкости человеческого пароля.`)],
   audit:{practiceSecurity:{schema:1,origin:id,model:'entropy',facts:{length,pool},slotLabels:['E'],candidates}}
  };
 });

 attach('B-2024A-19',c=>{
  const id='B-2024A-19',v=variant(c),sites=[[0,1],[2,3],[0,2]][v],operations=[{op:'sign',owner:'Writer'},{op:'encrypt',owner:'Reader'},{op:'decrypt',owner:'Reader'},{op:'verify',owner:'Writer'}];
  const parts=operations.map((o,i)=>sites.includes(i)?'___'+'AB'[sites.indexOf(i)]+'___':keyText({owner:o.owner,part:['sign','decrypt'].includes(o.op)?'private':'public'}));
  const code=`signedLog ← Sign(log, ${parts[0]})\npacket ← Encrypt(signedLog, ${parts[1]})\nSend(packet)\nreceived ← Decrypt(packet, ${parts[2]})\nvalid ← Verify(received, ${parts[3]})\nif (valid)\n  Accept(received.log)\nendif`;
  return complete(c,id,'Ключи в полном протоколе подписи и передачи',`Writer отправляет журнал Reader. Сначала подпись, затем шифрование подписанного пакета; получатель снимает слои в обратном порядке и принимает только проверенный журнал. Sign/Verify — создание/проверка подписи, Encrypt/Decrypt — шифрование/раскрытие. Все пары проверены; секреты у владельцев. Заполните именно A,B в программе, а не результат её выполнения.`,code,
   sites.map((i,j)=>keySlot('AB'[j],operations[i].op,operations[i].owner)),[
    step('Разворачиваем слои','log → подпись Writer → шифротекст для Reader → раскрытый подписанный журнал → проверенный log. Шифрование не заменяет проверку автора.'),
    ...sites.map((i,j)=>step('Пропуск '+'AB'[j],`${operations[i].op}: ${keyRule(operations[i].op)}; владелец ${operations[i].owner}. Значит ${parts[i]} заполняем нужной частью его пары.`)),
    step('Трасса и граница','Изменение 1 байта подписанного журнала даёт valid = false и 0 принятых журналов. При верных ключах получатель принимает 1 исходный журнал.')
   ],'keys',{operations:sites.map(i=>operations[i]),sites,protocol:'sign-encrypt-decrypt-verify'});
 });

 attach('B-2024A-20',c=>{
  const id='B-2024A-20',requirements=[['document-key','http-input'],['mail-envelope','http-input'],['document-key','network-tunnel']][variant(c)],controls={pki:'PKI',spf:'SPF',waf:'WAF',vpn:'VPN'};
  const goals={'document-key':'удостоверенные ключи подписи сохранённого документа','mail-envelope':'проверка разрешённого IP-отправителя для домена SMTP MAIL FROM (не подпись документа и не заголовок From)','http-input':'прикладной фильтр вредоносных HTTP-полей перед веб-сервером','network-tunnel':'зашифрованный сетевой туннель между офисами, не фильтр HTTP'};
  const good={'document-key':'pki','mail-envelope':'spf','http-input':'waf','network-tunnel':'vpn'};
  return complete(c,id,'Два разных объекта защиты',`Магазин использует подписи документов, почту и связь офисов. HTTPS уже включён. Пропуски относятся к указанным задачам, а не ко всем средствам сразу: ${requirements.map((g,i)=>`${'AB'[i]} — ${goals[g]}`).join('; ')}. Выберите соответствующие инфраструктуру/политику.`,undefined,
   requirements.map((g,i)=>pickSlot('AB'[i],option(controls[good[g]],good[g],''),Object.entries(controls).map(([k,t])=>option(t,k,`Контрпример для «${goals[g]}»: ${k==='vpn'?'туннель доставит и изменённый документ, и вредоносный HTTP без удостоверения ключа':k==='waf'?'WAF проверяет HTTP, но не связывает ключ с автором, не проверяет SMTP MAIL FROM и не строит офисный туннель':k==='spf'?'SPF сравнивает IP с политикой домена MAIL FROM, но не подписывает документ, не фильтрует HTTP и не шифрует офисный канал':'сертификат удостоверяет открытый ключ, но не проверяет произвольный HTTP, не является политикой SMTP IP и не создаёт туннель'}.`)))),[
    step('Смотрим на объект',requirements.map(g=>goals[g]).join('\n')),
    step('Пробные события','1 изменённый подписанный документ требует проверки подписи и удостоверенного ключа. 1 SMTP-соединение требует сравнения IP с политикой MAIL FROM. 1 опасное HTTP-поле требует WAF. 1 офисный пакет требует туннеля; эти проверки не взаимозаменяемы.')
   ],'infrastructure',{requirements});
 });

 attach('B-2025S-17',c=>{
  const id='B-2025S-17',allowed=[2,4,6][variant(c)],threshold=allowed+1;
  const policy=n=>option(`блокировать на ${n}-й последовательной ошибке`,n,n<threshold?`После ${n} ошибок блокировка наступит, хотя разрешено ещё ${threshold-n} ошибок.`:`На ${threshold}-й ошибке аккаунт останется открыт и примет лишнюю попытку.`);
  return complete(c,id,'Манипуляция человеком и точная граница блокировки',`Незнакомец выдаёт себя за коллегу и просит семейные сведения для словаря паролей; нормальные рабочие звонки должны остаться. A — адресная мера против такого раскрытия. Затем идут только неверные входы в один аккаунт, успехов для сброса нет. Политика допускает первые ${allowed} последовательных ошибок, но должна блокировать аккаунт на следующей. Счётчик начинается с 0. B — точный порог блокировки. HTTPS уже включён.`,undefined,[
   slot('A',option('обучение и независимая проверка звонящего','education',''),option('запрет всех рабочих звонков','no-phone','Обычный подтверждённый деловой звонок тоже исчезнет: требование бизнеса нарушено.'),option('IP-фильтр сайта','ip-filter','Телефонный разговор не проходит через HTTP IP-фильтр.')),
   slot('B',policy(threshold),policy(threshold-1),policy(threshold+1),policy(threshold+2))
  ],[step('Проверяем человеческую границу','Имя коллеги не удостоверяет звонящего. Перезваниваем по ранее известному номеру, а не по номеру незнакомца; это не запрет всех звонков.'),
   step('Считаем по одной ошибке',`Счётчик: 0 → 1 → … → ${allowed} (ещё открыто) → ${threshold} (блокировка). ${allowed}+1 = ${threshold}; HTTPS шифрует попытки, но не задаёт этот порог.`)],
   'lockout',{allowed,failures:threshold+2,businessCalls:true});
 });

 attach('B-2025S-18',c=>{
  const id='B-2025S-18',sites=[[0,1],[2,3],[0,3]][variant(c)],ops=[
   {direction:'encrypt',key:'shared',operation:'SymmetricEncrypt'},
   {direction:'encrypt',key:'public',operation:'AsymmetricEncrypt'},
   {direction:'decrypt',key:'private',operation:'AsymmetricDecrypt'},
   {direction:'decrypt',key:'shared',operation:'SymmetricDecrypt'}
  ],names=['SymmetricEncrypt','AsymmetricEncrypt','SymmetricDecrypt','AsymmetricDecrypt','Hash'];
  const call=i=>sites.includes(i)?'___'+'AB'[sites.indexOf(i)]+'___':ops[i].operation;
  const code=`key ← KDF(password, salt)\nfileId ← StoreFile(${call(0)}(file, key))\nwrapped ← ${call(1)}(password, publicKey(Reader))\nMessage(fileId, salt, wrapped)\nrecoveredPassword ← ${call(2)}(wrapped, privateKey(Reader))\nrecoveredKey ← KDF(recoveredPassword, salt)\nrestoredFile ← ${call(3)}(LoadFile(fileId), recoveredKey)`;
  return complete(c,id,'Алгоритмы в полном пути загрузки и скачивания',`Передаётся большой файл. БД хранит только шифротекст и открытый salt. KDF даёт секрет общего типа; Reader имеет проверенную пару. Encrypt возвращает обратимый шифротекст, Decrypt снимает соответствующий слой, Hash необратим. Симметричные операции требуют общего секрета; асимметричное шифрование — открытого ключа, раскрытие — соответствующего закрытого. Криптографические функции включают аутентификацию и корректные nonce. Восстановленный файл должен точно совпасть с исходным. Заполните A,B в программе.`,code,
   sites.map((i,j)=>pickSlot('AB'[j],option(ops[i].operation,ops[i].operation,''),names.map(n=>option(n,n,`Контрпример: на этом этапе нужен ${ops[i].direction==='encrypt'?'шифротекст исходных данных':'исходный текст из шифротекста'} с ключом типа ${ops[i].key}. ${n==='Hash'?'Hash уничтожает обратимость':n.includes('Decrypt')&&ops[i].direction==='encrypt'?'Decrypt ожидает шифротекст, а получает открытые данные':n.includes('Encrypt')&&ops[i].direction==='decrypt'?'Encrypt добавит ещё один слой вместо снятия':'тип ключа не подходит алгоритму'}, поэтому исходный файл не восстановится.`)))),[
    step('Разделяем два размера','Большой файл шифруется общим секретом KDF; маленький пароль защищается открытым ключом Reader. Публикация publicKey не раскрывает privateKey.'),
    ...sites.map((i,j)=>step('Выводим '+'AB'[j],`Этап ${i+1}: направление ${ops[i].direction}, тип ключа ${ops[i].key}. Выбираем ${ops[i].operation}; Encrypt и Decrypt не взаимозаменяемы.`)),
    step('Прослеживаем обратный путь','file → симметричный шифротекст → восстановленный file; password → асимметричный шифротекст → тот же password → тот же KDF. Открытых файлов в БД 0, восстановленных исходных файлов у Reader 1.')
   ],'algorithms',{operations:sites.map(i=>({direction:ops[i].direction,key:ops[i].key})),sites});
 });

 attach('B-2025S-19',c=>{
  const id='B-2025S-19',workflow=['individual','atomic','replacement'][variant(c)],rules={individual:'для новых objectId проверять каждый файл отдельно; замены не проверять',atomic:'для всех новых версий при любой метке отклонять весь пакет атомарно',replacement:'проверять заменяющую версию каждого существующего objectId; новые objectId не проверять'};
  const old=[{id:1,internal:false},{id:2,internal:false}],incoming=[{id:1,internal:true},{id:2,internal:false}];
  const needs={individual:'Новые файлы независимы: чистый файл 2 должен выйти, внутренний файл 1 — нет.',atomic:'Два файла образуют одну транзакцию: либо оба допустимы, либо не выходит ни один.',replacement:'Заменяются уже опубликованные чистые версии; запретная новая версия не должна заменить старую, а чистая новая версия должна заменить старую.'};
  return complete(c,id,'Классификация в разных транзакциях публикации',`Каждый внутренний документ помечен For Internal Use; внешние версии утверждены отдельным процессом без метки. В новых версиях: файл 1 внутренний, файл 2 внешний. Старые публичные версии 1 и 2 внешние. Секретных токенов нет. ${needs[workflow]} A — автоматическая проверка ДО публикации; B — обнаружение уже выставленного внутреннего содержимого после обхода A.`,undefined,[
   pickSlot('A',option(rules[workflow],workflow,''),Object.entries({...rules,secret:'сканировать только API-ключи'}).map(([k,t])=>option(t,k,k==='secret'?'У внутреннего файла 1 токенов 0: сканер пропустит его.':`Пробный пакет (1 внутренний, 2 внешний): ${k==='atomic'?'чистый файл 2 тоже заблокируется, хотя здесь нужен независимый выпуск':k==='individual'?workflow==='replacement'?'это существующие objectId, значит правило пропустит проверку и выставит внутреннюю новую версию файла 1':'чистый файл 2 выйдет, хотя запрещённый участник требует атомарного отклонения':'правило проверяет только замены и пропустит новую загрузку внутреннего файла 1'}.`))),
   slot('B',option('проверять фактическое содержимое публичной папки','content-review',''),option('проверять только неудачные входы','failed-login','Авторизованный администратор выставил внутренний файл: ошибок входа 0.'),option('искать только API-ключи','secret-scan','Внутренний документ не содержит API-ключей и пройдёт поиск.'))
  ],[step('Сначала единица публикации',needs[workflow]),step('Трасса двух файлов',workflow==='atomic'?'internal[1] OR internal[2] = true OR false = true; транзакция отклоняется, новых публичных файлов 0.':workflow==='replacement'?'Проверяем incoming[1], а не old[1]: новая метка есть → сохраняем старую чистую 1. У incoming[2] метки нет → публикуем новую 2.':'Файл 1 с меткой отклоняется; файл 2 без метки выпускается. Нельзя отказывать всем законным внешним документам.'),
   step('После обхода барьера','Если внутренний файл 1 уже появился в публичной папке, сканируем его действительное содержимое. Обычный публичный GET и успешный вход администратора не доказывают допустимость документа.')],
   'publication',{workflow,old,incoming});
 });

 attach('B-2025S-20',c=>{
  const id='B-2025S-20',signal=['location','device','travel'][variant(c)],controls={location:'сравнивать место входа с разрешёнными местами аккаунта',device:'сравнивать устройство входа со списком известных устройств',travel:'проверять минимальное физическое время между двумя входами',traffic:'считать общий объём байтов'};
  const descriptions={location:'Разрешён только Tokyo; вход из Oslo, поездок и VPN нет. Устройство известно; предыдущего близкого входа нет.',device:'Оба входа из разрешённого Tokyo; прошло 3 суток. Новый fingerprint устройства не входит в список устройств аккаунта.',travel:'Tokyo и Osaka разрешены, устройство известно. Между входами 10 минут, расстояние 500 км, максимальная допустимая скорость 1000 км/ч; VPN нет.'};
  return complete(c,id,'Украденный пароль и конкретный контекст входа',`Пароль сложный, но украден с другого сайта. HTTPS уже включён. A — независимая дополнительная проверка личности. B — монитор непосредственно указанного отклонения, остальные приведённые характеристики нормальны: ${descriptions[signal]}`,undefined,[
   slot('A',option('multi-factor authentication','mfa',''),option('повысить сложность того же пароля','complexity','Верный пароль уже известен; проверка синтаксиса не требует неизвестного доказательства.'),option('шифрование диска сотрудника','disk','1 серверный вход с известным паролем не читает выключенный диск.')),
   pickSlot('B',option(controls[signal],signal,''),Object.entries(controls).map(([k,t])=>option(t,k,`Контрпример: ${k==='traffic'?'1 небольшой запрос имеет обычное число байтов':k==='location'?'оба места разрешены и сравнение со списком не сигнализирует':k==='device'?'устройство известно и сравнение fingerprint не сигнализирует':'близкой пары мест с невозможной скоростью здесь нет'}. Именно указанный признак эта проверка не отличает.`)))
  ],[step('Первый и второй фактор','Украденный пароль даёт true для первого фактора. MFA требует независимый второй; одно знание пароля недостаточно.'),step('Проверяем численно',signal==='travel'?'10 минут = 1/6 часа. 500 ÷ (1/6) = 3000 км/ч > 1000. Минимально требуется 500/1000 часа = 30 минут, поэтому 10 минут невозможны в модели.':signal==='device'?'Место в разрешённом списке, но новое устройство отсутствует в списке известных. Сравнение мест возвращает норму, сравнение устройства — сигнал.':'Oslo не входит в единственное разрешённое место Tokyo. Устройство известно, поэтому проверка устройства сигнала не даёт.'),
   step('Граница вывода','Сигнал требует расследования, а не доказывает взлом. Разрешённые поездки, обновлённый список устройств и VPN должны учитываться явно.')],
   'login-monitor',{allowedPlaces:['Tokyo',...(signal==='travel'?['Osaka']:[])],place:signal==='location'?'Oslo':signal==='travel'?'Osaka':'Tokyo',knownDevice:signal!=='device',distanceKm:signal==='travel'?500:0,elapsedMinutes:signal==='travel'?10:4320,maxKmh:1000});
 });

 attach('B-2025A-17',c=>{
  const id='B-2025A-17',failure=['logical','hardware','process'][variant(c)],target=42;
  const state={logical:{disk:true,running:true,current:0,mirror:0,backup:42},hardware:{disk:false,running:false,current:42,mirror:42,backup:40},process:{disk:true,running:false,current:42,mirror:null,backup:40}}[failure];
  const methods={backup:'восстановить проверенную резервную копию',mirror:'переключиться на исправное синхронное зеркало',restart:'перезапустить процесс на исправном диске'};
  const good={logical:'backup',hardware:'mirror',process:'restart'}[failure];
  return complete(c,id,'Восстановление после разного вида отказа',`Нужны ровно ${target} актуальные строки без потери. ${failure==='logical'?'Ошибочный DELETE удалил строки на основной БД и синхронном зеркале; физические узлы исправны.':failure==='hardware'?'Основной диск физически отказал; исправное синхронное зеркало имеет все актуальные строки.':'Процесс БД аварийно остановился, диск исправен и проверен; зеркало недоступно.'} Состояние: основная БД ${state.current} строк, зеркало ${state.mirror===null?'недоступно':state.mirror+' строк'}, копия ${state.backup} строк. A — действие, возвращающее все актуальные строки в доступный сервис. B — принцип для ежедневных отчётов и отдельных согласованных миграций, убирающий постоянный superuser.`,undefined,[
   pickSlot('A',option(methods[good],good,''),Object.entries(methods).map(([k,t])=>option(t,k,`Контрпример: ${k==='backup'?`копия содержит ${state.backup}, а нужны ${target} строк`:k==='mirror'?state.mirror===null?'зеркало недоступно':`зеркало содержит ${state.mirror}, а нужны ${target} строк`:!state.disk?'отказавший диск не исправится перезапуском':`процесс снова прочитает те же ${state.current} строк, а нужны ${target}`}.`))),
   slot('B',option('principle of least privilege','least-privilege',''),option('MFA для аналитика','mfa','MFA подтверждает личность superuser, но DELETE по его излишним правам остаётся разрешённым.'),option('шифрование БД','disk','Авторизованный superuser видит расшифрованную БД и сохраняет прежние опасные права.'))
  ],[step('Разделяем отказ и состояние',`Для восстановления мало запустить процесс: должны одновременно быть доступный исправный носитель и ${target} актуальных строк.`),
   step('Сравниваем три пути',`Копия → ${state.backup}; зеркало → ${state.mirror===null?'недоступно':state.mirror}; перезапуск → ${state.disk?state.current:'неисправный диск'}. Единственный путь к ${target} доступным строкам: ${methods[good]}.`),
   step('Граница прав','Чтение для отчётов, отдельная временная роль миграции с согласованными объектами. Ни запрет всех миграций, ни удостоверение личности не заменяют минимальные полномочия.')],
   'recovery',{...state,target});
 });

 attach('B-2025A-18',c=>{
  const id='B-2025A-18',v=variant(c),facts=[{tested:false,wafWorks:true,testHours:48,downtime:1},{tested:false,wafWorks:false,testHours:48,downtime:72},{tested:true,wafWorks:false,testHours:0,downtime:1}][v],actions={waf:'включить проверенное WAF-правило на время теста',disable:'отключить уязвимый плагин на время теста',patch:'немедленно установить уже проверенное исправление'};
  const good=['waf','disable','patch'][v];
  return complete(c,id,'Очередь и выполнимая немедленная защита',`HTTP-уязвимость критичного плагина уже эксплуатируют. Одна команда последовательно тестирует три компонента по 48 часов каждый, известная эксплуатация должна быть первой. Текущий патч ${facts.tested?'уже полностью проверен; установка занимает 15 минут':'ещё не проверен; тест займёт 48 часов'}. WAF-правило ${facts.wafWorks?'проверено: блокирует этот вектор и пропускает законные запросы':'не покрывает данный вектор, обход подтверждён'}. Допустимый простой ${facts.downtime} часов. A — порядок очереди, B — немедленное действие, прекращающее известную эксплуатацию при этом бюджете; непроверенный патч ставить запрещено. При готовом проверенном патче требуется сразу вернуть исправленный работающий сервис, а не оставить плагин отключённым.`,undefined,[
   slot('A',option('сначала подтверждённая эксплуатация','exploited-first',''),option('сначала неэксплуатируемый косметический компонент','cosmetic-first','Известно 1 активное нападение; отложив его тест, оставляем опасный компонент открытым дольше.'),option('закончить все три последовательных теста за 48 часов','all-48','3 × 48 = 144 часа, а не 48; одной команде это невыполнимо.')),
   pickSlot('B',option(actions[good],good,''),Object.entries(actions).map(([k,t])=>option(t,k,k==='patch'?'Патч не проверен; немедленная установка прямо запрещена.':k==='waf'?'Обход WAF подтверждён: 1 вредоносный запрос продолжит проходить.':`Отключение не требуется после готового патча или потребует ${facts.testHours} часов, больше разрешённого бюджета ${facts.downtime}.`)))
  ],[step('Очередь одной команды','3 × 48 = 144 часа. Поставить известную эксплуатацию первой — изменение порядка, не обещание параллельных тестов.'),
   step('Считаем допустимый барьер',facts.tested?'Патч проверен; 15 минут = 0,25 часа ≤ 1. Установка закрывает вектор сразу; отключение вместо готового патча не является нужным временным барьером.':facts.wafWorks?'48 часов > 1 часа; отключение нарушает доступность. Проверенное WAF-правило временно закрывает именно установленный вектор без общего простоя.':'WAF пропускает атаку, непроверенный патч запрещён. Отключение на 48 часов ≤ 72; остаётся этот выполнимый путь до конца теста.')],
   'patch-action',facts);
 });

 attach('B-2025A-19',c=>{
  const id='B-2025A-19',v=variant(c),facts=[{size:'8 GiB',shared:false,symmetricSeconds:16,publicSeconds:1440,budget:26},{size:'8 GiB',shared:true,symmetricSeconds:16,publicSeconds:1440,budget:26},{size:'32 bytes',shared:false,symmetricSeconds:1,publicSeconds:2,budget:4}][v],schemes={hybrid:'hybrid encryption','symmetric-only':'symmetric encryption only','public-only':'public key encryption only'},good=['hybrid','symmetric-only','public-only'][v],recipientKey={owner:'Reader',part:v===1?'shared':'public'};
  const keyOptions=[recipientKey,{owner:'Writer',part:'public'},{owner:'Reader',part:v===1?'public':'private'}];
  return complete(c,id,'Схема по размеру, ключам и бюджету',`Writer передаёт Reader секрет ${facts.size}; открытый ключ Reader удостоверен, закрытый только у Reader. publicKey/privateKey — части асимметричной пары, sharedKey(Reader) — безопасно выданный общий секрет Writer и Reader, если он существует. ${facts.shared?'У Writer и Reader уже есть независимый безопасно выданный общий секрет, его передавать не нужно.':'Общего секрета нет; отправить его открыто запрещено.'} Замеры шифрования всех данных: симметрично ${facts.symmetricSeconds} с, открытым ключом ${facts.publicSeconds} с. Гибрид требует ${facts.symmetricSeconds} с для данных + 5 с для создания и обёртки файлового ключа. Бюджет ${facts.budget} с. Требуется самая простая из допустимых схем: если уже есть общий ключ, не создавать лишнюю асимметричную обёртку; если короткие данные можно сразу зашифровать открытым ключом, не вводить дополнительный файловый ключ. A — схема, B — используемый ключ адресата (для данных при symmetric-only, иначе для асимметричного слоя).`,undefined,[
   pickSlot('A',option(schemes[good],good,''),Object.entries(schemes).map(([k,t])=>option(t,k,k==='symmetric-only'?'Общего безопасно выданного секрета нет: доставка ключа не решена.':k==='public-only'?`Весь файл потребует ${facts.publicSeconds} с > ${facts.budget} с.`:facts.shared?'Общий секрет уже безопасно выдан: дополнительный файловый ключ и асимметричная обёртка нарушают явно заданное правило простоты.':`Гибрид требует ${facts.symmetricSeconds} + 5 = ${facts.symmetricSeconds+5} с > ${facts.budget} с.`))),
   slot('B',...keyOptions.map((k,i)=>option(keyText(k),k,i===0?'':k.owner==='Writer'?'Обёртку сможет раскрыть Writer, но Reader не имеет его закрытой части.':'Тип ключа не соответствует слою: закрытый ключ не передают отправителю, а открытый не является общим секретом.')))
  ],[step('Сначала проверяем доступный ключ',facts.shared?'Безопасный общий секрет уже известен обоим; доставка нового ключа не нужна.':'Есть лишь удостоверенный открытый ключ Reader; он позволяет адресовать секрет владельцу privateKey(Reader).'),
   step('Считаем время',`Симметрично ${facts.symmetricSeconds}; открытым ключом ${facts.publicSeconds}; гибрид ${facts.symmetricSeconds}+5 = ${facts.symmetricSeconds+5}; бюджет ${facts.budget} секунд. ${facts.shared?'Берём самый простой общий путь.':v===2?'2 ≤ 4, а 6 > 4: короткий секрет шифруем сразу открытым ключом.':'1440 > 26, но 21 ≤ 26: симметричный файл и асимметричная обёртка ключа.'}`)],
   'encryption-scheme',facts);
 });

 attach('B-2025A-20',c=>{
  const id='B-2025A-20',state=['scheduled','known-leak','short-lived'][variant(c)],controls={rotation:'регулярная ротация с отзывом каждые 7 суток',revoke:'немедленно отозвать скомпрометированный ключ и выдать новый',ttl:'выдавать серверные учётные данные с TTL 60 минут без продления старого',hide:'скрыть репозиторий без отзыва'};
  const goals={scheduled:'Известной новой утечки нет. Требуется ограничить будущую незамеченную утечку регулярной заменой и обязательным отзывом раз в 7 суток.', 'known-leak':'Ключ уже скачали посторонние и сейчас используют. Требуется лишить именно известный скомпрометированный ключ силы прямо сейчас, не ждать расписания.', 'short-lived':'Выдаются временные серверные учётные данные, ручной ротации нет. Каждый экземпляр должен автоматически истечь через 60 минут; продление старого запрещено.'};
  const good={scheduled:'rotation','known-leak':'revoke','short-lived':'ttl'}[state];
  return complete(c,id,'До коммита и на конкретном этапе утечки',`Секреты получают на доверенном сервере из окружения, не кладут в публичную сборку. A — автоматическая проверка staged changes ДО коммита. B — ровно указанное управление сроком/отзывом: ${goals[state]} Уже скачанная публичная копия может сохраниться навсегда.`,undefined,[
   slot('A',option('сканирование секретов в staged changes','staged-scan',''),option('просмотр API-логов после публикации','api-logs','При первом опубликованном коммите API-вызовов может быть 0; значение уже утекло.'),option('антивирус ПК','antivirus','Законный текстовый API-ключ не обязан быть сигнатурой вредоносной программы.')),
   pickSlot('B',option(controls[good],good,''),Object.entries(controls).map(([k,t])=>option(t,k,k==='hide'?'1 скачанная копия остаётся у атакующего и содержит всё ещё действующий секрет.':k==='rotation'?'Копия останется действующей до следующего отзыва, до 7 суток, вместо немедленного отзыва или TTL 60 минут.':k==='revoke'?'Разовый отзыв не задаёт регулярный предельный срок будущего экземпляра и не является автоматическим TTL.':'TTL не отзывает уже выданный постоянный ключ сейчас и не выполняет требуемую регулярную замену раз в 7 суток.')))
  ],[step('Две разные временные границы','A действует до первой публичной копии. B определяет, когда уже скопированное значение перестанет авторизовывать API-вызов.'),
   step('Трасса времени',state==='scheduled'?'Утечка сразу после замены: осталось не более 7 суток до обязательного отзыва. Выдать новый без отзыва старого недостаточно.':state==='known-leak'?'До отзыва украденный ключ → 1 разрешённый вызов; сразу после отзыва тот же ключ → 0. Ждать 7 суток нельзя.':'Выдан в t=0: в t=59 минут ещё допустим, в t=60 минут истёк. Новый экземпляр не продлевает срок старого.')],
   'secret-lifetime',{state,rotationDays:7,ttlMinutes:60,copiesExist:true});
 });

 attach('B-2026S-17',c=>{
  const id='B-2026S-17',v=variant(c),patterns={
   brute:{rows:Array.from({length:4},(_,i)=>({user:'operator',candidate:'guess'+i,leaked:false})),offline:0},
   stuffing:{rows:Array.from({length:4},(_,i)=>({user:'user'+i,candidate:'leaked'+i,leaked:true})),offline:0},
   offline:{rows:[],offline:4000},
   spray:{rows:Array.from({length:4},(_,i)=>({user:'user'+i,candidate:'oneCommonPassword',leaked:false})),offline:0}
  },order=[['brute','stuffing'],['offline','stuffing'],['spray','brute']][v],series=order.map(k=>patterns[k]),names={brute:'online brute force',stuffing:'credential stuffing',offline:'offline password cracking',spray:'password spraying'};
  const evidence=p=>p.offline?`${p.offline} локальных проверок украденных хешей на отключённом компьютере, запросов серверу 0`:p.rows.map(r=>`${r.user} | ${r.candidate} | ${r.leaked?'подтверждённая утёкшая пара':'кандидат не из утёкшей пары'}`).join('\n');
  return complete(c,id,'Класс по журналу и источнику кандидатов',`На стенде brute force — разные кандидаты одному аккаунту; stuffing — подтверждённые утёкшие пары разных аккаунтов; spraying — один неутёкший кандидат многим аккаунтам; offline — локальные хеши без серверных входов. Реальные пароли не журналируют; candidate — учебная метка.\n${series.map((p,i)=>`Серия ${i+1}:\nusername | candidate | источник\n${evidence(p)}`).join('\n\n')} A — серия 1, B — серия 2.`,undefined,
   order.map((k,i)=>pickSlot('AB'[i],option(names[k],k,''),Object.entries(names).map(([tag,text])=>option(text,tag,`Серия имеет ${series[i].rows.length} серверных событий, ${new Set(series[i].rows.map(r=>r.user)).size} имён, ${new Set(series[i].rows.map(r=>r.candidate)).size} кандидатов и ${series[i].offline} локальных проверок. Эти числа и ${series[i].rows.some(r=>r.leaked)?'подтверждённые утёкшие пары':'отсутствие утёкших пар'} не выполняют определение ${text}.`)))),[
    step('Считаем, не смотрим на IP','Сначала серверные события, затем число имён и кандидатов, затем источник. Пустой журнал сам по себе не доказывает офлайн-взлом: здесь дано локальное вычисление.'),
    ...series.map((p,i)=>step('Серия '+(i+1),`${evidence(p)}\nРазных имён ${new Set(p.rows.map(r=>r.user)).size}, кандидатов ${new Set(p.rows.map(r=>r.candidate)).size}; класс ${names[order[i]]}.`))
   ],'auth-series',{series});
 });

 attach('B-2026S-18',c=>{
  const id='B-2026S-18',groups=['Professors','Researchers','Students'],writers=[[[0,1],[1]],[[1],[0,1]],[[0],[1,2]]][variant(c)],resources=['Proposals','ExperimentalData'];
  const requirements=resources.map((resource,i)=>({resource,readers:groups.slice(),writers:writers[i].map(j=>groups[j])}));
  const rights=requirements.map(req=>groups.map(g=>req.writers.includes(g)?'RW':'R'));
  const slots=rights.map((row,i)=>{
   const show=a=>'('+a.join(', ')+')',options=[option(show(row),row,'')];
   for(let j=0;j<groups.length;j++)for(const permission of ['−','R','RW'])if(permission!==row[j]){
    const candidate=row.slice();candidate[j]=permission;
    options.push(option(show(candidate),candidate,`${groups[j]} для ${resources[i]}: требуется ${row[j]}, но ${permission} ${permission==='−'?'запретит обязательное чтение':permission==='RW'?'разрешит лишнюю запись':'запретит обязательную запись'}.`));
   }
   return slot('AB'[i],...options);
  });
  return complete(c,id,'Минимальные права при разных авторах данных',`Все Professors, Researchers, Students читают оба ресурса. ${requirements.map(req=>`Создавать/изменять ${req.resource} могут ТОЛЬКО ${req.writers.join(' и ')}.`).join(' ')} AdministrativeStaff имеет − для обоих ресурсов. R — только чтение, RW — чтение и запись, − — нет доступа. В фиксированном порядке (Professors, Researchers, Students) заполните A — Proposals, B — ExperimentalData, без лишних прав.`,undefined,slots,[
   step('Разбираем одну ячейку','Если читать нужно и писать нужно → RW. Если читать нужно, писать запрещено → R. Лишняя запись не исправляет задачу, а нарушает минимальность.'),
   ...rights.map((row,i)=>step('Строка '+'AB'[i],requirements[i].writers.join(', ')+' пишут '+resources[i]+': ('+row.join(', ')+'). Проверяем каждую группу отдельно.')),
   step('Трасса запроса','У R чтение разрешено, запись отклонена; у RW обе операции разрешены. Для AdministrativeStaff обе отклонены. Право на один ресурс не переносится на другой.')
  ],'rights',{groups,requirements,admin:['−','−']});
 });

 attach('B-2026S-19',c=>{
  const id='B-2026S-19',v=variant(c,4),users=[{username:'eva',password:'hashEva'},{username:'max',password:'hashMax'}],template="SELECT * FROM users WHERE username = '<name>' AND password = 'wrongHash'";
  const payloads=[
   {input:"eva' -- ",selected:['eva'],reason:'Комментарий убрал пароль: имя eva истинно только для eva.'},
   {input:"eva' AND '3'='4' -- ",selected:[],reason:"'3'='4' ложно: условие имени AND false запрещает обе строки."},
   {input:"ghost' OR '3'='3' -- ",selected:['eva','max'],reason:"ghost отсутствует, но '3'='3' истинно: false OR true пропускает обе строки."},
   {input:"ghost' OR '3'='3' AND '3'='4' -- ",selected:[],reason:'Сначала AND: true AND false = false. Затем false OR false = false.'},
   {input:"ghost' OR ('3'='3' AND '4'='4') -- ",selected:['eva','max'],reason:'В скобках true AND true = true, затем false OR true пропускает обе строки.'}
  ],pairs=[[0,1],[1,3],[2,4],[3,0]][v],selected=pairs.map(i=>payloads[i]),outcomes=selected.map(p=>p.selected.length?'Success':'Fail');
  const possibilities=[['Fail','Fail'],['Fail','Success'],['Success','Fail'],['Success','Success']];
  const good=outcomes.join('|'),vectors=[outcomes,...possibilities.filter(p=>p.join('|')!==good)],show=p=>'A = '+p[0]+'; B = '+p[1];
  return {title:'Два результата точного SQL-запроса',prompt:`Учебная users содержит ровно eva/hashEva и max/hashMax. Шаблон — одна строка SQL; ввод буквально подставляют вместо <name>. -- с пробелом комментирует до конца строки. AND имеет приоритет выше OR; скобки меняют группировку. Success — SELECT вернул хотя бы одну строку, иначе Fail. Заполните таблицу результатов:\nВвод | Хеш | Результат\n${JSON.stringify(selected[0].input)} | wrongHash | ___A___\n${JSON.stringify(selected[1].input)} | wrongHash | ___B___`,code:template,answer:show(outcomes),wrong:vectors.slice(1).map(show),format:'exam',
   steps:[step('Отделяем комментарий','Вставленная кавычка завершает имя. -- скрывает конечную кавычку шаблона и условие password. Но ложная часть перед комментарием всё ещё может запретить вход.'),
    ...selected.map((p,i)=>step('Фильтр '+'AB'[i],p.reason+' Строк SELECT '+p.selected.length+' → '+outcomes[i]+'.',table(['Строка','Попала в SELECT'],users.map(u=>[u.username,p.selected.includes(u.username)])))),
    step('Проверяем каждый другой вариант',vectors.slice(1).map(p=>'«'+show(p)+'» — '+p.flatMap((value,i)=>value===outcomes[i]?[]:['AB'[i]+': '+selected[i].reason+' Строк '+selected[i].selected.length+', поэтому '+outcomes[i]+', не '+value+'.']).join(' ')).join('\n')),
    step('Итог',show(outcomes)+'. 0 строк даёт Fail, 1 или 2 — Success; кавычка и комментарий не гарантируют успех.')],
   audit:{practiceSecurity:{schema:1,origin:id,model:'sql-results',facts:{users,inputs:selected.map(p=>p.input),template},slotLabels:['A','B'],candidates:vectors.map(p=>({text:show(p),values:p}))}}
  };
 });

 attach('B-2026S-20',c=>{
  const id='B-2026S-20',policy=['owner','acl','delegation'][variant(c)];
  const architectures=[
   {name:'OwnerGateway',tokenClient:false,authenticated:true,policy:'owner',description:'токен на сервере; проверяет сессию и user = owner(object); ACL и делегирование не дают дополнительных прав'},
   {name:'RoleGateway',tokenClient:false,authenticated:true,policy:'acl',description:'токен на сервере; проверяет сессию и пару (роль пользователя, действие) в ACL объекта; владение само по себе не даёт права'},
   {name:'DelegationGateway',tokenClient:false,authenticated:true,policy:'delegation',description:'токен на сервере; проверяет сессию и действующее делегирование именно (user, object, action), включая срок; владение/роль сами по себе не дают права'},
   {name:'ClientDirect',tokenClient:true,authenticated:true,policy:'none',description:'общий токен встроен в клиент, HTTPS и скрытые кнопки заменяют серверную проверку объекта'}
  ],rules={owner:'разрешено только владельцу объекта; даже ACL и делегирование постороннему здесь не разрешают действие',acl:'разрешено только если роль и действие есть в ACL именно этого объекта; владелец без подходящей роли тоже получает отказ',delegation:'разрешено только по действующему делегированию user/object/action; истёкшее делегирование, одна роль или одно владение не достаточны'};
  const facts={policy,architectures,requests:[
   {user:'Alice',owner:'Alice',acl:false,delegated:false,expired:false,authenticated:true},
   {user:'Bob',owner:'Alice',acl:true,delegated:false,expired:false,authenticated:true},
   {user:'Cara',owner:'Alice',acl:false,delegated:true,expired:false,authenticated:true},
   {user:'Dan',owner:'Alice',acl:false,delegated:true,expired:true,authenticated:true},
   {user:'Alice',owner:'Alice',acl:true,delegated:true,expired:false,authenticated:false}
  ]};
  const good=architectures.find(a=>a.policy===policy);
  return complete(c,id,'Серверная граница с конкретным правилом полномочий',`Клиент можно обойти. Общий облачный токен никогда не должен попадать в клиент; доверенный сервер обязан проверять сессию, объект, действие и именно правило: ${rules[policy]}. Все каналы HTTPS. ${architectures.map(a=>a.name+': '+a.description+'.').join('\n')}\nЗаполните Architecture A = ___A___, реализующую требования для любого прямого запроса.`,undefined,[
   pickSlot('A',option(good.name,good.name,''),architectures.map(a=>option(a.name,a.name,a.tokenClient?'Общий токен можно извлечь из клиента; скрытая кнопка обходится прямым HTTP-запросом.':a.policy==='owner'?'Владелец без требуемого ACL/делегирования ошибочно получит доступ, а законный невладелец будет отклонён.':a.policy==='acl'?'Посторонний с ролью, но без требуемого владения/делегирования, ошибочно пройдёт; одно ACL не проверяет нужное правило.':'Посторонний с делегированием, но без требуемого владения/ACL, ошибочно пройдёт; право определяется другой политикой.')))
  ],[step('Две независимые границы','Нулевое число общих токенов на клиенте необходимо, но не достаточно. Сервер должен отдельно решать право на конкретный объект и действие.'),
   step('Пробные прямые запросы',`Alice — владелец без ACL/делегирования; Bob — невладелец с ACL; Cara — невладелец с действующим делегированием; Dan — с истёкшим. По требуемой политике проходит только ${policy==='owner'?'Alice':policy==='acl'?'Bob':'Cara'}. Dan и неаутентифицированный запрос всегда отклоняются.`),
   step('Почему нельзя доверять кнопке','Прямой запрос с чужим objectId должен дать те же отказы. Проверка только сессии не означает право на все объекты; иной серверный механизм также не равен заданной бизнес-политике.')],
   'architecture',facts);
 });
})();
