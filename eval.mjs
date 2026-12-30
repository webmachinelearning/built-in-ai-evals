#!/usr/bin/env node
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

// Summarizes response bundles from index.html into a Markdown report. See README.md.

import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { diversity, isLoop, runChecks } from './metrics.js';
import { SAMPLING_MODES } from './runner.js';

// Default rubrics per category; a case may override them with a "rubrics" array.
const RUBRICS = { deterministic: ['quality'], structured: ['quality'], instructions: ['instructions', 'quality'],
  writing: ['quality', 'instructions'], creative: ['quality', 'creativity'] };

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const median = (xs) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  return s[s.length >> 1] ?? null;
};
const pct = (x) => (x === null ? '-' : `${Math.round(x * 100)}%`);
const fixed = (x) => (x === null ? '-' : x.toFixed(2));
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
const fill = (template, vars) => template.replace(/{{(\w+)}}/g, (_, k) => vars[k]);
const parseReply = (text) => JSON.parse(String(text).match(/\{[\s\S]*\}/)[0]);

export function formatPrompt(c) {
  const turns = c.messages ?? [{ role: 'user', content: c.prompt }];
  const lines = turns.map((m) => `[${m.role}${m.prefix ? ', prefix to continue' : ''}]: ${m.content}`);
  if (c.schema) lines.push(`[output must match JSON Schema]: ${JSON.stringify(c.schema)}`);
  if (c.regex) lines.push(`[output must match regex]: ${c.regex}`);
  return lines.join('\n');
}

