# Contributing

Contributions are welcome from anyone: browser vendors, model developers, and web developers.
Contributors agree to the contributor license agreement of the W3C group hosting this repository: the W3C Community Contributor License Agreement while it is in the [Web Machine Learning Community Group](https://www.w3.org/groups/cg/webmachinelearning/), or the [W3C Open Source Individual Contributor License Agreement](https://www.w3.org/2026/07/w3c-open-source-icla.html) if it moves to the W3C Open Source Program.
Send changes as GitHub pull requests; run `npm test` first.
In each pull request, disclose any affiliation with a browser or model vendor.

## Response bundles and reports

1. Run the runner as described in the [README](README.md#1-gather-responses), with an accurate **Model** and **Notes**.
2. Add the saved bundle unmodified as `results/YYYY-MM-DD-<model>.json` (add a short suffix like `-macos` or `-all-modes`, or group a run under `results/YYYY-MM-DD-<label>/`, to avoid collisions).
3. In the pull request, list the browser version, channel, flags, and device class.

Only contribute results you are allowed to publish.
Partial runs are fine; prefer the same case selection as existing bundles so results are comparable.
Add reports from `eval.mjs` next to their bundles, name the judge, and don't edit scores by hand.
Independent reports with judges from other vendors are especially welcome.

## Cases

Follow [data/README.md](data/README.md), including its checklist.
Someone other than the author reviews each new case, ideally from a different organization.

## Rubrics and code

- Keep rubrics short, model-neutral, and blind to browser, model, and sampling mode.
- Rubric changes make earlier scores incomparable; say so in the pull request.
- Keep code small, dependency-free, and accessible.
