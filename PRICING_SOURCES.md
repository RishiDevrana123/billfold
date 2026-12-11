# PRICING SOURCES

All prices are **USD per 1,000,000 tokens**, standard tier, short-context rates, checked on **11 December 2026**. The machine-readable source of truth is [`shared/models.js`](shared/models.js); every entry carries its own `pricingUrl`.

> **How to read this file.** Input and output are list prices. “Cached” is the provider's discounted rate for a repeated input prefix, where one is published. “Batch” is the batch-API rate, where one is published. A dash means the provider does not publish that rate, so the engine does not invent a discount.

---

## Source URLs

| Provider | Official pricing page | Used for |
| --- | --- | --- |
| OpenAI | <https://platform.openai.com/docs/pricing> | All OpenAI list, cached and batch prices |
| Anthropic | <https://www.anthropic.com/pricing> | All Anthropic prices |
| Google Gemini | <https://ai.google.dev/gemini-api/docs/pricing> | Gemini list, cache and batch prices |
| Mistral | <https://mistral.ai/pricing> | Mistral list and cache prices |
| DeepSeek | <https://api-docs.deepseek.com/quick_start/pricing> | DeepSeek peak/off-peak and cache-hit prices |
| Groq | <https://console.groq.com/docs/models> | Groq per-model prices, caching and batch |
| Artificial Analysis | <https://artificialanalysis.ai/leaderboards/models> | Intelligence Index used for quality bands |

Provider documentation links for model-specific caveats are also stored per model and rendered in the report (“Provider pricing page”).

---

## OpenAI

Source: <https://platform.openai.com/docs/pricing> · checked 2026-12-11

| Model | Role | Input | Output | Cached input | Batch input | Batch output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| GPT-6.2 Astra | Flagship | $8.00 | $40.00 | $0.40 | $4.00 | $20.00 | Short-context standard rate; long context and fast mode cost more. |
| GPT-6.2 Sol | Mid-tier | $2.00 | $10.00 | $0.10 | $1.00 | $5.00 | Default workhorse. |
| GPT-6.1 Terra | Mid-tier | $1.00 | $5.00 | $0.05 | $0.50 | $2.50 | Older generation; still clears the frontier band. |
| GPT-6 Luna | Small | $0.10 | $0.50 | $0.01 | $0.05 | $0.25 | Narrow, checked tasks only. |

**Assumptions**

- Cache write premium is entered in the catalogue but **not used by the engine**, because the report models steady-state cached reads and does not want to overstate first-call savings.
- Batch is 50% of list on these models.
- Long-context surcharges are not included. The report says so.

---

## Anthropic

Source: <https://www.anthropic.com/pricing> · checked 2026-12-11

| Model | Role | Input | Output | Cache read | Cache write | Batch input | Batch output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Claude Fable 5.2 | Flagship | $8.00 | $40.00 | $0.20 | $10.00 | $4.00 | $20.00 | Long-running agentic work. |
| Claude Opus 5.5 | Flagship | $4.00 | $20.00 | $0.20 | $5.00 | $2.00 | $10.00 | Daily-driver frontier tier for coding and agents. |
| Claude Sonnet 5.5 | Mid-tier | $2.00 | $10.00 | $0.10 | $2.50 | $1.00 | $5.00 | High-performance mid tier. |
| Claude Haiku 5.5 | Small | $0.10 | $0.50 | $0.01 | $0.125 | $0.05 | $0.25 | Prices shown for prompts ≤100K tokens; above 100K input is $0.50 / $2.50. |

**Assumptions**

- Cache reads are the published 0.1× input rate; cache writes are the published premium and are not used in the engine.
- Batch is 50% off list.
- Haiku's >100K context surcharge is **not** modelled. A workload above 100K average input tokens will be under-costed. This is called out in the model note.

---

## Google Gemini

Source: <https://ai.google.dev/gemini-api/docs/pricing> · checked 2026-12-11

| Model | Role | Input | Output | Cached input | Batch input | Batch output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Gemini 4 Carbon | Flagship | $4.00 | $20.00 | $0.20 | $2.00 | $10.00 | Reasoning flagship; implicit caching. |
| Gemini 4 Neon | Mid-tier | $3.00 | $15.00 | $0.15 | $1.50 | $7.50 | Frontier-level intelligence at a lower price than Carbon. |
| Gemini 3.8 Flash | Mid-tier | $0.75 | $3.75 | $0.075 | $0.375 | $1.875 | **Promotional rate through 2026-12-31; doubles on 2027-01-01.** |
| Gemini 3.5 Flash-Lite | Small | $0.30 | $2.50 | $0.03 | $0.15 | $1.25 | High-volume data processing. |

**Assumptions**

- Google's implicit caching has no cache-write price; `cacheWrite` is `null`.
- Batch is 50% of list.
- The Gemini 3.8 Flash promotion is used as the current price and labelled in the report. A 2027 quote should use double these figures.

---

## Mistral

Source: <https://mistral.ai/pricing> · checked 2026-12-11

