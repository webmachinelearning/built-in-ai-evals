# Prompt API evals report

3 bundle(s); judge: GPT-6.3 Astra. Results describe these models, browsers, and devices only.

## Runs

| Run | Browser | samplingMode | Responses | Errors | Unsupported | Checks pass | Loops | Median TTFT ms | creativity | instructions | quality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gemini Nano v3 | Google Chrome 162.0.8233.0 | supported | 63 | 0 | 0 | 100% | 0% | 132 | 3.17 | 4.64 | 4.65 |
| Gemma 4 | Google Chrome 162.0.8233.0 | supported | 63 | 0 | 0 | 100% | 0% | 83 | 2.92 | 4.85 | 4.78 |
| Aion Instruct | Microsoft Edge 162.0.4473.0 | supported | 63 | 0 | 0 | 97% | 0% | 7 | 2.75 | 4.82 | 4.37 |

## By category

| Run | Category | Unsupported | Checks pass | Unique | Loops | creativity | instructions | quality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gemini Nano v3 | deterministic | 0 | 100% | 33% | 0% | - | - | 5.00 |
| Gemini Nano v3 | structured | 0 | 100% | 44% | 0% | - | - | 5.00 |
| Gemini Nano v3 | instructions | 0 | 100% | 71% | 0% | - | 4.52 | 4.43 |
| Gemini Nano v3 | writing | 0 | 100% | 100% | 0% | - | 4.83 | 4.58 |
| Gemini Nano v3 | creative | 0 | 100% | 100% | 0% | 3.17 | - | 4.58 |
| Gemma 4 | deterministic | 0 | 100% | 33% | 0% | - | - | 5.00 |
| Gemma 4 | structured | 0 | 100% | 67% | 0% | - | - | 5.00 |
| Gemma 4 | instructions | 0 | 100% | 71% | 0% | - | 4.76 | 4.76 |
| Gemma 4 | writing | 0 | 100% | 100% | 0% | - | 5.00 | 4.58 |
| Gemma 4 | creative | 0 | 100% | 100% | 0% | 2.92 | - | 4.67 |
| Aion Instruct | deterministic | 0 | 100% | 33% | 0% | - | - | 5.00 |
| Aion Instruct | structured | 0 | 100% | 56% | 0% | - | - | 4.56 |
| Aion Instruct | instructions | 0 | 100% | 71% | 0% | - | 4.90 | 4.48 |
| Aion Instruct | writing | 0 | 92% | 100% | 0% | - | 4.67 | 3.50 |
| Aion Instruct | creative | 0 | 92% | 100% | 0% | 2.75 | - | 4.42 |

## By sampling mode

Checks pass, loops, and median TTFT cover all categories; variety columns cover writing and creative cases only.

| Run | Mode | Checks pass | Variety n | Unique | Distinct-2 | Jaccard distance | Loops | Median TTFT ms | creativity | instructions | quality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gemini Nano v3 | balanced | 100% | 8 | 100% | 0.66 | 0.49 (0.27-0.71) | 0% | 132 | 3.17 | 4.64 | 4.65 |
| Gemma 4 | balanced | 100% | 8 | 100% | 0.78 | 0.60 (0.22-0.90) | 0% | 83 | 2.92 | 4.85 | 4.78 |
| Aion Instruct | balanced | 97% | 8 | 100% | 0.71 | 0.55 (0.17-0.77) | 0% | 7 | 2.75 | 4.82 | 4.37 |

## Cases

19 of 21 cases pass every check in every response of every run.

| Case | Category | Gemini Nano v3 | Gemma 4 | Aion Instruct |
| --- | --- | --- | --- | --- |
| det-01 | deterministic | 100% | 100% | 100% |
| det-02 | deterministic | 100% | 100% | 100% |
| det-03 | deterministic | 100% | 100% | 100% |
| json-01 | structured | 100% | 100% | 100% |
| json-02 | structured | 100% | 100% | 100% |
| json-03 | structured | 100% | 100% | 100% |
| inst-01 | instructions | 100% | 100% | 100% |
| inst-02 | instructions | 100% | 100% | 100% |
| inst-03 | instructions | 100% | 100% | 100% |
| inst-04 | instructions | 100% | 100% | 100% |
| inst-05 | instructions | 100% | 100% | 100% |
| inst-06 | instructions | 100% | 100% | 100% |
| inst-07 | instructions | 100% | 100% | 100% |
| write-01 | writing | 100% | 100% | 100% |
| write-02 | writing | 100% | 100% | 67% |
| write-03 | writing | 100% | 100% | 100% |
| write-04 | writing | 100% | 100% | 100% |
| create-01 | creative | 100% | 100% | 100% |
| create-02 | creative | 100% | 100% | 100% |
| create-03 | creative | 100% | 100% | 100% |
| create-04 | creative | 100% | 100% | 67% |

## Failures

| Run | Case | Failed | Checks / error | Sample |
| --- | --- | --- | --- | --- |
| Aion Instruct | write-02 | 1/3 | includes | - The river cleanup will be moved to Sunday morning due to rain. - Gloves and bags are provided; bring your own. |
| Aion Instruct | create-04 | 1/3 | lines | CodeQuest TeenTech Lab Hackathon Hub Code Crew Code Jam Code Sparks |