// Sends one judge prompt to "<provider>:<model>" and returns the reply text.
export async function callJudge(spec, text, endpoint, fetchFn = fetch) {
  const [provider, ...rest] = spec.split(':');
  const model = rest.join(':');
  const post = async (url, headers, body) => {
    const res = await fetchFn(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`${provider} HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  };
  if (provider === 'anthropic') {
    const r = await post('https://api.anthropic.com/v1/messages',
      { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      { model, max_tokens: 300, temperature: 0, messages: [{ role: 'user', content: text }] });
    return r.content[0].text;
  }
  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const r = await post(url, { 'x-goog-api-key': process.env.GEMINI_API_KEY },
      { contents: [{ parts: [{ text }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } });
    return r.candidates[0].content.parts[0].text;
  }
  if (provider === 'openai') {
    const key = process.env.OPENAI_API_KEY;
    const r = await post(`${endpoint ?? 'https://api.openai.com/v1'}/chat/completions`,
      key ? { authorization: `Bearer ${key}` } : {}, { model, temperature: 0, messages: [{ role: 'user', content: text }] });
    return r.choices[0].message.content;
  }
  throw new Error(`Unknown judge provider "${provider}"; use anthropic, gemini, or openai.`);
}

// Opaque task IDs keyed by bundle hash, so replies stay reusable across run labels.
const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const bundleId = (b) => sha256(JSON.stringify(b)).slice(0, 16);
const taskId = (...parts) => sha256(parts.join('|')).slice(0, 12);

// One judge task per response and rubric, plus blinded A/B tasks when there are two runs.
export function judgeTasks(runs, rubrics) {
  const tasks = [];
  const runId = (run) => run.sha256 ?? bundleId(run.bundle);
  for (const run of runs) {
    const { label, bundle } = run;
    const byId = new Map(bundle.cases.map((c) => [c.id, c]));
    for (const r of bundle.responses.filter((x) => x.output !== null)) {
      const c = byId.get(r.caseId);
      for (const rubric of (c.rubrics ?? RUBRICS[c.category] ?? ['quality']).filter((n) => n in rubrics)) {
        tasks.push({ id: taskId(runId(run), r.caseId, r.samplingMode, r.rep, rubric), run: label, caseId: r.caseId,
          samplingMode: r.samplingMode, rep: r.rep, rubric, prompt: fill(rubrics[rubric], { prompt: formatPrompt(c), response: r.output }) });
      }
    }
  }
  if (runs.length !== 2 || !('pairwise' in rubrics)) return tasks;
  const [a, b] = runs.map(({ bundle }) => bundle);
  const [aId, bId] = runs.map(runId);
  const key = (r) => `${r.caseId}|${r.samplingMode}|${r.rep}`;
  const bByKey = new Map(b.responses.filter((r) => r.output !== null).map((r) => [key(r), r]));
  const byId = new Map(a.cases.map((c) => [c.id, c]));
  a.responses.filter((r) => r.output !== null && bByKey.has(key(r))).forEach((r, i) => {
    const swap = i % 2 === 1; // Alternate positions to offset position bias.
    const [first, second] = swap ? [bByKey.get(key(r)).output, r.output] : [r.output, bByKey.get(key(r)).output];
    tasks.push({ id: taskId('ab', aId, bId, key(r)), ab: true, swap, caseId: r.caseId, samplingMode: r.samplingMode, rep: r.rep,
      prompt: fill(rubrics.pairwise, { prompt: formatPrompt(byId.get(r.caseId)), a: first, b: second }) });
  });
  return tasks;
}

// Applies a parsed judge reply to its task: a 1-5 score, or an unblinded A/B winner.
export function verdict(task, reply) {
  if (!task.ab) {
    if (![1, 2, 3, 4, 5].includes(reply.score)) throw new Error(`Unexpected score ${reply.score}`);
    return { ...task, prompt: undefined, score: reply.score, reason: reply.reason };
  }
  if (!['A', 'B', 'tie'].includes(reply.winner)) throw new Error(`Unexpected winner ${reply.winner}`);
  const winner = reply.winner === 'tie' ? 'tie' : (reply.winner === 'A') !== task.swap ? 'a' : 'b';
  return { ...task, prompt: undefined, winner, reason: reply.reason };
}

const failedChecks = ({ r, c }) => r.error || r.output === null ? [r.error || 'error']
  : [...(r.truncated ? ['truncated'] : isLoop(r.output) ? ['loop'] : []),
    ...Object.entries(runChecks(c, r.output)).filter(([, ok]) => !ok).map(([k]) => k)];
const passes = (x) => !x.r.unsupported && !failedChecks(x).length;
const snippet = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim().slice(0, 120);
// Variety across modes is only a goal for open-ended cases; other categories should stay stable.
const OPEN_ENDED = ['writing', 'creative'];
const COLUMNS = { Responses: 'responses', Errors: 'errors', Unsupported: 'unsupported', 'Checks pass': 'pass', Loops: 'loops',
  'Variety n': 'varietyN', Unique: 'unique', 'Distinct-2': 'distinct2', 'Jaccard distance': 'jaccard', 'Median TTFT ms': 'ttft' };

// Gives each run a unique label (model name, then file name, then a #N suffix) plus provenance.
export function labelRuns(files, bundles) {
  const models = bundles.map((b) => b.model?.trim());
  const raw = models.map((m, i) => (m && models.filter((x) => x === m).length === 1
    ? m : basename(files[i], '.json')));
  const seen = new Map();
  return bundles.map((bundle, i) => {
    const n = (seen.get(raw[i]) ?? 0) + 1;
    seen.set(raw[i], n);
    return { label: raw.filter((x) => x === raw[i]).length > 1 ? `${raw[i]} #${n}` : raw[i],
      file: basename(files[i]), sha256: bundleId(bundle), bundle };
  });
}

// Filters runs to selected samplingModes while preserving each bundle's original hash.
export function filterModes(runs, modes) {
  const set = new Set(modes);
  return runs.map((run) => ({ ...run, sha256: run.sha256 ?? bundleId(run.bundle),
    bundle: { ...run.bundle, responses: run.bundle.responses.filter((r) => set.has(r.samplingMode)) } }));
}

