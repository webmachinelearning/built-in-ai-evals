// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict';
import test from 'node:test';
import { collectBundle, readBundle } from '../examples/webdriver.mjs';
import { run } from '../runner.js';

const cases = [{ id: 'a', prompt: 'One' }, { id: 'b', prompt: 'Two', languages: ['ja'] }];
const plan = { caseIds: ['a', 'b'], modes: ['balanced', 'creative'], reps: 2 };

// Use the runner's real response and abort paths. Like index.html, retain rows
// as they arrive and set finishedAt even when the user stops the run.
async function capture({ stop = false, unsupported = false } = {}) {
  const controller = new AbortController();
  const bundle = { format: 'built-in-ai-evals/bundle@0.1', cases, responses: [], availability: {},
    startedAt: '2026-01-01T00:00:00.000Z', env: { samplingModeSupported: true } };
  const LanguageModel = {
    async availability({ expectedInputs }) {
      return unsupported && expectedInputs?.[0].languages.includes('ja') ? 'unavailable' : 'available';
    },
    async create({ samplingMode, signal }) {
      signal.throwIfAborted();
      return { samplingMode, async *promptStreaming(input) { yield input; }, destroy() {} };
    },
  };
  const result = run({ LanguageModel, cases, modes: plan.modes, reps: plan.reps, signal: controller.signal,
    availability: bundle.availability, onResponse(r) {
      bundle.responses.push(r);
      if (stop) controller.abort();
    } });
  if (stop) await assert.rejects(result, { name: 'AbortError' });
  else await result;
  bundle.finishedAt = '2026-01-01T00:00:01.000Z';
  return bundle;
}

test('rejects an invalid selection before contacting WebDriver', async () => {
  for (const modes of [[], ['other'], ['balanced', 'balanced']])
    await assert.rejects(collectBundle(null, { modes }), /sampling modes/);
  for (const reps of [0, 1.5]) await assert.rejects(collectBundle(null, { reps }), /repetitions/);
});

test('waits for finishedAt and exports the original complete bundle in any response order', async () => {
  const bundle = await capture();
  assert.equal(readBundle(plan, null), null);
  assert.equal(readBundle(plan, { ...bundle, finishedAt: undefined }), null);
  bundle.responses.reverse();
  const expected = JSON.stringify(bundle, null, 1);
  assert.equal(readBundle(plan, bundle), expected);
  for (const finishedAt of ['pending', '2025-12-31T23:59:59.000Z'])
    assert.throws(() => readBundle(plan, { ...bundle, finishedAt }), /finishedAt/);
  assert.throws(() => readBundle(plan, { ...bundle, format: 'other' }), /format/);
});

test('rejects stopped and unsupported runs even with finishedAt', async () => {
  const stopped = await capture({ stop: true });
  assert.equal(stopped.responses.length, 1);
  assert.throws(() => readBundle(plan, stopped), /Expected 8 responses/);
  const unsupported = await capture({ unsupported: true });
  assert.equal(unsupported.responses.length, 8);
  assert.throws(() => readBundle(plan, unsupported), /Unsupported.*b/);
  const unavailable = await capture();
  unavailable.availability.creative = 'unavailable';
  assert.throws(() => readBundle(plan, unavailable), /Unsupported.*creative/);
});

test('rejects missing, duplicate, unexpected and failed responses before export', async () => {
  const bundle = await capture();
  const [first, ...rest] = bundle.responses;
  assert.throws(() => readBundle(plan, { ...bundle, responses: rest }), /Expected 8 responses/);
  assert.throws(() => readBundle(plan, { ...bundle, cases: [cases[0], cases[0]] }), /case IDs/);
  assert.throws(() => readBundle(plan, { ...bundle, cases: [cases[0], { id: 'other' }] }), /case IDs/);
  for (const change of [{ caseId: 'other' }, { samplingMode: 'predictable', resolvedMode: 'predictable' }, { rep: 0 }, { rep: 2 },
    { rep: 3 }, { rep: '1' }, { resolvedMode: 'creative' }, { output: null }, { error: 'failed' }]) {
    const responses = [{ ...first, ...change }, ...rest];
    assert.throws(() => readBundle(plan, { ...bundle, responses }), /response/, JSON.stringify(change));
  }
  bundle.env.samplingModeSupported = false;
  assert.throws(() => readBundle(plan, bundle), /samplingMode/);
});
