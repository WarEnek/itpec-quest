import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const sourceFiles = ['integration/lessons-business.js', 'integration/lessons-software.js'];
const overlay = 'integration/lessons-zz-practice-a-business-software.js';
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const realm = vm.createContext({});
for (const file of ['vendor/concepts.js', 'vendor/challenges.js', 'integration/answer-order.js', 'integration/lessons.js']) {
  vm.runInContext(read(file), realm, {filename: file});
}
const {QuestLessons: L, ChallengeKit: K} = realm;
const scopes = [];
for (const file of sourceFiles) {
  const before = new Set(L.entries.keys());
  vm.runInContext(read(file), realm, {filename: file});
  scopes.push([...L.entries.keys()].filter(id => !before.has(id)));
}
const ids = scopes.flat();
const original = new Map(ids.map(id => {
  const e = L.entries.get(id);
  return [id, {generate: e.generate, solution: e.solution, guide: e.guide, keys: Object.keys(e)}];
}));
vm.runInContext(read(overlay), realm, {filename: overlay});
L.install();
const questions = JSON.parse(read('vendor/data.json')).questions.filter(q => ids.includes(q.id));
const byId = new Map(questions.map(q => [q.id, q]));
const roles = ['method', 'transfer', 'proof'];
const seeds = Array.from({length: 24}, (_, i) => Math.imul(i + 1, 2654435761) >>> 0 || 1);
const key = value => String(value).normalize('NFKC').replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/(\d),(?=\d)/g, '$1.');
const plain = value => JSON.parse(JSON.stringify(value));
function ctx(seed, role, q) {
  const r = K.rng(Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0 || 1);
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  return {seed, role, q, r, int, pick: a => a[int(0, a.length - 1)]};
}
const raw = (id, seed, role) => L.entries.get(id).practiceGenerate(ctx(seed, role, byId.get(id)));
const number = value => Number(String(value).replace(',', '.').match(/^-?[\d.]+/)[0]);
function verifyNumber(t, expected) {
  const matches = [t.answer, ...t.wrong].filter(v => Math.abs(number(v) - expected) < 1e-7);
  assert.equal(matches.length, 1, t.title + ' has exactly one numerically valid choice');
  assert(Math.abs(number(t.answer) - expected) < 1e-7, t.prompt);
}

