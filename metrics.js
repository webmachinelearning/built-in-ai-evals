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

// Deterministic, judge-free metrics shared by the browser runner and eval.mjs.

const words = (s) => s.trim().split(/\s+/).filter(Boolean);
const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });
// Word-like tokens strip punctuation and segment languages written without spaces (e.g. Japanese, Chinese).
const tokens = (s) => [...segmenter.segment(s)].filter((x) => x.isWordLike).map((x) => x.segment);
const norm = (s) => String(s).normalize('NFKC').replace(/\p{Zs}/gu, ' ').trim().toLowerCase();

// Validates the JSON Schema subset used by data/prompts.jsonl.
export function matchesSchema(v, s) {
  if (s.allOf && !s.allOf.every((b) => matchesSchema(v, b))) return false;
  if (s.anyOf) return s.anyOf.some((b) => matchesSchema(v, b));
  if (s.enum && !s.enum.includes(v)) return false;
  const type = Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
  if (![s.type ?? type].flat().some((t) => t === type || (t === 'integer' && Number.isInteger(v)))) return false;
  if (type === 'string') return v.length >= (s.minLength ?? 0) && (!s.pattern || new RegExp(s.pattern, 'u').test(v));
  if (type === 'number') return v >= (s.minimum ?? -Infinity);
  if (type === 'array') {
    return v.length >= (s.minItems ?? 0) && v.length <= (s.maxItems ?? Infinity) &&
      (!s.items || v.every((x) => matchesSchema(x, s.items))) &&
      (!s.contains || v.some((x) => matchesSchema(x, s.contains)));
  }
  if (type !== 'object') return true;
  const props = s.properties ?? {};
  return (s.required ?? []).every((k) => k in v) &&
    Object.entries(v).every(([k, x]) => (k in props ? matchesSchema(x, props[k]) : s.additionalProperties !== false));
}

// True if `actual` contains `expected`: strings match case-insensitively, objects
// match a subset of keys, and each expected array item matches some actual item.
export function matchesFields(actual, expected) {
  if (Array.isArray(expected)) return Array.isArray(actual) && expected.every((e) => actual.some((a) => matchesFields(a, e)));
  if (expected && typeof expected === 'object') {
    return !!actual && typeof actual === 'object' && Object.entries(expected).every(([k, e]) => matchesFields(actual[k], e));
  }
  return typeof expected === 'string' ? typeof actual === 'string' && norm(actual) === norm(expected) : actual === expected;
}

// Returns {name: passed} for the case's response constraint and checks.
// Constraints (schema, regex) test the generated reply; checks see any assistant prefix plus the reply.
const parseJson = (s) => { try { return JSON.parse(s); } catch {} };
export function runChecks(c, out) {
  const last = c.messages?.at(-1);
  const text = (last?.prefix ? last.content : '') + out;
  const parsedOut = parseJson(out), parsed = last?.prefix ? parseJson(text) : parsedOut;
  const r = {};
  if (c.schema) r.schema = parsedOut !== undefined && matchesSchema(parsedOut, c.schema);
  if (c.regex) r.regex = new RegExp(c.regex, 'u').test(out.trim());
  const k = c.checks ?? {};
  if (k.json) r.json = parsed !== undefined && matchesSchema(parsed, k.json);
  if (k.fields) r.fields = parsed !== undefined && matchesFields(parsed, k.fields);
  if (k.equals !== undefined) r.equals = norm(text) === norm(k.equals);
  if (k.includes) r.includes = k.includes.every((p) => norm(text).includes(norm(p)));
  if (k.excludes) r.excludes = !k.excludes.some((p) => norm(text).includes(norm(p)));
  if (k.maxWords) r.maxWords = words(text).length <= k.maxWords;
  // Character limits suit languages written without spaces between words.
  if (k.maxLength) r.maxLength = [...text.trim()].length <= k.maxLength;
  if (k.bullets) r.bullets = (text.match(/^\s*[-*•]\s+\S/gm) ?? []).length === k.bullets;
  if (k.lines) r.lines = text.split('\n').filter((l) => l.trim()).length === k.lines;
  if (k.noPreamble) r.noPreamble = !/^(sure|certainly|of course|here(['’]s| is| are))\b/i.test(text.trim());
  return r;
}

// True if any 2+ token span repeats 4 times back-to-back, or lines repeat.
// Requiring adjacency avoids flagging parallel CJK phrasing with shared particles.
export function isLoop(out) {
  const w = tokens(out.toLowerCase());
  for (let p = 2; p * 4 <= w.length; p++) {
    for (let i = 0, run = 0; i + p < w.length; i++) {
      run = w[i] === w[i + p] ? run + 1 : 0;
      if (run >= p * 3) return true;
    }
  }
  const lines = out.split('\n').map((l) => l.trim()).filter((l) => l.length > 10);
  return lines.length - new Set(lines).size >= 2;
}

// Variety across repeated outputs for one (case, samplingMode).
export function diversity(outs) {
  const sets = outs.map((o) => new Set(tokens(o.toLowerCase())));
  let distance = 0, pairs = 0;
  for (let i = 0; i < sets.length; i++) {
    for (let j = i + 1; j < sets.length; j++, pairs++) {
      const shared = [...sets[i]].filter((x) => sets[j].has(x)).length;
      const union = sets[i].size + sets[j].size - shared;
      distance += union ? 1 - shared / union : 0;
    }
  }
  const bigrams = outs.flatMap((o) => {
    const w = tokens(o.toLowerCase());
    return w.slice(1).map((x, i) => `${w[i]} ${x}`);
  });
  return {
    unique: outs.length ? new Set(outs.map((o) => o.trim())).size / outs.length : null,
    jaccard: pairs ? distance / pairs : null,
    distinct2: bigrams.length ? new Set(bigrams).size / bigrams.length : null,
  };
}
