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

// Runs cases x samplingModes x repetitions against a Prompt API implementation.

export const SAMPLING_MODES = ['most-predictable', 'predictable', 'slightly-predictable', 'balanced',
  'slightly-creative', 'creative', 'most-creative'];

// Stops runaway output, such as repetition loops, well past what any case asks for.
export const MAX_CHARS = 2000;

// Splits a case into create() options and the prompt input; system messages
// and earlier turns go in initialPrompts, since prompt() rejects system roles.
export function toPrompt(c) {
  if (!c.messages) return { initialPrompts: [], input: c.prompt };
  const last = c.messages.findLastIndex((m) => m.role === 'user');
  return { initialPrompts: c.messages.slice(0, last), input: c.messages.slice(last) };
}

export async function run({ LanguageModel, cases, modes, reps, signal, availability = {}, onResponse = () => {} }) {
  const responses = [];
  for (const samplingMode of modes) {
    availability[samplingMode] = await LanguageModel.availability({ samplingMode }).catch((e) => `${e.name}: ${e.message}`);
    for (const c of cases) {
      const { initialPrompts, input } = toPrompt(c);
      const languages = c.languages ?? ['en'];
      const options = { samplingMode, expectedInputs: [{ type: 'text', languages }], expectedOutputs: [{ type: 'text', languages }] };
      const responseConstraint = c.schema ?? (c.regex ? new RegExp(c.regex, 'u') : undefined);
      // Unsupported languages or options are expected on some implementations; record them apart from errors.
      let availError = null, unsupported = false;
      try { unsupported = (await LanguageModel.availability(options)) === 'unavailable'; }
      catch (e) { availError = `${e.name}: ${e.message}`; unsupported = e.name === 'NotSupportedError'; }
      // Each repetition gets a new session: clones can share sampling state and repeat outputs exactly.
      for (let rep = 1; rep <= reps; rep++) {
        const r = { caseId: c.id, samplingMode, rep, output: null, error: null };
        if (unsupported || availError) {
          Object.assign(r, { error: availError ?? 'availability() is "unavailable" for these options', ...(unsupported && { unsupported }) });
        } else {
          let session;
          try {
            let t = performance.now();
            session = await LanguageModel.create({ ...options, initialPrompts, signal });
            r.createMs = Math.round(performance.now() - t);
            t = performance.now();
            r.output = '';
            for await (const chunk of session.promptStreaming(input, { responseConstraint, signal })) {
              if (chunk) r.ttftMs ??= Math.round(performance.now() - t);
              r.output += chunk;
              if (r.output.length > MAX_CHARS) {
                r.truncated = true;
                break;
              }
            }
            Object.assign(r, { totalMs: Math.round(performance.now() - t), resolvedMode: session.samplingMode,
              contextUsage: session.contextUsage });
          } catch (e) {
            if (signal?.aborted) throw e;
            Object.assign(r, { output: null, error: `${e.name}: ${e.message}` });
            if (e.name === 'NotSupportedError') r.unsupported = true;
          } finally {
            session?.destroy();
          }
        }
        responses.push(r);
        onResponse(r, c);
      }
    }
  }
  return { availability, responses };
}