// Independent scenario decisions: regexes encode the relevant facts, in the
// semantic order of the alternatives. No audit.correctIndex is used to decide.
const scenarios = {
  'A-2024S-46': [/только прежние ошибки/, /ошибочно помечены/, /которыми его обучали/],
  'A-2024S-49': [/только владельцев/, /низкие затраты/, /необычную точность/],
  'A-2024S-51': [/Оператор набирает/, /короткий текст/, /почтовые адреса/],
  'A-2024S-53': [/только в памяти/, /не содержат номера/, /не принимают команды/],
  'A-2024S-55': [/без оплаты от компаний/, /от имени конструкторского/, /от имени отдела продаж/],
  'A-2024A-46': [/платёжная система принимает/, /их поля и связи/, /операционные системы/, /обязанности продавца/],
  'A-2024A-50': [/рискованный прототип/, /Уважаемый врач/, /массовое распространение только/],
  'A-2024A-51': [/не зная о неразрешённой/, /никто не назначен/, /нет записи ремонта/],
  'A-2024A-53': [/взаимоисключающие записи/, /только центральный сервер/, /не содержат никаких/],
  'A-2025S-3': [/ошибочно подписаны/, /на тёмных снимках/, /уже входили в обучение/],
  'A-2025S-46': [/Почти весь IT-бюджет/, /требования закона/, /не даёт нового эффекта/],
  'A-2025S-50': [/только появился/, /Спрос быстро увеличивается/, /Объём продаж стабилизировался/, /продажи прежней модели сокращаются/],
  'A-2025S-52': [/склад забит редкими/, /получает только вчерашние/, /склад закрыт/],
  'A-2025S-53': [/новый класс загрязнений/, /Новая сборочная линия/, /новую партнёрскую кампанию/],
  'A-2025A-40': [/B P2 в модеме/, /медицинском сканере/, /P3 в договор не/],
  'A-2025A-48': [/формирует результат/, /сохраняются между запросами/, /стрелка от читателя/, /Читатель отправляет запрос извне/],
  'A-2025A-49': [/разные начальные|от оплаты/, /причины не исследовали/, /переняла подход/],
  'A-2025A-50': [/месяц остаётся без ответа/, /другого размера/, /хочет узнать, сохраняются/],
  'A-2025A-51': [/производство планирует прежние/, /прежний остаток/, /Финансы не видят/],
  'A-2025A-55': [/После выходных/, /право собственности перешло/, /прокатный бизнес/],
  'A-2025A-57': [/онлайн-продажам/, /три одинаковые системы/, /не измеряли/],
  'A-2026S-46': [/заново распределена ответственность/, /бумажные формы/, /на минуту/],
  'A-2026S-47': [/поставка остановлена/, /типовой расчёт/, /не содержит количества/],
  'A-2026S-50': [/предусматривает royalties/, /полностью принадлежит сети/, /не даёт бизнес-систему/],
  'A-2026S-53': [/солнечная генерация избыточна/, /Дополнительных источников сейчас нет/, /одна линия близка/],
  'A-2026S-55': [/подписали как знаки/, /почти все машины видны/, /того же видеоролика/],
  'A-2026S-60': [/Тендер требует источник/, /британское национальное/, /американская национальная/, /любой такой документ тождествен/],
  'A-2024A-34': [/один заказ бывает/, /маршрут работы/, /экран вызывает/, /их поля и связь/],
  'A-2024A-47': [/единицы контракта не согласованы/, /выпуск до подтверждения/, /Два процесса отдельно/],
  'A-2025S-35': [/Circle является видом/, /Teacher знает/, /Order владеет/, /лишь как параметр/],
  'A-2025S-47': [/цели доступны/, /кто первым вызывает/, /поток действий/, /события перехода/],
  'A-2025A-7': [/render\(int\) с тем же/, /добавляет render\(string\)/, /вообще не объявляет/, /начальной установки полей/],
  'A-2025A-34': [/основной актор выбора/, /внешнего системного актора/, /основной актор запуска/],
  'A-2026S-35': [/актор сценария поиска/, /актор подтверждения выдачи/, /платёжный сервис/],
  'A-2025S-39': [/Проектных диаграмм нет/, /создаёт по ней исходные/, /затем добавили поле/],
  'A-2024A-39': [/план ближайшего дня/, /заинтересованные лица изучают/, /способа совместной работы/, /Перед новым спринтом/],
  'A-2024A-40': [/управляет клавиатурой/, /замечает пропущенный/, /весь день только/],
  'A-2024A-48': [/возможности версии 4/, /не запускали/, /склеиванием непроверенного/],
  'A-2025S-36': [/Программа не запускалась/, /наблюдают исключение/, /тысячу запросов/],
  'A-2025S-40': [/Последний день/, /один выбранный пункт/, /проверки Definition of Done/],
  'A-2025A-35': [/кто проверяет допустимость/, /формат сообщения/, /долговременное сохранение/],
  'A-2025A-37': [/обязательную скидку/, /обрывается до подтверждения/, /кассиру доступ запрещён/],
  'A-2025A-39': [/обратном порядке/, /молча заменяется/, /отправляются два/, /сохранены ответы, ошибки/],
  'A-2026S-38': [/новую ОС/, /старую ошибку/, /новую функцию/, /вероятных будущих/],
  'A-2026S-39': [/важнее запланированного/, /полгода работы/, /полезность не проверена|не знает, решает/],
  'A-2026S-40': [/общие документированные/, /количественно управляют/, /распространяют подтверждённое/],
  'A-2024A-41': [/только общий пункт/, /включён и в ветвь/, /только полосы/],
  'A-2024A-42': [/без согласования добавила/, /заказчик утвердил/, /результат не изменился/],
  'A-2025S-42': [/тысячах строк/, /36 человеко-месяцев/, /8 месяцев/],
  'A-2026S-41': [/только сделать удобную/, /просит новый экспорт/, /Разработка согласованных функций завершена/],
  'A-2024S-12': [/ещё не измерили/, /ещё неизвестны/, /Конфигурацию пока не предложили/, /уже предложено число/],
  'A-2026S-13': [/измерений никогда/, /ещё не спрашивали/, /самой конфигурации пока нет/, /без проверки нагрузки/],
  'A-2024S-43': [/кому нужна новая/, /проектируют её процессы/, /готовят выпуск/, /ежедневно выполняет/],
  'A-2024S-44': [/Записи обращения ещё нет/, /точно совпадают/, /симптомы и условия другие/, /снова работает/],
  'A-2024S-48': [/не выбрал решение/, /Требования и объект закупки/, /уже получены/],
  'A-2024A-43': [/быстро ответить/, /почти всегда/, /восстановление ноутбуков/],
  'A-2025S-45': [/все сотрудники/, /публичный обменник/, /не сохраняют записи/],
  'A-2025A-44': [/I2 — независимым/, /Новый I4/, /проблема закрыта/],
  'A-2025A-45': [/только программисты/, /не приняли решения/, /нет протокола/],
  'A-2026S-48': [/ещё не знает/, /варианты исполнения ещё не/, /Ответы на RFP получены/, /победитель выбран/]
};

