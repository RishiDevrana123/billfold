# MODEL_TIERS

Billfold does not recommend “the cheapest model”. It recommends **the cheapest model that clears the quality bar for the task**. This file is the public definition of that bar.

Source for base scores: [Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models), checked **11 December 2026**. Task overrides are a product judgement, documented below. The code is in [`shared/tiers.js`](shared/tiers.js).

---

## The four bands

| Band | Label | Meaning | Typical use |
| ---: | --- | --- | --- |
| 4 | Frontier | Closest to the quality ceiling. Use when quality is non-negotiable. | Hard reasoning, agentic coding, high-stakes support |
| 3 | Strong | Good enough for most production work, at a fraction of frontier prices. | Normal chat, RAG, summarisation, batch classification |
| 2 | Capable | Fine for narrow, checked jobs. Expect a visible quality drop on hard inputs. | Tagging, extraction, simple support triage |
| 1 | Budget | Only for simple, high-volume work where errors are cheap to catch. | Formatting, routing, low-risk bulk classification |

### Base band from the Intelligence Index

| AA Intelligence Index | Base band |
| --- | --- |
| ≥ 50 | 4 — Frontier |
| 30–49 | 3 — Strong |
| 15–29 | 2 — Capable |
| < 15 | 1 — Budget |
| no score in the stored snapshot | 2 — Capable (neutral default) |

The thresholds are deliberately blunt. They create four useful buckets rather than a false precision ranking.

---

## Task minimums

These are the **absolute floor** for “this model can do the job at all”, independent of the user's quality setting.

| Task | Floor | Why |
| --- | ---: | --- |
| Chat assistant | 2 | A budget model can handle simple chat, but support needs to follow policy and stay grounded. |
| Classification / extraction | 1 | Errors are usually cheap to catch and the output schema is narrow. |
| Summarisation | 2 | A weak model loses the point or invents one. |
| Code generation | 2 | Syntax and reasoning failures are expensive. |
| RAG / Q&A | 2 | Must follow retrieved context and avoid blending sources. |
| Agentic / multi-step | 2 | Tool use compounds errors; budget models are not reliable enough. |

The user's quality choice maps to:

| Quality choice | Required tier |
| --- | --- |
| Must stay frontier | 4 |
| Good enough is fine | 3 |
| Cheapest that works | the task floor above |

So “cheapest that works” for classification can use band 1. “Cheapest that works” for RAG cannot.

---

## Quality-gap guard

A tier floor alone still allowed a bad recommendation in early testing: a user on GPT-6.2 Astra asking for “good” chat was offered a budget model because it technically cleared band 3. The saving was 99% and the product was lying about “good”.

The engine now limits how far the Artificial Analysis score may fall relative to the **current model**:

| Quality choice | Maximum AA drop |
| --- | ---: |
| Must stay frontier | 10 points |
| Good enough is fine | 15 points |
| Cheapest that works | no cap (the user has said price wins after the floor) |

If the current model has no score, or a candidate has no score:

- `cheapest`: score-less candidates are allowed.
- `frontier` / `good`: score-less candidates are **not** allowed, because the engine cannot verify the drop.

This is a product safety rail, not a scientific claim. It is documented so a reviewer can disagree with it.

---

## Task-specific overrides

Base bands are not enough. A model can be strong generally and weak at a specific job. Overrides are listed in `shared/tiers.js` and summarised here:

| Model | Override | Rationale |
| --- | --- | --- |
| GPT-6 Luna | Code 1, agentic 1 | Fast, cheap, but unreliable on multi-step code and tools. |
| Claude Haiku 5.5 | Code 2, agentic 2 | Strong writer for its price, but below frontier reliability for code/agents. |
| Gemini 3.8 Flash | Chat/class/summ/code/RAG 3, agentic 2 | Strong all-round mid-tier; agentic reliability lags. |
| Qwen3.8 27B | All tasks 2 | Open-weight mid-tier; no AA snapshot in this catalogue. |
| DeepSeek V4.1 Flash | Code 2, agentic 2 | Cheap and capable, but not a coding/agent ceiling. |
| DeepSeek V4 Pro | Code 2, agentic 2 | Proxy score understates code, but still not frontier. |
| Mistral Large 4 | Code 1, agentic 1 | General chat model, not a coding/agent model despite the “Large” name. |
| GPT-OSS 120B | Classification 2 | Narrow classification is more reliable than its general index suggests. |
| GPT-OSS 20B | Classification 1 | Small open-weight model; bulk tagging only. |
| Ministral 3 14B | Classification 2 | Edge model; narrow extraction/tagging only. |

Everything else uses its base band.

