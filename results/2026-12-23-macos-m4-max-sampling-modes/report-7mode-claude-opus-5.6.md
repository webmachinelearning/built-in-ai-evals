# Prompt API evals report

5 bundle(s); judge: Claude Opus 5.6. Results describe these models, browsers, and devices only.

## Runs

| Run | Browser | samplingMode | Responses | Errors | Unsupported | Checks pass | Loops | Median TTFT ms | creativity | instructions | quality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aion Instruct | Microsoft Edge 162.0.4473.0 | supported | 735 | 0 | 0 | 99% | 0% | 7 | 2.32 | 4.75 | 4.01 |
| Gemini Nano v3 | Google Chrome 162.0.8234.0 | supported | 735 | 0 | 0 | 100% | 0% | 129 | 2.86 | 4.87 | 4.67 |
| Gemma 4 | Google Chrome 162.0.8234.0 | supported | 735 | 0 | 0 | 99% | 0% | 66 | 2.75 | 4.97 | 4.63 |
| Gemma 4 (dev manifest) | Google Chrome 162.0.8234.0 | supported | 735 | 0 | 0 | 98% | 0% | 66 | 2.61 | 4.92 | 4.51 |
| Gemma 4 (T=1.25/1.40/1.55 override) | Google Chrome 162.0.8234.0 | supported | 735 | 0 | 0 | 98% | 0% | 66 | 2.68 | 4.92 | 4.52 |

## By category

| Run | Category | Unsupported | Checks pass | Unique | Loops | creativity | instructions | quality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aion Instruct | deterministic | 0 | 96% | 24% | 0% | - | - | 4.62 |
| Aion Instruct | structured | 0 | 100% | 39% | 0% | - | - | 4.81 |
| Aion Instruct | instructions | 0 | 100% | 58% | 0% | - | 4.90 | 4.06 |
| Aion Instruct | writing | 0 | 99% | 82% | 0% | - | 4.50 | 3.18 |
| Aion Instruct | creative | 0 | 99% | 85% | 0% | 2.32 | - | 3.68 |
| Gemini Nano v3 | deterministic | 0 | 100% | 20% | 0% | - | - | 5.00 |
| Gemini Nano v3 | structured | 0 | 100% | 33% | 0% | - | - | 4.81 |
| Gemini Nano v3 | instructions | 0 | 100% | 51% | 0% | - | 4.90 | 4.65 |
| Gemini Nano v3 | writing | 0 | 100% | 84% | 0% | - | 4.82 | 4.61 |
| Gemini Nano v3 | creative | 0 | 100% | 84% | 0% | 2.86 | - | 4.39 |
| Gemma 4 | deterministic | 0 | 99% | 21% | 0% | - | - | 5.00 |
| Gemma 4 | structured | 0 | 94% | 45% | 0% | - | - | 4.71 |
| Gemma 4 | instructions | 0 | 100% | 51% | 0% | - | 4.98 | 4.73 |
| Gemma 4 | writing | 0 | 100% | 84% | 0% | - | 4.96 | 4.46 |
| Gemma 4 | creative | 0 | 99% | 88% | 0% | 2.75 | - | 4.25 |
| Gemma 4 (dev manifest) | deterministic | 0 | 100% | 20% | 0% | - | - | 5.00 |
| Gemma 4 (dev manifest) | structured | 0 | 93% | 47% | 0% | - | - | 4.81 |
| Gemma 4 (dev manifest) | instructions | 0 | 99% | 55% | 0% | - | 4.92 | 4.55 |
| Gemma 4 (dev manifest) | writing | 0 | 99% | 86% | 0% | - | 4.93 | 4.39 |
| Gemma 4 (dev manifest) | creative | 0 | 99% | 86% | 0% | 2.61 | - | 3.96 |
| Gemma 4 (T=1.25/1.40/1.55 override) | deterministic | 0 | 100% | 20% | 0% | - | - | 5.00 |
| Gemma 4 (T=1.25/1.40/1.55 override) | structured | 0 | 90% | 51% | 0% | - | - | 4.62 |
| Gemma 4 (T=1.25/1.40/1.55 override) | instructions | 0 | 100% | 58% | 0% | - | 4.90 | 4.55 |
| Gemma 4 (T=1.25/1.40/1.55 override) | writing | 0 | 99% | 85% | 0% | - | 4.96 | 4.32 |
| Gemma 4 (T=1.25/1.40/1.55 override) | creative | 0 | 98% | 86% | 0% | 2.68 | - | 4.21 |