test('exact runtime scope: 48 business + 64 software A entries, only optional property added', () => {
  assert.deepEqual(scopes.map(s => s.length), [48, 64]);
  assert.equal(ids.length, 112);
  assert.equal(new Set(ids).size, 112);
  assert.equal(Object.keys(scenarios).length, 60);
  for (const id of ids) {
    const e = L.entries.get(id), old = original.get(id);
    assert(id.startsWith('A-'));
    assert.equal(e.generate, old.generate, id);
    assert.equal(e.solution, old.solution, id);
    assert.equal(e.guide, old.guide, id);
    assert.deepEqual(Object.keys(e).sort(), [...old.keys, 'practiceGenerate'].sort(), id);
  }
  assert.equal(L.entries.size, 112);
});

test('112 × 24 realistic hashed seeds × 3 roles: deterministic, diverse, grounded and unique', () => {
  for (const id of ids) for (const role of roles) {
    const answers = new Set();
    for (const seed of seeds) {
      const t = raw(id, seed, role);
      assert.deepEqual(plain(t), plain(raw(id, seed, role)), id + ' deterministic');
      assert(t.title && t.prompt.length > 35, id);
      const preservedNumeric = ['A-2024A-60', 'A-2025S-51', 'A-2025A-46'].includes(id);
      assert(t.steps.length >= (preservedNumeric ? 2 : 3), id);
      for (const s of t.steps) assert(s.title && s.text.trim().length > 12, id);
      const options = [t.answer, ...t.wrong].map(key);
      assert.equal(new Set(options).size, options.length, id + ' duplicate/equivalent choices');
      assert(options.length >= 3, id);
      if (scenarios[id]) {
        assert(options.length >= 4, id + ' conceptual choice count');
        assert(!t.prompt.includes(t.answer), id + ' answer leaked in prompt');
        const decisions = scenarios[id].map((pattern, i) => pattern.test(t.prompt) ? i : -1).filter(i => i >= 0);
        assert.equal(decisions.length, 1, id + ' ambiguous scenario oracle: ' + t.prompt);
        const correctIndex = decisions[0];
        assert.equal(t.audit.correctIndex, correctIndex, id + ' independent facts disagree');
        // The wrong alternatives correspond to different facts/rules and must
        // not also be applicable to this particular scenario.
        for (let i = 0; i < scenarios[id].length; i++) if (i !== correctIndex) {
          assert(!scenarios[id][i].test(t.prompt), id + ' wrong decision also applicable');
        }
        assert(t.steps.some(s => s.text.includes(t.answer)), id + ' missing worked conclusion');
      }
      assert(!/Восстанови число|\[\s*\?\s*\]/.test(t.prompt), id + ' masked task');
      answers.add(key(t.answer));
    }
    assert(answers.size >= 3, id + ' ' + role + ' needs at least three outcomes');
  }
});