---

## Full matrix

`4` = Frontier, `3` = Strong, `2` = Capable, `1` = Budget.

| Model | Provider | Chat | Class. | Summ. | Code | RAG | Agentic |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT-6.2 Astra | OpenAI | 4 | 4 | 4 | 4 | 4 | 4 |
| GPT-6.2 Sol | OpenAI | 4 | 4 | 4 | 4 | 4 | 4 |
| GPT-6.1 Terra | OpenAI | 4 | 4 | 4 | 4 | 4 | 4 |
| GPT-6 Luna | OpenAI | 2 | 2 | 2 | 1 | 2 | 1 |
| Claude Fable 5.2 | Anthropic | 4 | 4 | 4 | 4 | 4 | 4 |
| Claude Opus 5.5 | Anthropic | 4 | 4 | 4 | 4 | 4 | 4 |
| Claude Sonnet 5.5 | Anthropic | 4 | 4 | 4 | 4 | 4 | 4 |
| Claude Haiku 5.5 | Anthropic | 3 | 3 | 3 | 2 | 3 | 2 |
| Gemini 4 Carbon | Google | 4 | 4 | 4 | 4 | 4 | 4 |
| Gemini 4 Neon | Google | 4 | 4 | 4 | 4 | 4 | 4 |
| Gemini 3.8 Flash | Google | 3 | 3 | 3 | 3 | 3 | 2 |
| Gemini 3.5 Flash-Lite | Google | 1 | 1 | 1 | 1 | 1 | 1 |
| Mistral Large 4 | Mistral | 2 | 2 | 2 | 1 | 2 | 1 |
| Mistral Small 4 | Mistral | 1 | 1 | 1 | 1 | 1 | 1 |
| Ministral 3 14B | Mistral | 2 | 2 | 2 | 2 | 2 | 2 |
| Ministral 3 3B | Mistral | 2 | 2 | 2 | 2 | 2 | 2 |
| DeepSeek V4 Pro | DeepSeek | 2 | 2 | 2 | 2 | 2 | 2 |
| DeepSeek V4.1 Flash | DeepSeek | 3 | 3 | 3 | 2 | 3 | 2 |
| GPT-OSS 120B | Groq | 1 | 2 | 1 | 1 | 1 | 1 |
| Qwen3.8 27B | Groq | 2 | 2 | 2 | 2 | 2 | 2 |
| GPT-OSS 20B | Groq | 2 | 1 | 2 | 2 | 2 | 2 |

> The matrix is generated from the same code the app uses. If you spot a model with no index scoring band 2 by default, that is intentional: it is a neutral placeholder, and the quality-gap guard blocks it from `frontier`/`good` recommendations when the current model has a real score.

---

## How a recommendation is chosen

For each workload line:

1. Compute the required tier from the user's quality choice and task.
2. Keep models whose task tier ≥ required.
3. For `frontier`/`good`, drop models whose AA score is more than 10/15 points below the current model.
4. Drop models that cost more than the current model at standard list price. Billfold does not recommend an “upgrade” as a cost saving.
5. Sort the rest by monthly list cost.
6. Recommend the cheapest.

If the list is empty, keep the current model and set a quality warning. The report may still show savings from caching, batch or routing, but not from a fake downgrade.

---

## Worked example

A support workload on **GPT-6.2 Astra** (AA 62), task `chat`, quality `good`:

- Required tier: 3.
- Max AA drop: 15 → candidates must score ≥ 47.
- Eligible mid-tier models include GPT-6.1 Terra (51), Claude Sonnet 5.5 (55), Gemini 3.8 Flash (3), etc.
- GPT-6.1 Terra at $1/$5 is the cheapest eligible model.
- Recommendation: GPT-6.1 Terra. Not a $0.10 budget model, even though that would be cheaper, because the quality gap would be 34 points.

A classification job with quality `cheapest`, task `classification`:

- Required tier: 1.
- No AA cap.
- Ministral 3 3B at $0.10/$0.10 is eligible and cheap.
- Recommendation: Ministral 3 3B, with a visible “Capable” tier and a note that errors are cheap to catch. This is the intended use of `cheapest`.

---

## Limitations

- Public benchmark scores are not the customer's eval set.
- A model can have a high general index and fail a narrow domain task.
- The score-less neutral default (band 2) is a convenience, not a measurement.
- Overrides are hand-written and should be revisited when providers release new models.
- The engine does not yet model context-window limits. A 256K Mistral model could be recommended for a workload with 300K average input tokens; the UI does not block it. This is a known gap.
- Tier labels describe quality bands, not price bands. A band-4 model can be cheaper than another band-4 model.