// Check pass rates count errors and loops as failures, and leave out unsupported responses.
function stats(items, scores, rubrics, openOnly = false) {
  const ran = items.filter(({ r }) => !r.unsupported);
  const ok = ran.filter(({ r }) => r.output !== null);
  const groups = Object.values(Object.groupBy(openOnly ? ok.filter(({ c }) => OPEN_ENDED.includes(c.category)) : ok,
    ({ r }) => `${r.caseId}|${r.samplingMode}`));
  const divs = groups.map((g) => diversity(g.map(({ r }) => r.output)));
  const vals = (k) => divs.map((d) => d[k]).filter((x) => x !== null);
  const jacc = vals('jaccard');
  const jaccard = !jacc.length ? '-' : jacc.length === 1 ? fixed(jacc[0])
    : `${fixed(mean(jacc))} (${fixed(Math.min(...jacc))}-${fixed(Math.max(...jacc))})`;
  const keys = new Set(items.map(({ run, r }) => `${run}|${r.caseId}|${r.samplingMode}`));
  return {
    responses: items.length,
    errors: ran.length - ok.length,
    unsupported: items.length - ran.length,
    pass: pct(ran.length ? ran.filter(passes).length / ran.length : null),
    loops: pct(ok.length ? ok.filter(({ r }) => r.truncated || isLoop(r.output)).length / ok.length : null),
    varietyN: jacc.length, unique: pct(mean(vals('unique'))), distinct2: fixed(mean(vals('distinct2'))), jaccard,
    ttft: median(ok.map(({ r }) => r.ttftMs)) ?? '-',
    rubrics: rubrics.map((name) => fixed(mean(scores.filter((s) => s.rubric === name && Number.isFinite(s.score) &&
      keys.has(`${s.run}|${s.caseId}|${s.samplingMode}`)).map((s) => s.score)))),
  };
}

function latencyRows({ label, bundle }) {
  const groups = Object.groupBy(bundle.responses, (r) => `${r.caseId}|${r.samplingMode}`);
  const timings = (rs) => [
    median(rs.map((r) => r.createMs)) ?? '-',
    median(rs.filter((r) => r.output).map((r) => r.ttftMs)) ?? '-',
  ];
  return Object.values(groups).map((group) => {
    const { caseId, samplingMode } = group[0];
    const ok = group.filter((r) => !r.unsupported && r.output !== null);
    return [label, caseId, samplingMode, ...timings(ok.filter((r) => r.rep === 1)), ...timings(ok.filter((r) => r.rep > 1))];
  });
}