test('new calculated overlays: independent arithmetic rejects every wrong choice', () => {
  for (const id of ['A-2025S-55', 'A-2025A-59', 'A-2025A-60', 'A-2026S-49', 'A-2026S-57', 'A-2024S-35', 'A-2024S-36', 'A-2026S-45']) {
    for (const seed of seeds) for (const role of roles) {
      const t = raw(id, seed, role), a = t.audit;
      if (a.kind === 'affiliate') verifyNumber(t, a.sales * a.price * a.rate / 100);
      if (a.kind === 'balance') verifyNumber(t, a.mode === 0 ? a.assets - a.debt : a.mode === 1 ? a.debt + a.equity : a.assets - a.equity);
      if (a.kind === 'shrink-wrap') {
        const dates = [...t.prompt.matchAll(/— (\d+)-го/g)].map(m => +m[1]);
        assert.equal(t.answer, dates[2] + '-го числа');
        assert.equal([t.answer, ...t.wrong].filter(v => v === dates[2] + '-го числа').length, 1);
        assert(dates.every((n, i) => i === 0 || n > dates[i - 1]));
      }
      if (a.kind === 'synergy') verifyNumber(t, a.together - a.a - a.b);
      if (a.kind === 'work-sharing') verifyNumber(t, a.people * a.hours / a.perPerson);
      if (a.kind === 'instances') verifyNumber(t, a.mode === 0 ? a.start + a.delta : a.mode === 1 ? a.other : 2);
      if (a.kind === 'dispatch') verifyNumber(t, a.mode === 0 ? a.amount : a.mode === 1 ? a.amount + a.add : 2 * a.amount);
      if (a.kind === 'availability') {
        const down = a.first + a.second;
        verifyNumber(t, a.mode === 0 ? down : a.mode === 1 ? (a.period - down) / a.period * 100 : Math.max(0, down - a.limit));
      }
    }
  }
});

