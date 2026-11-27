import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const engineSource = fs.readFileSync(new URL('public/trace-engine.js', root), 'utf8');
const authoredSource = fs.readFileSync(new URL('public/trace-search-sort.js', root), 'utf8');
const context = vm.createContext({structuredClone});
vm.runInContext(engineSource, context, {filename: 'public/trace-engine.js'});
vm.runInContext(authoredSource, context, {filename: 'public/trace-search-sort.js'});
const trace = context.QuestTrace;
const ids = [
  'selection-sort', 'insertion-sort', 'bubble-sort', 'counting-sort', 'palindrome',
  'substring-search', 'second-max', 'array-mode', 'max-subarray-enumeration', 'positive-target-subarray'
];
const plain = x => JSON.parse(JSON.stringify(x));
const format = x => JSON.stringify(x);
const arrays = (alphabet, maxLength) => {
  const result = [[]];
  let level = [[]];
  for (let length = 1; length <= maxLength; length++) {
    level = level.flatMap(prefix => alphabet.map(value => [...prefix, value]));
    result.push(...level);
  }
  return result;
};

// Independent references: native sort, reversal/indexOf, frequency Map,
// and freshly sliced/summed intervals (NOT the trainer's accumulators/windows).
const oracles = {
  'selection-sort': a => [...a].sort((x, y) => x - y),
  'insertion-sort': a => [...a].sort((x, y) => x - y),
  'bubble-sort': a => [...a].sort((x, y) => x - y),
  'counting-sort': a => [...a].sort((x, y) => x - y),
  palindrome: s => s === s.split('').reverse().join(''),
  'substring-search': (s, p) => s.indexOf(p) + 1,
  'second-max': a => [...new Set(a)].sort((x, y) => y - x)[1] ?? null,
  'array-mode': a => {
    if (!a.length) return null;
    const counts = new Map();
    for (const x of a) counts.set(x, (counts.get(x) ?? 0) + 1);
    const max = Math.max(...counts.values());
    return a.find(x => counts.get(x) === max);
  },
  'max-subarray-enumeration': a => {
    if (!a.length) return null;
    const sums = [];
    for (let start = 0; start < a.length; start++) {
      for (let end = start + 1; end <= a.length; end++) {
        sums.push(a.slice(start, end).reduce((sum, x) => sum + x, 0));
      }
    }
    return Math.max(...sums);
  },
  'positive-target-subarray': (a, target) => {
    // Smallest right boundary is the stated tie rule. With positive values
    // there is at most one matching left for any fixed right boundary.
    for (let end = 1; end <= a.length; end++) {
      for (let start = 0; start < end; start++) {
        if (a.slice(start, end).reduce((sum, x) => sum + x, 0) === target) return [start + 1, end];
      }
    }
    return null;
  }
};