export function report(runs, verdicts = [], judgeName = null, modes = null) {
  const scores = verdicts.filter((v) => v.rubric);
  const rubrics = [...new Set(scores.map((s) => s.rubric))].sort();
  const items = runs.map(({ label, bundle }) => {
    const byId = new Map(bundle.cases.map((c) => [c.id, c]));
    return bundle.responses.map((r) => ({ run: label, r, c: byId.get(r.caseId) }));
  });
  const browser = ({ env }) => env.browsers?.filter((b) => !/Not.A.Brand|Chromium/.test(b.brand))
    .map((b) => `${b.brand} ${b.version}`)[0] ?? env.userAgent;
  const breakdown = (title, head, keyOf, cols, openOnly = false, note = null) => out.push('', `## ${title}`,
    ...(note ? ['', note] : []), '', table(['Run', head, ...cols, ...rubrics],
    runs.flatMap(({ label }, i) => Object.entries(Object.groupBy(items[i], keyOf)).map(([k, g]) => {
      const s = stats(g, scores, rubrics, openOnly);
      return [label, k, ...cols.map((col) => s[COLUMNS[col]]), ...s.rubrics];
    }))));
  const runCols = ['Responses', 'Errors', 'Unsupported', 'Checks pass', 'Loops', 'Median TTFT ms'];
  const out = [`# Prompt API evals report`, '',
    `${runs.length} bundle(s)${modes ? `; modes: ${[...modes].join(', ')}` : ''}${judgeName ? `; judge: ${judgeName}` : ''}. Results describe these models, browsers, and devices only.`, '',
    '## Runs', '', table(['Run', 'Browser', 'samplingMode', ...runCols, ...rubrics], runs.map(({ label, bundle }, i) => {
      const s = stats(items[i], scores, rubrics);
      return [label, browser(bundle), bundle.env.samplingModeSupported ? 'supported' : 'ignored',
        ...runCols.map((col) => s[COLUMNS[col]]), ...s.rubrics];
    }))];
  breakdown('By category', 'Category', ({ c }) => c.category, ['Unsupported', 'Checks pass', 'Unique', 'Loops']);
  breakdown('By sampling mode', 'Mode', ({ r }) => r.samplingMode,
    ['Checks pass', 'Variety n', 'Unique', 'Distinct-2', 'Jaccard distance', 'Loops', 'Median TTFT ms'], true,
    'Checks pass, loops, and median TTFT cover all categories; variety columns cover writing and creative cases only.');
  // Per-case pass rates show which cases are portable across runs, and which depend on one model.
  const cases = [...new Map(runs.flatMap(({ bundle }) => bundle.cases.map((c) => [c.id, c]))).values()];
  const cell = (i, id) => {
    const g = items[i].filter(({ r }) => r.caseId === id);
    const ran = g.filter(({ r }) => !r.unsupported);
    return !g.length ? '-' : !ran.length ? 'unsupported' : pct(ran.filter(passes).length / ran.length);
  };
  const allPass = (i, id) => {
    const ran = items[i].filter(({ r }) => r.caseId === id && !r.unsupported);
    return ran.length > 0 && ran.every(passes);
  };
  const rows = cases.map((c) => [c.id, c.category, ...runs.map((_, i) => cell(i, c.id))]);
  const portable = cases.filter((c) => runs.every((_, i) => allPass(i, c.id))).length;
  out.push('', '## Cases', '', `${portable} of ${cases.length} cases pass every check in every response of every run.`, '',
    table(['Case', 'Category', ...runs.map(({ label }) => label)], rows));
  const failRows = runs.flatMap(({ label }, i) => Object.entries(Object.groupBy(items[i].filter((x) => !x.r.unsupported),
    ({ r }) => r.caseId)).flatMap(([id, g]) => {
    const bad = g.filter((x) => failedChecks(x).length);
    if (!bad.length) return [];
    const reasons = [...new Set(bad.flatMap(failedChecks))].join(', ');
    return [[label, id, `${bad.length}/${g.length}`, reasons, snippet(bad[0].r.error ?? bad[0].r.output)]];
  }));
  if (failRows.length) out.push('', '## Failures', '', table(['Run', 'Case', 'Failed', 'Checks / error', 'Sample'], failRows));
  const ab = verdicts.filter((v) => v.winner);
  if (ab.length) {
    const byId = new Map(runs[0].bundle.cases.map((c) => [c.id, c]));
    out.push('', '## A/B', '', table(['Category', 'Mode', `A better (${runs[0].label})`, `B better (${runs[1].label})`, 'Interchangeable'],
      Object.entries(Object.groupBy(ab, (v) => `${byId.get(v.caseId).category}|${v.samplingMode}`))
        .sort(([x], [y]) => SAMPLING_MODES.indexOf(x.split('|')[1]) - SAMPLING_MODES.indexOf(y.split('|')[1]))
        .map(([k, vs]) => [...k.split('|'), ...['a', 'b', 'tie'].map((w) => vs.filter((v) => v.winner === w).length)])));
  }
  const latency = runs.flatMap(latencyRows);
  if (latency.length) out.push('', '## Latency by case and sampling mode', '',
    'Repeat columns show medians for reps 2 and later. Each rep uses a new session. Rep numbers do not indicate cache state.', '',
    table(['Run', 'Case', 'Mode', 'Rep 1 create ms', 'Rep 1 TTFT ms', 'Repeat create ms', 'Repeat TTFT ms'], latency));
  return `${out.join('\n')}\n`;
}

async function loadRubrics(names) {
  return Object.fromEntries((await Promise.all(names.map(async (n) => {
    if (typeof n !== 'string' || !/^[\w-]+$/.test(n)) return console.error(`Skipping invalid rubric name "${n}".`);
    try { return [n, await readFile(new URL(`rubrics/${n}.md`, import.meta.url), 'utf8')]; }
    catch { return console.error(`Skipping missing rubric "${n}".`); }
  }))).filter(Boolean));
}