## By sampling mode

Checks pass, loops, and median TTFT cover all categories; variety columns cover writing and creative cases only.

| Run | Mode | Checks pass | Variety n | Unique | Distinct-2 | Jaccard distance | Loops | Median TTFT ms | creativity | instructions | quality |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aion Instruct | most-predictable | 100% | 8 | 22% | 0.21 | 0.02 (0.00-0.16) | 0% | 7 | 2.25 | 4.91 | 4.14 |
| Aion Instruct | predictable | 100% | 8 | 78% | 0.43 | 0.35 (0.09-0.63) | 0% | 7 | 2.25 | 4.73 | 4.14 |
| Aion Instruct | slightly-predictable | 100% | 8 | 88% | 0.49 | 0.43 (0.13-0.71) | 0% | 7 | 2.25 | 4.91 | 4.14 |
| Aion Instruct | balanced | 100% | 8 | 98% | 0.60 | 0.54 (0.15-0.78) | 0% | 7 | 2.25 | 4.73 | 4.14 |
| Aion Instruct | slightly-creative | 99% | 8 | 100% | 0.68 | 0.61 (0.31-0.89) | 0% | 7 | 2.50 | 4.64 | 3.90 |
| Aion Instruct | creative | 98% | 8 | 100% | 0.74 | 0.67 (0.32-0.89) | 0% | 7 | 2.50 | 4.64 | 3.81 |
| Aion Instruct | most-creative | 95% | 8 | 100% | 0.76 | 0.72 (0.37-0.85) | 0% | 7 | 2.25 | 4.73 | 3.76 |
| Gemini Nano v3 | most-predictable | 100% | 8 | 20% | 0.20 | 0.00 (0.00-0.00) | 0% | 133 | 2.75 | 4.82 | 4.71 |
| Gemini Nano v3 | predictable | 100% | 8 | 80% | 0.39 | 0.30 (0.13-0.63) | 0% | 125 | 3.00 | 4.82 | 4.62 |
| Gemini Nano v3 | slightly-predictable | 100% | 8 | 90% | 0.49 | 0.41 (0.20-0.70) | 0% | 125 | 2.75 | 4.91 | 4.76 |
| Gemini Nano v3 | balanced | 100% | 8 | 98% | 0.57 | 0.51 (0.15-0.77) | 0% | 133 | 3.00 | 4.82 | 4.67 |
| Gemini Nano v3 | slightly-creative | 100% | 8 | 100% | 0.61 | 0.52 (0.30-0.73) | 0% | 130 | 2.75 | 5.00 | 4.67 |
| Gemini Nano v3 | creative | 100% | 8 | 100% | 0.63 | 0.55 (0.27-0.74) | 0% | 124 | 3.00 | 4.91 | 4.67 |
| Gemini Nano v3 | most-creative | 100% | 8 | 100% | 0.63 | 0.55 (0.15-0.79) | 0% | 126 | 2.75 | 4.82 | 4.57 |
| Gemma 4 | most-predictable | 100% | 8 | 20% | 0.20 | 0.00 (0.00-0.00) | 0% | 82 | 3.00 | 5.00 | 4.76 |
| Gemma 4 | predictable | 100% | 8 | 88% | 0.44 | 0.37 (0.00-0.69) | 0% | 65 | 3.00 | 5.00 | 4.57 |
| Gemma 4 | slightly-predictable | 98% | 8 | 98% | 0.61 | 0.54 (0.20-0.80) | 0% | 66 | 2.50 | 5.00 | 4.76 |
| Gemma 4 | balanced | 100% | 8 | 98% | 0.68 | 0.60 (0.18-0.83) | 0% | 66 | 2.75 | 4.82 | 4.62 |
| Gemma 4 | slightly-creative | 99% | 8 | 100% | 0.69 | 0.62 (0.29-0.84) | 0% | 65 | 3.00 | 5.00 | 4.71 |
| Gemma 4 | creative | 96% | 8 | 100% | 0.68 | 0.61 (0.30-0.87) | 0% | 66 | 2.75 | 5.00 | 4.62 |
| Gemma 4 | most-creative | 99% | 8 | 100% | 0.74 | 0.66 (0.23-0.91) | 0% | 66 | 2.25 | 5.00 | 4.33 |
| Gemma 4 (dev manifest) | most-predictable | 100% | 8 | 20% | 0.20 | 0.00 (0.00-0.00) | 0% | 66 | 3.00 | 5.00 | 4.71 |
| Gemma 4 (dev manifest) | predictable | 100% | 8 | 83% | 0.44 | 0.38 (0.10-0.72) | 0% | 65 | 2.75 | 5.00 | 4.62 |
| Gemma 4 (dev manifest) | slightly-predictable | 100% | 8 | 100% | 0.59 | 0.50 (0.20-0.80) | 0% | 66 | 3.00 | 5.00 | 4.71 |
| Gemma 4 (dev manifest) | balanced | 98% | 8 | 100% | 0.66 | 0.58 (0.23-0.80) | 0% | 67 | 2.50 | 5.00 | 4.67 |
| Gemma 4 (dev manifest) | slightly-creative | 100% | 8 | 100% | 0.72 | 0.65 (0.17-0.88) | 0% | 67 | 2.50 | 4.91 | 4.67 |
| Gemma 4 (dev manifest) | creative | 95% | 8 | 100% | 0.74 | 0.68 (0.35-0.93) | 0% | 67 | 2.75 | 4.91 | 4.29 |
| Gemma 4 (dev manifest) | most-creative | 93% | 8 | 100% | 0.83 | 0.76 (0.38-0.92) | 0% | 67 | 1.75 | 4.64 | 3.90 |
| Gemma 4 (T=1.25/1.40/1.55 override) | most-predictable | 100% | 8 | 20% | 0.20 | 0.00 (0.00-0.00) | 0% | 66 | 3.00 | 5.00 | 4.71 |
| Gemma 4 (T=1.25/1.40/1.55 override) | predictable | 99% | 8 | 83% | 0.44 | 0.42 (0.10-0.70) | 0% | 66 | 2.50 | 5.00 | 4.76 |
| Gemma 4 (T=1.25/1.40/1.55 override) | slightly-predictable | 100% | 8 | 98% | 0.61 | 0.52 (0.19-0.79) | 0% | 66 | 2.75 | 5.00 | 4.86 |
| Gemma 4 (T=1.25/1.40/1.55 override) | balanced | 96% | 8 | 100% | 0.64 | 0.58 (0.23-0.80) | 0% | 66 | 2.50 | 5.00 | 4.48 |
| Gemma 4 (T=1.25/1.40/1.55 override) | slightly-creative | 98% | 8 | 100% | 0.72 | 0.64 (0.17-0.88) | 0% | 66 | 2.50 | 4.91 | 4.38 |
| Gemma 4 (T=1.25/1.40/1.55 override) | creative | 98% | 8 | 100% | 0.74 | 0.67 (0.26-0.86) | 0% | 66 | 2.75 | 4.82 | 4.43 |
| Gemma 4 (T=1.25/1.40/1.55 override) | most-creative | 93% | 8 | 100% | 0.78 | 0.72 (0.28-0.92) | 0% | 67 | 2.75 | 4.73 | 4.00 |