const coverage = new Map(ids.map(id => [id, {runs: 0, maxFrames: 0, lines: new Set(), kinds: new Set(), decisions: new Map()}]));
function validate(id, args, authoredIndex) {
  const spec = trace.registry.get(id);
  const inputBefore = format(args);
  const examplesBefore = format(spec.examples);
  const expected = oracles[id](...structuredClone(args));
  const runSpec = authoredIndex === undefined ? {...spec, examples: [{label: 'independent bounded case', args}]} : spec;
  const run = trace.run(runSpec, authoredIndex ?? 0, {limit: 600});
  assert.deepEqual(run.result, expected, id + ': ' + format(args));
  assert.equal(format(args), inputBefore, id + ': caller input mutated');
  assert.equal(format(spec.examples), examplesBefore, id + ': registered examples mutated');
  assert.deepEqual(plain(run.output), [], id + ': no output expected');
  assert(run.frames.length > 0 && run.frames.length <= 600, id + ': bounded frames');
  assert(run.frames.every(frame => frame.stack.length <= 2), id + ': shallow helper calls');
  assert(run.frames.every(frame => typeof frame.why === 'string' && /[а-яё]/i.test(frame.why) && frame.why.length > 20), id + ': Russian teaching on every frame');
  const lines = new Set(run.source.map(line => line.line));
  const stats = coverage.get(id);
  stats.runs++;
  stats.maxFrames = Math.max(stats.maxFrames, run.frames.length);
  for (const frame of run.frames) {
    assert(lines.has(frame.line), id + ': frame is linked to visible source');
    stats.lines.add(frame.line);
    stats.kinds.add(frame.kind);
    if (frame.kind === 'condition' && /^\s*(if|while) \(/.test(run.source.find(line => line.line === frame.line).text)) {
      const outcomes = stats.decisions.get(frame.line) ?? new Set();
      if (frame.why.includes('даёт истину')) outcomes.add(true);
      if (frame.why.includes('даёт ложь')) outcomes.add(false);
      stats.decisions.set(frame.line, outcomes);
    }
    if (frame.kind === 'set') {
      const line = run.source.find(line => line.line === frame.line).text.trim();
      const name = line.split(' ← ')[0].split('[')[0];
      assert.equal(Object.keys(frame.vars).filter(key => format(frame.vars[key]) !== format(frame.before[key])).every(key => key === name), true, id + ': a set changes only its declared target');
    }
  }
  return run;
}

test('register exactly ten separate teaching samples, using real original q.method mappings', () => {
  assert.deepEqual([...trace.registry.keys()], ids);
  const course = JSON.parse(fs.readFileSync(new URL('vendor/data.json', root), 'utf8'));
  const methods = new Set(course.questions.filter(q => q.id.startsWith('B-')).map(q => q.method));
  const allowedOps = new Set(['set', 'if', 'while', 'for', 'call', 'output', 'return']);
  function inspect(nodes, spec) {
    for (const node of nodes) {
      assert(allowedOps.has(node.op), spec.id + ': unsupported op');
      assert.equal(typeof node.text, 'string');
      assert(node.text.length > 5);
      if (['set', 'if', 'while', 'return'].includes(node.op)) assert.equal(typeof node.why, 'function', spec.id + ': authored explanation missing');
      if (['set', 'if', 'while'].includes(node.op)) assert(Array.isArray(node.reads), spec.id + ': declare read variables');
      if (node.op === 'call') {
        assert(Object.hasOwn(spec.functions, node.fn), spec.id + ': helper visible');
        assert.equal(node.args.length, spec.functions[node.fn].params.length);
      }
      if (node.op === 'set' && node.index) assert.equal(typeof node.index, 'function');
      for (const key of ['then', 'else', 'body']) if (node[key]) inspect(node[key], spec);
    }
  }
  for (const spec of trace.registry.values()) {
    assert.equal(spec.methods.length, 1);
    assert.equal(spec.methods[0], spec.id);
    assert(methods.has(spec.methods[0]), spec.id + ': must be an actual Subject B method');
    assert(/Отдельный учебный пример, не точный код/.test(spec.pattern));
    assert(spec.title && spec.pattern.length > 120);
    assert(spec.examples.length >= 3);
    assert.equal(new Set(spec.examples.map(example => format(example.args))).size, spec.examples.length);
    assert(spec.examples.some(example => example.args[0].length === 0), spec.id + ': empty boundary authored');
    for (const fn of Object.values(spec.functions)) {
      assert(Array.isArray(fn.params) && fn.body.length > 0);
      inspect(fn.body, spec);
    }
  }
  assert(!/\b(?:eval|fetch|XMLHttpRequest|localStorage|sessionStorage|indexedDB)\s*\(/.test(authoredSource));
  assert(!/\b(?:import|require)\b|new Function/.test(authoredSource));
});

test('all 49 authored expectations match independent references and execute deterministically', () => {
  let count = 0;
  for (const id of ids) {
    const spec = trace.registry.get(id);
    spec.examples.forEach((example, index) => {
      const expected = oracles[id](...plain(example.args));
      assert.deepEqual(plain(example.expected), expected, id + ': independently checked expectation');
      if (example.expectedOutput) assert.deepEqual(plain(example.expectedOutput), []);
      const first = validate(id, example.args, index);
      const second = trace.run(spec, index, {limit: 600});
      assert.equal(format(first), format(second), id + ': deterministic repeat including frames');
      count++;
    });
  }
  assert.equal(count, 49);
});

test('sorts: exhaustive short inputs and six-item bounds, repeats, negatives, ordered/reversed', () => {
  const cases = arrays([-2, 0, 2], 4);
  cases.push([-3, -2, -1, 0, 1, 2], [6, 5, 4, 3, 2, 1], [1, 1, 1, 1, 1, 1], [2, -1, 2, -1, 0, 0]);
  for (const id of ['selection-sort', 'insertion-sort', 'bubble-sort']) {
    for (const a of cases) validate(id, [a]);
  }
  for (const a of arrays([1, 2, 3, 4], 4)) validate('counting-sort', [a]);
  for (const a of [[4, 3, 2, 1, 4, 1], [4, 4, 4, 4, 4, 4], [1, 1, 1, 1, 1, 1]]) validate('counting-sort', [a]);
});

test('string algorithms: exhaustive overlapping/empty/boundary starts, even/odd pairs, exact case', () => {
  const strings = arrays(['A', 'B'], 5).map(a => a.join(''));
  for (const s of strings) validate('palindrome', [s]);
  for (const s of ['', 'A', 'ABCA', 'aA', 'a a', 'АББА']) validate('palindrome', [s]);
  const texts = arrays(['A', 'B'], 4).map(a => a.join(''));
  const patterns = arrays(['A', 'B'], 3).map(a => a.join(''));
  for (const s of texts) for (const p of patterns) validate('substring-search', [s, p]);
  for (const args of [['AAAAB', 'AAB'], ['ABCDE', 'DE'], ['ABABA', 'ABA'], ['abc', 'A'], ['АБВ', 'БВ']]) validate('substring-search', args);
});

test('records, mode and max interval: exhaustive negative/zero/duplicate/tie inputs', () => {
  const cases = arrays([-1, 0, 1], 4);
  cases.push([-8, -3, -3, -5, -8, -4], [5, 5, 5, 5, 5, 5], [3, 1, 1, 3], [-2, 3, -1, 4, -5, 2]);
  for (const id of ['second-max', 'array-mode', 'max-subarray-enumeration']) {
    for (const a of cases) validate(id, [a]);
  }
});

test('positive windows: exhaustive positive inputs/targets, impossible and singleton sums', () => {
  for (const a of arrays([1, 2, 3], 4)) {
    for (let target = 1; target <= 12; target++) validate('positive-target-subarray', [a, target]);
  }
  for (const a of [[9, 2, 1, 5, 1, 3], [1, 1, 1, 1, 1, 1], [6, 5, 4, 3, 2, 1]]) {
    for (let target = 1; target <= 24; target++) validate('positive-target-subarray', [a, target]);
  }
});

test('visible helpers, paired calls/resumes and early exits are genuine executable traces', () => {
  for (const [id, args, helper] of [
    ['substring-search', ['AAAAB', 'AAB'], 'matchesAt'],
    ['array-mode', [[2, 1, 2]], 'countEqual']
  ]) {
    const run = validate(id, args);
    assert(run.source.some(line => line.text.startsWith('○ ' + helper + '(')));
    const calls = run.frames.filter(frame => frame.kind === 'call');
    const resumes = run.frames.filter(frame => frame.kind === 'resume');
    assert(calls.length > 1);
    assert.equal(calls.length, resumes.length);
    assert(calls.every(frame => frame.stack.length === 1));
    assert(run.frames.some(frame => frame.kind === 'enter' && frame.stack.at(-1).name === helper));
    assert(resumes.every(frame => frame.stack.length === 1 && frame.stack[0].name === 'main'));
  }
  const rejected = validate('palindrome', ['ABCA']);
  assert.equal(rejected.frames.at(-1).kind, 'return');
  assert.equal(rejected.result, false);
  assert.equal(rejected.frames.at(-1).vars.left, 2, 'exit at first mismatch, no later pair checked');
  const ordered = validate('bubble-sort', [[1, 2, 3, 4]]);
  assert.equal(ordered.frames.at(-1).vars.right, 3, 'one no-swap pass terminates before all passes');
  const mode = validate('array-mode', [[3, 1, 1, 3]]);
  assert.equal(mode.result, 3, 'ties keep first input, not smaller number');
});

test('every instruction executes, each authored condition exercises both outcomes, predictions have changing values', () => {
  for (const id of ids) {
    const run = trace.run(trace.registry.get(id));
    const stats = coverage.get(id);
    for (const line of run.source) {
      if (!/^\s*(?:else|endif|endwhile|endfor)$/.test(line.text)) assert(stats.lines.has(line.line), id + ': uncovered source line ' + line.text);
    }
    assert(stats.decisions.size > 0, id + ': condition predictions');
    for (const [line, outcomes] of stats.decisions) assert.equal(outcomes.size, 2, id + ': both condition outcomes on line ' + line);
    assert(stats.kinds.has('set') && stats.kinds.has('return'), id + ': meaningful before/after frames');
    assert(run.frames.some(frame => frame.kind === 'set' && format(frame.vars) !== format(frame.before)), id + ': changed value to predict');
    assert(stats.maxFrames <= 600);
  }
});

test('read-only callbacks and strictly one-based writes: instrument every bounded authored example', () => {
  // Proxy indexed reads to reject accidental negative/out-of-range JS access.
  // Unwrap returned proxies before the engine calls structuredClone.
  const wrappedContext = vm.createContext({structuredClone});
  vm.runInContext(engineSource, wrappedContext);
  vm.runInContext(authoredSource, wrappedContext);
  const wrappedTrace = wrappedContext.QuestTrace;
  function guarded(callback, vars, ...rest) {
    const before = format(vars);
    const unwrap = new WeakMap();
    const guardedVars = Object.fromEntries(Object.entries(vars).map(([name, value]) => {
      if (!Array.isArray(value)) return [name, value];
      const proxy = new Proxy(value, {
        get(array, property, receiver) {
          if (typeof property === 'string' && /^-?\d+$/.test(property)) {
            const index = Number(property);
            assert(index >= 0 && index < array.length, name + ': JS read bounds ' + index);
          }
          return Reflect.get(array, property, receiver);
        },
        set() { assert.fail('callbacks must not mutate arrays'); }
      });
      unwrap.set(proxy, value);
      return [name, proxy];
    }));
    const result = callback(guardedVars, ...rest);
    assert.equal(format(guardedVars), before, 'callback must not secretly assign variables');
    assert.equal(format(vars), before);
    return result !== null && typeof result === 'object' && unwrap.has(result) ? unwrap.get(result) : result;
  }
  function wrap(nodes) {
    for (const node of nodes) {
      for (const key of ['value', 'test', 'from', 'to', 'step']) {
        if (node[key]) {
          const callback = node[key];
          node[key] = vars => guarded(callback, vars);
        }
      }
      if (node.index) {
        const index = node.index;
        node.index = vars => {
          const pos = guarded(index, vars);
          assert(Number.isInteger(pos) && pos >= 1 && pos <= vars[node.name].length, 'one-based write to ' + node.text);
          return pos;
        };
      }
      if (node.args) node.args = node.args.map(callback => vars => guarded(callback, vars));
      if (node.why) {
        const callback = node.why;
        node.why = (vars, other) => guarded(callback, vars, other);
      }
      for (const key of ['then', 'else', 'body']) if (node[key]) wrap(node[key]);
    }
  }
  for (const spec of wrappedTrace.registry.values()) {
    for (const fn of Object.values(spec.functions)) wrap(fn.body);
    spec.examples.forEach((example, index) => {
      assert.deepEqual(wrappedTrace.run(spec, index, {limit: 600}).result, oracles[spec.id](...plain(example.args)));
    });
  }
});

test('coverage summary', t => {
  for (const [id, stats] of coverage) t.diagnostic(id + ': ' + stats.runs + ' oracle-checked runs; maximum ' + stats.maxFrames + '/600 frames');
});
