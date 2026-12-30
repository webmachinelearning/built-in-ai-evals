# Built-in AI Evals

Open data and tools for evaluating built-in AI API implementations, starting with the [Prompt API](https://github.com/webmachinelearning/prompt-api).

Reviews of the API — from the [W3C TAG](https://github.com/w3ctag/design-reviews/issues/1093) and in [Mozilla](https://github.com/mozilla/standards-positions/issues/1213) and [WebKit](https://github.com/WebKit/standards-positions/issues/495) standards positions — raised open questions about interoperability across models.
This project gathers shared, reproducible evidence on two of them first:

- Do prompts keep working across models and model updates?
  For example: which cases stay interchangeable, and which depend on one model's behavior?
- How do `samplingMode` presets behave across implementations and models?
  For example: correctness, output variety, and repetition loops from `most-predictable` to `most-creative`.

## What this is, and isn't

- **Evidence, not a ranking or conformance test.**
  Results describe one model, browser version, and device; they are not a leaderboard.
- **Neutral.**
  There is no default browser, model, or judge, and anyone can contribute; contributors disclose their affiliations.
- **Respectful of users.**
  Runs start only when requested, and results stay in your browser unless you save and share them.
  Cases are short, to limit battery and compute use.
- **Small.**
  It is easy to review, run, and extend; see the [roadmap](ROADMAP.md).

Its approach draws on the W3C [Design Principles](https://www.w3.org/TR/design-principles/), [Ethical Web Principles](https://www.w3.org/TR/ethical-web-principles/), and [Privacy Principles](https://www.w3.org/TR/privacy-principles/), and cases follow [data/README.md](data/README.md).

## How it works

1. **Gather** responses in a browser with [`index.html`](index.html) on [`data/prompts.jsonl`](data/prompts.jsonl), and save a response bundle (inputs, outputs, and environment).
2. **Evaluate** bundles with [`eval.mjs`](eval.mjs), which writes a Markdown report: deterministic checks, plus optional LLM-judge scores using [`rubrics/`](rubrics).
3. **Contribute** cases, bundles, reports, and rubrics; see [CONTRIBUTING.md](CONTRIBUTING.md).

| File | Purpose |
| --- | --- |
| [`index.html`](index.html) | Browser runner UI |
| [`runner.js`](runner.js) | Runs cases × sampling modes × repetitions via `LanguageModel` |
| [`metrics.js`](metrics.js) | Deterministic checks, loop detection, and variety metrics |
| [`eval.mjs`](eval.mjs) | CLI that writes a report from one or more bundles, with optional LLM judges |
| [`data/`](data) | Starter cases (inputs and checks, no golden outputs) and [guidelines for writing them](data/README.md) |
| [`rubrics/`](rubrics) | LLM-judge prompts |
| [`results/`](results) | Contributed bundles and reports |

## 1. Gather responses

1. Open the runner at https://webmachinelearning.github.io/built-in-ai-evals/ in a browser that exposes `LanguageModel`.
   To run locally instead, serve this directory (for example, with `python3 -m http.server`) and open http://localhost:8000.
2. Enter the **Model** (for example, "Gemini Nano v3" or "Aion Instruct") and **Notes** (browser channel, flags, device class).
   Pages can't detect the model, so this label is what makes bundles comparable.
3. Choose categories and repetitions, and optionally expand **Sampling modes** to compare presets, then click **Run**.
   By default, the runner sends 63 short prompts (21 cases × `balanced` × 3 repetitions); selecting all 7 `samplingMode` presets sends 441.
   The first run may download a model.
   For `samplingMode` calibration runs, consider 5 or more repetitions of `writing` and `creative` to reduce pairwise noise between adjacent presets.
4. Click **Save bundle** when done (or after **Stop**) to export `YYYY-MM-DD-<model>.json`.

Browser setup, as of December 2026:

- **Chrome:** in Canary, Dev, and Beta, turn on on-device AI at `chrome://settings/ai`.
  `samplingMode` needs `chrome://flags/#prompt-api-sampling-mode` (or its origin trial).
- **Edge:** enable `edge://flags/#edge-prompt-api` (and `edge://flags/#edge-prompt-api-sampling-mode` for `samplingMode`); see Microsoft's hardware requirements.
- If a flag selects a different model, put it in **Notes**.

Tips:

- Cases use English, Spanish, Japanese, German, and French.
  Languages or options an implementation doesn't support are recorded as **unsupported**, apart from errors.
- Browsers without `samplingMode` ignore the option, so selecting extra modes still runs the default; the runner notes this, and bundles record `env.samplingModeSupported` and each response's `resolvedMode`.
- **Cases** accepts a custom `.jsonl` file, to try new cases before contributing them.
- To test a polyfill or another backend, serve a local copy and load it with a `<script type="module">` before the runner's script in `index.html`.
- To automate runs (for example, with WebDriver or crossbench), fill in the fields, click **Run**, and read `window.bundle` once the status ends in "done".
- Bundles include your browser versions, OS version, CPU core count, and approximate memory; don't put personal details in **Notes**.

## 2. Evaluate

Requires Node.js 22 or later; there is nothing to install.

```sh
# Deterministic checks only, for one or more bundles; no network access.
node eval.mjs results/a.json results/b.json --out results/report.md
node eval.mjs results/a.json results/b.json --modes balanced --out results/report.md  # Compare a subset of modes.

# Add LLM-judge scores from any provider; with two bundles, also blinded A/B comparisons.
ANTHROPIC_API_KEY=... node eval.mjs results/a.json results/b.json --judge anthropic:<model>
GEMINI_API_KEY=... node eval.mjs results/a.json results/b.json --judge gemini:<model>
OPENAI_API_KEY=... node eval.mjs results/a.json results/b.json --judge openai:<model>
node eval.mjs results/a.json --judge openai:<model> --endpoint http://localhost:11434/v1  # Any OpenAI-compatible server.

# Or judge without an API: export prompts, collect {"id", "reply"} lines from any assistant, then import them.
node eval.mjs results/a.json results/b.json --judge-prompts tasks.jsonl
node eval.mjs results/a.json results/b.json --judge-replies replies.jsonl --judge <judge name>
```

The report (`report.md`, plus `report.json` with failures and any judge verdicts) has these sections:

| Section | Shows |
| --- | --- |
| Runs | Per bundle: browser, `samplingMode` support, errors, unsupported responses, check pass rate, loops (repeated phrases, or output cut off at 2,000 characters), median time to first text (TTFT) across repetitions |
| By category | Check pass rates, output uniqueness (to catch unstable answers), and loops per category |
| By sampling mode | Per mode: checks pass, loops, and median TTFT across all categories; variety metrics across repetitions of writing and creative cases only (`Variety n`, unique outputs, Distinct-2, Jaccard distance mean and min-max range, where 0 is identical and 1 is disjoint) |
| Cases | Each case's pass rate per bundle, showing which cases are portable across models |
| Failures | Failing `(run, case)` pairs with failed check names or errors and a sample output |
| A/B | For two bundles: A better, B better, or Interchangeable (either response would work for a developer) |
| Latency by case and sampling mode | Session creation time and TTFT for repetition 1 and the medians for later repetitions in each bundle |

Each repetition creates a new session (`createMs`). TTFT (`ttftMs`) starts at `promptStreaming()` and ends at the first non-empty chunk.
The latency table skips errors and unsupported responses. An empty stream contributes only its creation time.
A dash means no measurement was available. If repetition 1 is missing or failed, later repetitions still count as repeats.
Repetition order alone does not tell you whether the implementation used a cache.

Check pass rates count errors and loops (truncated or repeated) as failures, and leave out unsupported responses.
Judges never see the browser, model, or sampling mode, and A/B comparisons alternate response order.
Rubrics tag prompts and responses as data, but a response can still try to sway a judge, so review contributed bundles before judging them.
LLM judges can favor models like themselves, so prefer a judge from a different vendor than the models evaluated, or compare several judges.

## 3. Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) to add bundles, reports, cases, or rubrics.

## Bundle format

A bundle is a versioned JSON file (`format: "built-in-ai-evals/bundle@0.1"`) with `model`, `notes`, `env` (browser versions and coarse device info), `cases` (the case definitions used), `availability` (per mode), and `responses` (`caseId`, `samplingMode`, `rep`, `output`, `error`, `unsupported`, `truncated`, `createMs`, `ttftMs`, `totalMs`, `resolvedMode`, `contextUsage`).
The case format is in [data/README.md](data/README.md#format).

## License

[Apache 2.0](LICENSE).
