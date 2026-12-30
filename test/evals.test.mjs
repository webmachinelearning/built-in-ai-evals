/*!
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { callJudge, filterModes, formatPrompt, judgeTasks, labelRuns, report, verdict } from '../eval.mjs';
import { diversity, isLoop, matchesFields, matchesSchema, runChecks } from '../metrics.js';
import { run, toPrompt } from '../runner.js';

const cases = (await readFile(new URL('../data/prompts.jsonl', import.meta.url), 'utf8'))
  .split('\n').filter(Boolean).map((l) => JSON.parse(l));

test('data/prompts.jsonl cases follow data/README.md', () => {
  const checkNames = ['json', 'fields', 'equals', 'includes', 'excludes', 'maxWords', 'maxLength', 'bullets', 'lines', 'noPreamble'];
  assert.equal(new Set(cases.map((c) => c.id)).size, cases.length);
  for (const c of cases) {
    assert.ok(c.category && c.purpose && (c.prompt || c.messages) && Object.keys(c.checks ?? {}).length, c.id);
    assert.deepEqual(Object.keys(c.checks).filter((k) => !checkNames.includes(k)), [], c.id);
    assert.ok((c.languages ?? ['en']).every((l) => /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(l)), c.id);
    if (c.regex) new RegExp(c.regex, 'u');
    if (c.messages) assert.notEqual(toPrompt(c).input[0].role, 'system', c.id);
    if (c.checks.maxWords) assert.ok(!(c.languages ?? []).some((l) => ['ja', 'zh', 'th'].includes(l.split('-')[0])), c.id);
  }
});

test('runChecks validates constraints, fields, and prefixed replies', () => {
  const c = { schema: { type: 'object', required: ['n'], properties: { n: { type: 'integer', minimum: 1 } },
    additionalProperties: false }, checks: { fields: { n: 2 }, maxWords: 3 } };
  assert.deepEqual(runChecks(c, '{"n": 2}'), { schema: true, fields: true, maxWords: true });
  assert.deepEqual(runChecks(c, '{"n": 2.5}'), { schema: false, fields: false, maxWords: true });
  assert.equal(runChecks(c, 'nope').schema, false);
  assert.equal(matchesSchema(null, { type: ['string', 'null'] }), true);
  assert.equal(matchesSchema(['a', 'b', 'c'], { type: 'array', maxItems: 2 }), false);
  assert.equal(matchesFields({ city: 'Accra', items: [{ q: 1 }, { q: 2 }] }, { city: 'accra', items: [{ q: 2 }] }), true);
  assert.equal(matchesFields({ name: null }, { name: null }), true);
  const prefixed = { messages: [{ role: 'user', content: 'u' }, { role: 'assistant', content: '["a", ', prefix: true }],
    schema: { type: 'array', minItems: 3, maxItems: 3 }, checks: { json: { type: 'array', minItems: 3, maxItems: 3 } } };
  assert.deepEqual(runChecks(prefixed, '"b", "c"]'), { schema: false, json: true });
  assert.equal(runChecks({ ...prefixed, schema: { type: 'string' } }, '"b"').schema, true);
  assert.equal(runChecks({ checks: { includes: ['10時', 'café'] } }, '１０時にcafe\u0301').includes, true);
  const order = cases.find((x) => x.id === 'json-03');
  const orderOk = (items) => Object.values(runChecks(order, JSON.stringify({ pickupName: null, items }))).every(Boolean);
  assert.equal(orderOk([{ name: 'OAT FLAT WHITES', quantity: 2 }, { name: 'CARDAMOM BUN', quantity: 1 }]), true);
  assert.equal(orderOk([{ name: 'cardamom bun', quantity: 1 }, { name: 'oat flat white', quantity: 2 }]), true);
  assert.equal(orderOk([{ name: 'oat flat white', quantity: 1 }, { name: 'cardamom bun', quantity: 2 }]), false);
  assert.equal(orderOk([{ name: 'oat fLaT wHiTe', quantity: 2 }, { name: 'cArDaMoM bun', quantity: 1 }]), false);
  assert.equal(runChecks(order, JSON.stringify({ pickupName: null, items: [{ name: 'flat white' }, { name: 'cardamom' }] })).json, false);
  const k = { regex: '^(yes|no)$', checks: { equals: 'yes', bullets: 2, lines: 1, noPreamble: true, maxLength: 3 } };
  assert.deepEqual(runChecks(k, 'yes'), { regex: true, equals: true, bullets: false, lines: true, noPreamble: true, maxLength: true });
  assert.equal(runChecks(k, 'Sure, yes').noPreamble, false);
  assert.equal(runChecks(k, 'Here’s the answer: yes').noPreamble, false);
  assert.equal(runChecks(k, 'Hi everyone! yes').noPreamble, true);
  assert.equal(runChecks({ checks: { includes: ['7:00 AM'], excludes: ['a  b'] } }, 'Reopens 7:00\u202fAM a b').includes, true);
  assert.equal(runChecks({ checks: { excludes: ['a  b'] } }, 'a  b').excludes, false);
  assert.equal(runChecks({ checks: { maxLength: 5 } }, '会議は十時').maxLength, true);
});

test('isLoop and diversity separate predictable from creative output', () => {
  assert.equal(isLoop('the cat sat down '.repeat(5)), true);
  assert.equal(isLoop('写真を保存することができます。'.repeat(4)), true);
  assert.equal(isLoop('A short, varied sentence.'), false);
  assert.equal(isLoop('写真を保存することができます。友達と共有することができます。アルバムを作成することができます。設定を変更することができます。'), false);
  assert.equal(isLoop('您可以在设置中更改语言。您可以在设置中关闭通知。您可以在设置中管理账户。您可以在设置中查看隐私。'), false);
  assert.deepEqual(diversity(['same', 'same', 'same']), { unique: 1 / 3, jaccard: 0, distinct2: null });
  assert.deepEqual(diversity(['red fox runs', 'blue whale swims']), { unique: 1, jaccard: 1, distinct2: 1 });
  assert.equal(diversity(['会議は十時からです', '会議は十時からです。']).jaccard, 0);
  const ja = diversity(['会議は十時からです', '十時から会議です']);
  assert.ok(ja.jaccard > 0 && ja.jaccard < 1 && ja.distinct2 !== null);
});

test('toPrompt moves system and earlier turns into initialPrompts', () => {
  const { initialPrompts, input } = toPrompt({ messages: [
    { role: 'system', content: 's' }, { role: 'user', content: 'u1' }, { role: 'assistant', content: 'a1' },
    { role: 'user', content: 'u2' }, { role: 'assistant', content: '["red", ', prefix: true }] });
  assert.deepEqual(initialPrompts.map((m) => m.content), ['s', 'u1', 'a1']);
  assert.deepEqual(input.map((m) => m.content), ['u2', '["red", ']);
});

test('run() records unsupported languages apart from errors, and stops runaway output', async () => {
  const seen = [];
  class FakeModel {
    static async availability({ expectedInputs }) {
      const lang = expectedInputs?.[0].languages[0];
      if (lang === 'fr') throw new DOMException('bad opt', 'InvalidStateError');
      return lang === 'ja' ? 'unavailable' : 'available';
    }
    static async create(o) { return new FakeModel(o.samplingMode); }
    constructor(mode) { this.samplingMode = mode; }
    async *promptStreaming(input, { responseConstraint }) {
      if (input === 'fail') throw new DOMException('broken', 'UnknownError');
      seen.push(responseConstraint);
      if (input === 'empty') { yield ''; return; }
      if (input === 'loop') for (;;) yield 'no ';
      yield ''; yield 'ye'; yield 's';
    }
    destroy() {}
  }
  const base = { category: 'deterministic', regex: '^(yes|no)$' };
  const { responses } = await run({ LanguageModel: FakeModel, modes: ['most-predictable'], reps: 1,
    cases: [{ ...base, id: 'en', prompt: 'Yes?' }, { ...base, id: 'ja', prompt: 'はい?', languages: ['ja'] },
      { ...base, id: 'fr', prompt: 'Oui?', languages: ['fr'] }, { ...base, id: 'x', prompt: 'fail' },
      { ...base, id: 'loop', prompt: 'loop' }, { ...base, id: 'empty', prompt: 'empty' }] });
  assert.deepEqual(responses.map((r) => [r.output?.length > 3 ? 'long' : r.output, !!r.unsupported, r.error?.split(':')[0] ?? null, !!r.truncated]),
    [['yes', false, null, false], [null, true, 'availability() is "unavailable" for these options', false],
      [null, false, 'InvalidStateError', false], [null, false, 'UnknownError', false], ['long', false, null, true], ['', false, null, false]]);
  assert.equal(responses[0].resolvedMode, 'most-predictable');
  assert.equal(typeof responses[0].ttftMs, 'number');
  assert.equal(responses[5].ttftMs, undefined);
  assert.ok(seen[0] instanceof RegExp);
  const ac = new AbortController();
  const partialAvail = {};
  class StopModel extends FakeModel {
    static async create(o) { return new StopModel(o.samplingMode); }
    async *promptStreaming() { ac.abort(); throw new DOMException('aborted', 'AbortError'); }
  }
  await assert.rejects(run({ LanguageModel: StopModel, modes: ['balanced'], reps: 1, cases: [{ ...base, id: 'en', prompt: 'Hi' }],
    signal: ac.signal, availability: partialAvail }));
  assert.equal(partialAvail.balanced, 'available');
});

test('report separates session creation and first text even when a stream is empty or a repetition is missing', async (t) => {
  const c = { id: 'x', category: 'deterministic', prompt: 'Yes?' };
  const timings = [[500, 800], [30, null], [10, 20]];
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const LanguageModel = {
    async availability() { return 'available'; },
    async create() {
      const [create, first] = timings.shift();
      now += create;
      return {
        async *promptStreaming() {
          yield '';
          if (first !== null) { now += first; yield 'yes'; }
        },
        destroy() {},
      };
    },
  };
  const { responses } = await run({ LanguageModel, cases: [c], modes: ['balanced'], reps: 3 });
  const row = (rs) => report([{ label: 'A', bundle: { env: {}, cases: [c], responses: rs } }])
    .split('\n').find((line) => line.startsWith('| A | x | balanced |'));
  assert.equal(row(responses), '| A | x | balanced | 500 | 800 | 30 | 20 |');
  assert.equal(row(responses.slice(0, 2)), '| A | x | balanced | 500 | 800 | 30 | - |');
  assert.equal(row(responses.slice(1)), '| A | x | balanced | - | - | 30 | 20 |');
});

test('report groups latency by bundle, case and mode without promoting later repetitions', () => {
  const cases = ['x', 'y'].map((id) => ({ id, category: 'deterministic', prompt: 'Yes?' }));
  const r = (rep, createMs, ttftMs) => ({ caseId: 'x', samplingMode: 'balanced', rep, createMs, ttftMs, output: 'yes' });
  const runs = [{ label: 'A', bundle: { env: {}, cases, responses: [
    { ...r(1, 100, 200), output: null, error: 'stream failed' }, r(2, 0, 0),
    // Older runners could record a time for an empty chunk.
    { ...r(1, 40, 10), caseId: 'y', output: '' }, { ...r(3, 4, 5), caseId: 'y' },
    { ...r(1, 6, 7), samplingMode: 'creative' },
  ] } }, { label: 'B', bundle: { env: {}, cases, responses: [
    r(3, 8, 11), r(1, 90, 120), r(2, 6, 13), r(4, 10, 12), { ...r(5, 999, 999), unsupported: true, output: null },
  ] } }];
  const md = report(runs);
  assert.match(md, /\| Run \| Case \| Mode \| Rep 1 create ms \| Rep 1 TTFT ms \| Repeat create ms \| Repeat TTFT ms \|/);
  assert.match(md, /\| A \| x \| balanced \| - \| - \| 0 \| 0 \|/);
  assert.match(md, /\| A \| y \| balanced \| 40 \| - \| 4 \| 5 \|/);
  assert.match(md, /\| A \| x \| creative \| 6 \| 7 \| - \| - \|/);
  assert.match(md, /\| B \| x \| balanced \| 90 \| 120 \| 8 \| 12 \|/);
  assert.doesNotMatch(report(filterModes(runs, ['creative'])), /\| balanced \|/);
});

test('report, judge tasks, and verdicts', async () => {
  const c = { id: 'x', category: 'creative', prompt: 'Name a color.', checks: { maxWords: 3 } };
  const env = { samplingModeSupported: true, browsers: [{ brand: 'Google Chrome', version: '161' }] };
  const r = (rep, output) => ({ caseId: 'x', samplingMode: 'balanced', rep, output, ttftMs: 10 });
  const runs = [{ label: 'A', bundle: { env, cases: [c], responses: [r(1, 'red'), r(2, 'blue')] } },
    { label: 'B', bundle: { env, cases: [c], responses: [r(1, 'red red red red red'), { ...r(2, null), unsupported: true }] } }];
  const tasks = judgeTasks(runs, { quality: '{{response}}', creativity: '{{response}}', pairwise: '{{a}}/{{b}}' });
  assert.deepEqual(tasks.map((t) => [t.run, t.rep, t.rubric ?? 'ab']), [['A', 1, 'quality'], ['A', 1, 'creativity'],
    ['A', 2, 'quality'], ['A', 2, 'creativity'], ['B', 1, 'quality'], ['B', 1, 'creativity'], [undefined, 1, 'ab']]);
  assert.ok(tasks.every((t) => /^[0-9a-f]{12}$/.test(t.id)) && new Set(tasks.map((t) => t.id)).size === tasks.length);
  const verdicts = [verdict(tasks[0], { score: 4 }), verdict(tasks[6], { winner: 'A' })];
  assert.equal(verdicts[1].winner, 'a');
  const md = report(runs, verdicts, 'judge-x');
  assert.match(md, /\| A \| Google Chrome 161 \| supported \| 2 \| 0 \| 0 \| 100% \| 0% \| 10 \| 4\.00 \|/);
  assert.match(md, /\| B \| Google Chrome 161 \| supported \| 2 \| 0 \| 1 \| 0% \| 0% \| 10 \| - \|/);
  assert.match(md, /\| A \| creative \| 0 \| 100% \| 100% \| 0% \|/);
  assert.match(md, /\| A \| balanced \| 100% \| 1 \| 100% \| - \| 1\.00 \| 0% \| 10 \|/);
  assert.match(md, /0 of 1 cases pass[^]*\| x \| creative \| 100% \| 0% \|/);
  assert.match(md, /## Failures[^]*\| B \| x \| 1\/1 \| maxWords \| red red red red red \|/);
  assert.match(md, /\| creative \| balanced \| 1 \| 0 \| 0 \|/);
  assert.deepEqual(labelRuns(['a/gemma.json', 'b/gemma.json'], [{ model: 'Gemma' }, { model: 'Gemma ' }]).map((x) => x.label),
    ['gemma #1', 'gemma #2']);
  assert.deepEqual(labelRuns(['a.json'], [{ model: ' Aion Instruct ' }]).map((x) => x.label), ['Aion Instruct']);
  assert.match(formatPrompt({ messages: [{ role: 'assistant', content: 'x', prefix: true }], regex: '^a$' }), /prefix.*\n.*regex/);
  assert.match(md, /\| Jaccard distance \|/);
  assert.match(md, /writing and creative cases only/);
  const loopMd = report([{ label: 'L', bundle: { env, cases: [{ id: 'w', category: 'writing', prompt: 'p', checks: { maxWords: 50 } }],
    responses: [{ caseId: 'w', samplingMode: 'balanced', rep: 1, output: 'hello world '.repeat(4), ttftMs: 5 }] } }]);
  assert.match(loopMd, /\| L \| [^|]+ \| supported \| 1 \| 0 \| 0 \| 0% \| 100% \|/);
  assert.match(loopMd, /## Failures[^]*\| L \| w \| 1\/1 \| loop \|/);
  const roundingCase = { id: 'r', category: 'deterministic', prompt: 'p', checks: { equals: 'ok' } };
  const roundingBundle = (bad) => [{ label: 'R', bundle: { env, cases: [roundingCase],
    responses: Array.from({ length: 200 }, (_, i) => ({ caseId: 'r', samplingMode: 'balanced', rep: i + 1,
      output: i < bad ? 'no' : 'ok', ttftMs: 1 })) } }];
  assert.match(report(roundingBundle(1)), /0 of 1 cases pass[^]*## Failures[^]*1\/200/);
  assert.match(report(roundingBundle(0)), /1 of 1 cases pass/);
  const fetchFn = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"score": 5}' }] } }] }) });
  assert.equal(await callJudge('gemini:test', 'prompt', undefined, fetchFn), '{"score": 5}');
  // Single-response task IDs depend on bundle content, not run label or mode filtering; unknown rubrics are skipped.
  const bMulti = { env, cases: [{ ...c, rubrics: ['quality', '../escape'] }],
    responses: [r(1, 'red'), { ...r(1, 'blue'), samplingMode: 'creative' }] };
  const tFull = judgeTasks([{ label: 'Run1', bundle: bMulti }], { quality: '{{response}}' });
  const tFilt = judgeTasks(filterModes([{ label: 'Renamed', bundle: bMulti }], ['balanced']), { quality: '{{response}}' });
  assert.equal(tFull.length, 2);
  assert.equal(tFilt.length, 1);
  assert.equal(tFilt[0].id, tFull[0].id);
  assert.match(report(filterModes(runs, ['balanced']), [], null, ['balanced']), /2 bundle\(s\); modes: balanced\./);
});
