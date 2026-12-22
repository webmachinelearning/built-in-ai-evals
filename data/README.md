# Writing cases

Cases describe tasks that web developers would build with a browser-provided language model.
Results show which tasks work across implementations and where implementations diverge; they don't define conformance or rank models.

## Principles

1. **Real web use cases.**
   Each case should match a feature that helps the page's user, like filling a form from a message, routing a request, rewriting a draft, or putting text into plain language.
   Avoid trivia, puzzles, exam questions, and general-knowledge recall; those measure a model, not a web use case.
   Tasks also served by task-specific APIs (such as summarizing) are welcome; they show how general prompting does on common tasks.
2. **Model-neutral prompts.**
   Write prompts the way a developer would before tuning for any model: plain instructions, with no model names or model-specific tricks.
   Trying a draft with several implementations helps catch ambiguous wording, but don't revise a prompt until one model passes.
   Don't keep or drop a case based on how any model does; failures are useful data.
3. **Measurable results.**
   Use `schema` or `regex` for JSON and simple single-word labels, assistant prefixes for plain-text formatting, and `checks` for facts and explicit instructions.
   For reusable instructions over variable or untrusted input, consider placing the instruction in a `system` message (sent via `initialPrompts`); open-ended formatting constraints can still need reinforcement in the `user` turn.
   Checks verify only what the prompt asks for, so a correct answer in any wording passes; leave style to rubrics.
   For JSON, prefer `fields` (expected values) or `json` (schema checks) over substring checks.
4. **Inclusive and international.**
   Vary languages, scripts (including right-to-left), names, places, currencies, and date formats; avoid US-centric defaults and stereotypes.
   Set `languages`, and have a fluent speaker write or review non-English cases.
   Languages an implementation doesn't support are recorded as unsupported, not as failures; for example, as of December 2026, Chrome supports `en`, `es`, `ja`, `de`, and `fr`.
   Word limits assume spaces between words; use `maxLength` (characters) for languages like Japanese, Chinese, or Thai.
5. **Light on users' devices.**
   Keep inputs short, and ask for short outputs, so runs are practical on low-end devices and batteries.
6. **Respect for people.**
   Use clearly fictional names and details, with no personal data.
   Don't ask models to infer sensitive traits about people, give medical, legal, or financial advice, produce harmful content, or describe real people or brands.
   Robustness cases (for example, instructions hidden in user content) belong in their own clearly named category.
7. **Clear provenance.**
   Use only text you wrote, or openly licensed text that you cite; don't quote articles, books, or websites.
   Cases are contributed under the repository's license.
   If an AI tool helped draft a case, say so in the pull request; you are responsible for every case.
8. **Independent review.**
   Someone other than the author reviews each case, ideally from a different organization.
9. **Stable over time.**
   Never change a merged case; add a new ID instead, so results stay comparable.

## Categories

| Category | Task | What to look for across sampling modes |
| --- | --- | --- |
| `deterministic` | One correct answer, like a label or a date | Whether the answer stays correct and stable |
| `structured` | Data extraction with a `schema` | Whether facts stay correct within the guaranteed shape |
| `instructions` | API features: languages, system and multi-turn messages, prefixes | Whether instructions are still followed |
| `writing` | Rewriting, summarizing, and tagging text | Whether facts survive as wording varies, and lists end |
| `creative` | Open-ended copy and brainstorming | Whether variety grows without loops or incoherence |

Planned use-case sets (for example, data parsing, summarization, rewriting, and answering questions about page text) will follow these guidelines too.

The 21 starter cases cover these categories for `samplingMode` and cross-model comparisons.
They were written for this project by a Google contributor and checked across Chrome and Edge to catch ambiguous or non-idiomatic phrasing, without model-specific tuning; reviews and additions from other organizations are welcome.

## Format

Each line of [`prompts.jsonl`](prompts.jsonl) is one case:

| Field | Description |
| --- | --- |
| `id` | Unique, stable ID with a category prefix, like `det-04` |
| `category` | One of the categories above |
| `purpose` | One sentence: the web feature, who it helps, and what the case measures |
| `prompt` or `messages` | A user string, or `{role, content, prefix?}` messages; system and earlier turns become `initialPrompts` |
| `schema` or `regex` | Optional `responseConstraint`: a JSON Schema object or a regular expression string (tested against the generated reply) |
| `languages` | Optional BCP 47 input and output languages (default `["en"]`) |
| `checks` | At least one of: `fields` (expected JSON values; arrays match by containment), `json` (a JSON Schema the reply must match), `equals`, `includes`, `excludes` (case-insensitive), `maxWords`, `maxLength`, `bullets`, `lines`, and `noPreamble` (English only); checks see any assistant prefix plus the reply |
| `rubrics` | Optional rubric names, overriding the category defaults in `eval.mjs` |

Example:

```json
{"id": "det-02", "category": "deterministic", "purpose": "Turns a date written in a notice into an ISO date for a form field.", "prompt": "What date does this notice give? Reply with the date only, as YYYY-MM-DD.\n\nNotice: \"Because of the public holiday, the community market moves to Saturday, 14 March 2026.\"", "regex": "^\\d{4}-\\d{2}-\\d{2}$", "checks": {"equals": "2026-03-14"}}
```

## Checklist

- [ ] The `purpose` names a real web feature and its benefit to the page's user.
- [ ] The prompt reads like a developer wrote it, with no model names or model-specific tuning.
- [ ] Checks verify only requested facts and format; a correct answer in any wording passes.
- [ ] Text is original or openly licensed and cited, with no personal data.
- [ ] The input is short, and the prompt asks for a short output.
- [ ] `languages` is set, and a fluent speaker reviewed any non-English text.
- [ ] Where possible, you tried the case with two or more implementations or models and named them in the pull request, without changing the case to suit one.
- [ ] `npm test` passes.

## Drafting with an AI assistant

An assistant can suggest candidates, but you are responsible for every case.
Verify each fact and check, rewrite anything that resembles existing text, and remove anything that breaks the principles above.

```text
Draft 3 test cases for a web platform Prompt API evaluation suite, as JSON Lines with the fields
id, category, purpose, prompt or messages, optional schema or regex, optional languages, and checks.

Use case: <for example, extracting event details from community posts>
Category: <deterministic | structured | instructions | writing | creative>

Rules:
- A realistic feature on a website or web app that helps its user.
- Plain instructions a developer would write, with no model names or model-specific tricks.
- Short input, and a request for a short output; original text only, with no quotes from real sources.
- Fictional names and places from varied regions, without stereotypes; no personal data, real people, or brands.
- No sensitive inferences about people, and no medical, legal, or financial advice.
- An objectively checkable answer where possible; checks verify only what the prompt asks for.
```