test('reused numerical tasks preserve all non-choice output and independently satisfy equations', () => {
  const numericIds = ['A-2024A-60', 'A-2025S-51', 'A-2025A-46', 'A-2024S-37', 'A-2025S-37', 'A-2024S-41', 'A-2024S-42', 'A-2025S-41', 'A-2025A-38', 'A-2025A-41', 'A-2025A-42', 'A-2026S-42', 'A-2026S-44'];
  for (const id of numericIds) for (const seed of seeds) for (const role of roles) {
    const t = raw(id, seed, role), old = original.get(id).generate(ctx(seed, role, byId.get(id)));
    const withoutWrong = value => {const copy = plain(value); delete copy.wrong; return copy;};
    assert.deepEqual(withoutWrong(t), withoutWrong(old), id + ' legacy output preserved');
    const p = t.prompt;
    if (id === 'A-2024A-60') {
      const n = [...p.matchAll(/\d+/g)].map(m => +m[0]);
      verifyNumber(t, role === 'method' ? n[0] - n[1] : role === 'transfer' ? Math.max(0, n[1] + n[2] - n[0]) : n[0] - n[1] + n[2]);
    }
    if (id === 'A-2025S-51') {
      const n = [...p.matchAll(/\d+/g)].map(m => +m[0]);
      verifyNumber(t, role === 'method' ? n[0] * (1 + n[1] / 100) : role === 'transfer' ? (n[0] + n[1]) * (1 + n[2] / 100) : n[0] + n[1] + n[2]);
    }
    if (id === 'A-2025A-46') {
      const years = +p.match(/служит (\d+) лет/)[1], initial = +p.match(/стоит (\d+) тыс/)[1];
      const operating = +p.match(/эксплуатация — (\d+) тыс/)[1], benefit = +p.match(/выгода — (\d+) тыс/)[1];
      const training = +(p.match(/(\d+) тыс\. руб\. за обучение/)?.[1] || 0), salvage = +(p.match(/продают за (\d+) тыс/)?.[1] || 0);
      verifyNumber(t, years * (benefit - operating) + salvage - initial - training);
    }
    if (id === 'A-2024S-37') {
      const [, low, lop, hop, high] = p.match(/(\d+)([<≤])x([<≤])(\d+)/);
      const lo = +low + (lop === '<' ? 1 : 0), hi = +high - (hop === '<' ? 1 : 0);
      const expected = [lo - 1, lo, hi, hi + 1].join('; ');
      assert.equal(t.answer, expected);
      assert.equal([t.answer, ...t.wrong].filter(v => v === expected).length, 1);
    }
    if (id === 'A-2025S-37') {
      const [, threshold, equal] = p.match(/A>(\d+)\) OR \(B=(\d+)/);
      const pairs = text => [...text.matchAll(/A=(\d+), B=(\d+)/g)].map(m => (+m[1] > +threshold ? 'T' : 'F') + (+m[2] === +equal ? 'T' : 'F'));
      const existing = pairs(p);
      const valid = choice => new Set([...existing, ...pairs(choice)]).size === 4;
      assert(valid(t.answer)); assert(t.wrong.every(v => !valid(v)));
    }
    if (id === 'A-2024S-41') {
      const d = Object.fromEntries([...p.matchAll(/([A-H])=(\d+)/g)].map(m => [m[1], +m[2]]));
      const delay = +p.match(/на (\d+) дней/)[1];
      const finish = b => Math.max(Math.max(d.A + b, d.C) + d.F, Math.max(d.C + d.D, Math.max(d.A + b, d.C) + d.E) + d.G) + d.H;
      verifyNumber(t, finish(d.B + delay) - finish(d.B));
    }
    if (id === 'A-2024S-42') {
      const [, budget, months] = p.match(/Бюджет проекта (\d+) долларов равномерно распределён по (\d+)/);
      const elapsed = +p.match(/Прошло (\d+)/)[1], ac = number(p.match(/AC=([\d,]+)/)[1]);
      verifyNumber(t, Number((+budget / +months * elapsed / ac).toFixed(3)));
    }
    if (id === 'A-2025S-41') {
      const [, a, b] = p.match(/A — (\d+), B — (\d+)/), fraction = +p.match(/B выполнен на (\d+)%/)[1] / 100;
      verifyNumber(t, +a + +b * fraction);
    }
    if (id === 'A-2025A-38') {
      const size = +p.match(/программы (\d+)/)[1], rate = number(p.match(/ожидается ([\d,]+)/)[1]);
      const percentages = [...p.matchAll(/([\d,]+)%/g)].map(m => number(m[1]) / 100);
      const cost = +p.match(/крупного стоит (\d+)/)[1];
      verifyNumber(t, size * rate * percentages[0] * percentages[1] * cost);
    }
    if (id === 'A-2025A-41') {
      const d = Object.fromEntries([...p.matchAll(/([A-H]):\d→\d=(\d+)/g)].map(m => [m[1], +m[2]]));
      const pathLength = s => s.split(' → ').reduce((sum, k) => sum + d[k], 0);
      const paths = ['A → D → E → H', 'A → C → E → H', 'A → C → F → G', 'B → E → H', 'B → F → G'];
      const max = Math.max(...paths.map(pathLength));
      assert.equal(paths.filter(s => pathLength(s) === max).length, 1);
      assert.equal(pathLength(t.answer), max);
      assert(t.wrong.every(s => pathLength(s) < max));
    }
    if (id === 'A-2025A-42') {
      const n = [...p.matchAll(/\d+/g)].map(m => +m[0]);
      verifyNumber(t, (n[0] + 4 * n[1] + n[2]) / 6);
    }
    if (id === 'A-2026S-42') {
      const n = [...p.matchAll(/\d+/g)].map(m => +m[0]);
      verifyNumber(t, (n[0] / n[1] + n[2]) * (1 + n[3] / 100));
    }
    if (id === 'A-2026S-44') {
      const [, a, b, c] = p.match(/занимало (\d+), (\d+), (\d+)/), ahead = +p.match(/через (\d+) месяца/)[1];
      assert.equal(+b - +a, +c - +b);
      verifyNumber(t, +c + ahead * (+b - +a));
    }
  }
});

test('focused core route: method/transfer/proof have different normalized answers and only own steps', () => {
  for (const q of questions) for (const seed of seeds) {
    const method = K.evidence(q, K.rng(seed + 37), 'practice');
    const transfer = K.transfer(q, {questions}, seed, '', 'practice');
    const tasks = [method, transfer, transfer.proof];
    assert.equal(new Set(tasks.map(t => key(t.choices.find(c => c.correct).text))).size, 3, q.id);
    assert.equal(new Set(tasks.map(t => t.signature)).size, 3, q.id);
    for (const t of tasks) {
      assert.equal(t.origin, q.id);
      assert.equal(t.choices.filter(c => c.correct).length, 1);
      assert.equal(t.guide, null, q.id + ' old guide must not prescribe practice answer');
      const authored = raw(q.id, t.seed, t.role);
      assert.deepEqual(plain(t.steps), plain(authored.steps), q.id + ' only authored current-task steps');
    }
  }
});
