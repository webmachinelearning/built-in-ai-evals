// SPDX-License-Identifier: Apache-2.0

import { readFile } from 'node:fs/promises';
import { SAMPLING_MODES } from '../runner.js';

// Serve this checkout as in README.md. From Node with an existing Selenium
// WebDriver session, run all cases and save only a complete baseline:
//
//   import { writeFile } from 'node:fs/promises';
//   import { collectBundle } from './examples/webdriver.mjs';
//   const json = await collectBundle(driver, { url: 'http://localhost:8000/',
//     model: 'Your model', notes: 'Channel, flags, device class' });
//   await writeFile('results/run.json', json, { flag: 'wx' });
//
// For a polyfill, use the same cases, modes and reps and a separate file.
// This example requires samplingMode support. Save partial runs manually.
export async function collectBundle(driver, { url, model, notes = '', modes = ['balanced'], reps = 3, timeout = 600_000 }) {
  if (!Array.isArray(modes) || !modes.length || new Set(modes).size !== modes.length ||
      !modes.every((m) => SAMPLING_MODES.includes(m)))
    throw new Error('Choose distinct sampling modes');
  if (!Number.isSafeInteger(reps) || reps < 1) throw new Error('Choose a positive number of repetitions');

  const prompts = await readFile(new URL('../data/prompts.jsonl', import.meta.url), 'utf8');
  const caseIds = prompts.split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line).id);
  await driver.get(url);
  await driver.wait(() => driver.executeScript(() => !!document.querySelector('#categories input')), timeout);
  await driver.executeScript((model, notes, modes, reps) => {
    if (!window.LanguageModel) throw new Error('LanguageModel unavailable');
    if (!('samplingMode' in (window.LanguageModel.prototype ?? {}))) throw new Error('Browser ignores samplingMode');
    if (window.bundle) throw new Error('Load a fresh runner before starting');
    document.getElementById('model').value = model;
    document.getElementById('notes').value = notes;
    document.getElementById('reps').value = reps;
    for (const input of document.querySelectorAll('#modes input')) input.checked = modes.includes(input.value);
  }, model, notes, modes, reps);
  await driver.findElement({ id: 'start' }).click();
  return driver.wait(() => driver.executeScript(readBundle, { caseIds, modes, reps }), timeout, 'Run did not finish');
}

// WebDriver executes this function in the page. Return null while polling,
// then either throw or serialize the same snapshot that passed the checks.
export function readBundle({ caseIds, modes, reps }, bundle = globalThis.bundle) {
  if (!bundle?.finishedAt) return null;
  if (bundle.format !== 'built-in-ai-evals/bundle@0.1') throw new Error('Unexpected bundle format');
  const end = Date.parse(bundle.finishedAt);
  if (typeof bundle.finishedAt !== 'string' || !Number.isFinite(end) || end < Date.parse(bundle.startedAt))
    throw new Error('Invalid finishedAt');
  if (bundle.env?.samplingModeSupported !== true) throw new Error('Browser ignores samplingMode');

  const ids = new Set(caseIds);
  if (!ids.size || ids.size !== caseIds.length || !Array.isArray(bundle.cases) || bundle.cases.length !== ids.size ||
      new Set(bundle.cases.map((c) => c.id)).size !== ids.size || !bundle.cases.every((c) => ids.has(c.id)))
    throw new Error('Unexpected case IDs');
  const expected = caseIds.length * modes.length * reps;
  if (!expected || !Array.isArray(bundle.responses) || bundle.responses.length !== expected)
    throw new Error(`Expected ${expected} responses, got ${bundle.responses?.length ?? 0}`);

  // A repeated row can hide a missing repetition even when the count matches.
  const seen = new Set();
  for (const { caseId, samplingMode, rep, unsupported, error, output, resolvedMode } of bundle.responses) {
    const key = JSON.stringify([caseId, samplingMode, rep]);
    if (unsupported || bundle.availability?.[samplingMode] === 'unavailable') throw new Error(`Unsupported response ${key}`);
    if (error || typeof output !== 'string') throw new Error(`Failed response ${key}`);
    if (seen.has(key)) throw new Error(`Duplicate response ${key}`);
    if (!ids.has(caseId) || !modes.includes(samplingMode) || !Number.isInteger(rep) ||
        rep < 1 || rep > reps || resolvedMode !== samplingMode)
      throw new Error(`Invalid response ${key}`);
    seen.add(key);
  }
  return JSON.stringify(bundle, null, 1);
}