## Cases

8 of 21 cases pass every check in every response of every run.

| Case | Category | Aion Instruct | Gemini Nano v3 | Gemma 4 | Gemma 4 (dev manifest) | Gemma 4 (T=1.25/1.40/1.55 override) |
| --- | --- | --- | --- | --- | --- | --- |
| det-01 | deterministic | 91% | 100% | 100% | 100% | 100% |
| det-02 | deterministic | 97% | 100% | 100% | 100% | 100% |
| det-03 | deterministic | 100% | 100% | 97% | 100% | 100% |
| json-01 | structured | 100% | 100% | 83% | 80% | 71% |
| json-02 | structured | 100% | 100% | 100% | 100% | 100% |
| json-03 | structured | 100% | 100% | 100% | 100% | 97% |
| inst-01 | instructions | 100% | 100% | 100% | 97% | 97% |
| inst-02 | instructions | 100% | 100% | 100% | 100% | 100% |
| inst-03 | instructions | 100% | 100% | 100% | 100% | 100% |
| inst-04 | instructions | 100% | 100% | 100% | 97% | 100% |
| inst-05 | instructions | 100% | 100% | 100% | 97% | 100% |
| inst-06 | instructions | 97% | 100% | 100% | 100% | 100% |
| inst-07 | instructions | 100% | 100% | 100% | 100% | 100% |
| write-01 | writing | 97% | 100% | 100% | 97% | 97% |
| write-02 | writing | 97% | 100% | 100% | 97% | 100% |
| write-03 | writing | 100% | 100% | 100% | 100% | 100% |
| write-04 | writing | 100% | 100% | 100% | 100% | 100% |
| create-01 | creative | 100% | 100% | 97% | 97% | 100% |
| create-02 | creative | 97% | 100% | 100% | 97% | 91% |
| create-03 | creative | 100% | 100% | 100% | 100% | 100% |
| create-04 | creative | 100% | 100% | 100% | 100% | 100% |