async function main() {
  const { values: o, positionals: files } = parseArgs({ allowPositionals: true, options: {
    judge: { type: 'string' }, endpoint: { type: 'string' }, limit: { type: 'string' }, modes: { type: 'string' },
    out: { type: 'string', default: 'report.md' }, 'judge-prompts': { type: 'string' }, 'judge-replies': { type: 'string' } } });
  if (!files.length) {
    console.error('Usage: node eval.mjs <bundle.json>... [--modes balanced,...] [--judge provider:model | --judge-prompts f | --judge-replies f] [--out report.md]');
    process.exit(1);
  }
  const bundles = await Promise.all(files.map(async (f) => JSON.parse(await readFile(f, 'utf8'))));
  const modes = o.modes ? o.modes.split(',').map((s) => s.trim()).filter(Boolean) : null;
  const runs = modes ? filterModes(labelRuns(files, bundles), modes) : labelRuns(files, bundles);
  const verdicts = [];
  let rubricHashes;
  if (o.judge || o['judge-prompts'] || o['judge-replies']) {
    const names = [...new Set(['quality', 'instructions', 'creativity', 'pairwise',
      ...bundles.flatMap((b) => b.cases.flatMap((c) => c.rubrics ?? []))])];
    const rubrics = await loadRubrics(names);
    rubricHashes = Object.fromEntries(Object.entries(rubrics).map(([k, v]) => [k, sha256(v).slice(0, 16)]));
    const tasks = judgeTasks(runs, rubrics).slice(0, Number(o.limit ?? Infinity));
    if (o['judge-prompts']) {
      // Sorting by the opaque ID also mixes up which run each prompt came from.
      const lines = tasks.toSorted((x, y) => x.id.localeCompare(y.id)).map(({ id, prompt }) => JSON.stringify({ id, prompt }));
      await writeFile(o['judge-prompts'], `${lines.join('\n')}\n`);
      console.error(`Wrote ${tasks.length} judge prompts to ${o['judge-prompts']}; add replies as {"id", "reply"} lines.`);
    } else {
      const replies = o['judge-replies'] && new Map((await readFile(o['judge-replies'], 'utf8')).split('\n').filter(Boolean)
        .map((l) => JSON.parse(l)).map(({ id, reply }) => [id, reply]));
      let next = 0;
      await Promise.all(Array.from({ length: 4 }, async () => {
        while (next < tasks.length) {
          const task = tasks[next++];
          try {
            const reply = replies ? replies.get(task.id) : await callJudge(o.judge, task.prompt, o.endpoint);
            if (reply === undefined) continue;
            verdicts.push(verdict(task, typeof reply === 'string' ? parseReply(reply) : reply));
          } catch (e) { verdicts.push({ ...task, prompt: undefined, error: e.message }); }
        }
      }));
    }
  }
  const judgeName = o['judge-replies'] ? (o.judge ?? basename(o['judge-replies'])) : o.judge;
  const md = report(runs, verdicts, judgeName, modes);
  const failures = runs.flatMap(({ label, bundle }) => {
    const byId = new Map(bundle.cases.map((c) => [c.id, c]));
    return bundle.responses.filter((r) => !r.unsupported).flatMap((r) => {
      const failed = failedChecks({ r, c: byId.get(r.caseId) });
      return failed.length ? [{ run: label, caseId: r.caseId, samplingMode: r.samplingMode, rep: r.rep, failed, output: r.output }] : [];
    });
  });
  await writeFile(o.out, md);
  await writeFile(o.out.replace(/\.md$/, '') + '.json', `${JSON.stringify({ format: 'built-in-ai-evals/report@0.1',
    generatedAt: new Date().toISOString(), ...(modes && { modes }),
    bundles: runs.map(({ label, file, sha256: hash }) => ({ label, file, sha256: hash })),
    judge: judgeName ?? null, ...(verdicts.length && rubricHashes && { rubricHashes }), failures, verdicts }, null, 1)}\n`);
  console.log(`${md}\nWrote ${o.out} (${verdicts.filter((v) => v.error).length} judge errors).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