| Model | Role | Input | Output | Cached input | Batch input | Batch output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Mistral Large 4 | Flagship | $0.70 | $2.10 | $0.07 | $0.35 | $1.05 | Cheapest flagship-brand model in the catalogue, but not frontier quality. |
| Mistral Small 4 | Mid-tier | $0.15 | $0.60 | — | $0.075 | $0.30 | No published cached-input rate on the API pricing table. |
| Ministral 3 14B | Mid-tier | $0.20 | $0.20 | — | $0.10 | $0.10 | Edge-sized open model. |
| Ministral 3 3B | Small | $0.10 | $0.10 | — | $0.05 | $0.05 | Smallest paid Mistral tier. |

**Assumptions**

- The engine models a **50% batch discount** for Mistral. Re-verify the current batch policy before relying on it for a contract; the official pricing table is the source.
- No cache rate is assumed where none is published.
- Context window is 256K for these models, lower than the 1M-class flagships. The report does not yet block workloads that exceed a model's context window.

---

## DeepSeek

Source: <https://api-docs.deepseek.com/quick_start/pricing> · checked 2026-12-11

| Model | Role | Input (peak) | Output (peak) | Cache hit | Off-peak | Batch |
| --- | --- | ---: | ---: | ---: | --- | --- |
| DeepSeek V4 Pro | Flagship | $1.32 | $3.96 | $0.044 | Half price | No batch API published |
| DeepSeek V4.1 Flash | Mid-tier | $0.30 | $1.20 | $0.006 | Half price | No batch API published |

**Assumptions**

- The engine uses **peak-hour** prices, which is conservative. Off-peak is half price but is not modelled because it depends on when the customer's traffic runs.
- Cache hits are automatic and billed at the published cache-hit rate.
- DeepSeek publishes no batch API, so the batch lever is zero. Do not infer a discount from the off-peak rate.

---

## Groq (open-weight models)

Source: <https://console.groq.com/docs/models> · checked 2026-12-11

| Model | Role | Input | Output | Cached input | Batch input | Batch output | Notes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| GPT-OSS 120B | Flagship | $0.33 | $0.71 | $0.165 | $0.165 | $0.355 | Batch is 50% but **does not stack** with prompt caching. |
| Qwen3.8 27B | Mid-tier | $0.80 | $4.00 | — | $0.40 | $2.00 | No prompt-caching discount listed. |
| GPT-OSS 20B | Small | $0.17 | $0.36 | $0.085 | $0.085 | $0.18 | Cheapest hosted open-weight option here; caching at 50% off input. |

**Assumptions**

- Groq's explicit policy that batch and caching do not stack is encoded as `batchCacheRead === batchInput`. This is the most important provider-specific rule in the engine.
- Llama models on Groq are contact-sales and are deliberately excluded from the catalogue.
- Open-weight models score low on general intelligence benchmarks. The tier matrix reflects that; they are not recommended for frontier work.

---

## Quality scores

Source: <https://artificialanalysis.ai/leaderboards/models> · checked 2026-12-11

| Model | AA Intelligence Index | Base band |
| --- | ---: | --- |
| Claude Fable 5.2 | 65 | 4 Frontier |
| GPT-6.2 Astra | 62 | 4 Frontier |
| Gemini 4 Neon | 62 | 4 Frontier |
| Gemini 4 Carbon | 60 | 4 Frontier |
| Claude Opus 5.5 | 59 | 4 Frontier |
| GPT-6.2 Sol | 57 | 4 Frontier |
| Claude Sonnet 5.5 | 55 | 4 Frontier |
| Gemini 4 Hydrogen | 54 | 4 Frontier |
| GPT-6.1 Terra | 51 | 4 Frontier |
| Claude Haiku 5.5 | 37 | 3 Strong |
| DeepSeek V4.1 Flash | 32 | 3 Strong |
| GPT-6 Luna | 28 | 2 Capable |
| Mistral Large 4 | 26 | 2 Capable |
| DeepSeek V4 Pro | 23 | 2 Capable |
| Gemini 3.5 Flash-Lite | 12 | 1 Budget |
| GPT-OSS 120B | 4 | 1 Budget |
| Mistral Small 4 | 4 | 1 Budget |

Gemini 4 Hydrogen is listed in the AA table but is not in the price book, so it cannot be recommended. Gemini 3.8 Flash, Ministral 14B/3B and Qwen3.8 27B have no index in the stored snapshot; they use task overrides or the neutral default (band 2). See [MODEL_TIERS.md](MODEL_TIERS.md).

---

## What is deliberately excluded

- Taxes, card fees and currency conversion.
- Enterprise negotiated discounts and committed-use rates (except the explicit Meterline 20% lever).
- Long-context surcharges and above-100K Anthropic pricing.
- Cache-write premiums on the first call.
- Retries, failed requests, evaluation traffic and duplicate prompts.
- Fine-tuning, embeddings, image/audio tokens and tool-use fees.
- Provider price changes after 11 December 2026.

## Maintenance

1. Update the model row in `shared/models.js`.
2. Update this table.
3. Run `npm test` — the engine tests will catch broken numbers in the sample workload if a price is obviously wrong.
4. Update the “checked” date in the app footer, README and this file.
5. If a provider changes a cache/batch rule, encode it in the model row (`cacheRead`, `batchCacheRead`) and add a test.