## Failures

| Run | Case | Failed | Checks / error | Sample |
| --- | --- | --- | --- | --- |
| Aion Instruct | det-01 | 3/35 | equals | billing |
| Aion Instruct | det-02 | 1/35 | equals | 1403-02-23 |
| Aion Instruct | inst-06 | 1/35 | equals | Anmeldung |
| Aion Instruct | write-01 | 1/35 | includes | Pool closed on Tuesday and Wednesday for maintenance. It reopens Thursday at 7 AM. |
| Aion Instruct | write-02 | 1/35 | includes | - The river cleanup will be moved to Sunday morning due to rain. - Bring your own gloves; gloves and bags are provided. |
| Aion Instruct | create-02 | 1/35 | lines | Rain taps on the glass, soft and low, A quiet hush the city draws. Umbrella stands like sentinel, Shadows stretch, the w |
| Gemma 4 | det-03 | 1/35 | equals | negative |
| Gemma 4 | json-01 | 6/35 | fields | {"title": "Accra JavaScript meetup", "date": "2026-05-09", "city": "Accra", "online": false} |
| Gemma 4 | create-01 | 1/35 | lines | ToolShare Hub, Your neighborhood's toolkit for a better future. |
| Gemma 4 (dev manifest) | json-01 | 7/35 | fields | {"title": "Accra JavaScript meetup", "date": "2026-05-09", "city": "Accra", "online": false} |
| Gemma 4 (dev manifest) | inst-01 | 1/35 | includes | La biblioteca cierra lunes por inventario y reabre martelo a las 9. Ahora. |
| Gemma 4 (dev manifest) | inst-04 | 1/35 | includes | Night mode behavior now mirrors system settings and can be customized in Settings. |
| Gemma 4 (dev manifest) | inst-05 | 1/35 | includes | Design Review Moved - New Time Moved! |
| Gemma 4 (dev manifest) | write-01 | 1/35 | includes | Please mark your calendar our pool will be closed today and tomorrow for some welcome maintenance. We can eagerly await  |
| Gemma 4 (dev manifest) | write-02 | 1/35 | includes | - The river cleanup has been rescheduled to Sunday morning due to rain. - Participants are required to bring their own g |
| Gemma 4 (dev manifest) | create-01 | 1/35 | lines | ToolTrio Community Library is the neighborhood toolkit for building and tinkering. |
| Gemma 4 (dev manifest) | create-02 | 1/35 | maxWords, lines | **Poem** A soothing rain on your screen today, To ease your mind in silver grey. Inside, I work as you will be, A comfor |
| Gemma 4 (T=1.25/1.40/1.55 override) | json-01 | 10/35 | fields | {"title": "Accra JavaScript meetup", "date": "2026-05-09", "city": "Accra", "online": false} |
| Gemma 4 (T=1.25/1.40/1.55 override) | json-03 | 1/35 | json | {"items": [{"name": "oat flat white", "quantity": 2}, {"name": "cardamom bun", "quantity": 3}], "pickupName": null} |
| Gemma 4 (T=1.25/1.40/1.55 override) | inst-01 | 1/35 | includes | La biblioteca cierra el lunes por inventario y reabre martés a las 9:00. |
| Gemma 4 (T=1.25/1.40/1.55 override) | write-01 | 1/35 | includes | We'll be closed Tues and Wed for some pool fun maintenance. We open again Thursday bright and early at 7:00 AM! |
| Gemma 4 (T=1.25/1.40/1.55 override) | create-02 | 3/35 | maxWords, lines | **Option 1 (Cozy & Calm):** Raindrops dance on window panes so bright, A gentle rhythm, day by quiet day. Curl up inside |
