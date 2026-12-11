/**
 * Price book. All token prices are USD per 1,000,000 tokens, standard tier,
 * short-context rates, checked 2026-12-11. Every entry carries the official
 * pricing page it came from. See PRICING_SOURCES.md for the full table.
 *
 * cacheRead: price of a cached input token (prompt caching)
 * batchInput / batchOutput: provider batch-API rate, when offered
 * batchCacheRead: batch rate for cached input; when a provider says caching
 *   and batching do not stack (Groq), this equals batchInput.
 */

const OPENAI_PRICING = "https://platform.openai.com/docs/pricing";
const ANTHROPIC_PRICING = "https://www.anthropic.com/pricing";
const GOOGLE_PRICING = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_PRICING = "https://mistral.ai/pricing";
const DEEPSEEK_PRICING = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_PRICING = "https://console.groq.com/docs/models";
const AA = "https://artificialanalysis.ai/leaderboards/models";

/**
 * @typedef {Object} Model
 * @property {string} id
 * @property {string} provider
 * @property {string} name
 * @property {"Flagship"|"Mid-tier"|"Small"} role
 * @property {number} input
 * @property {number} output
 * @property {number|null} cacheRead
 * @property {number|null} cacheWrite
 * @property {number|null} batchInput
 * @property {number|null} batchOutput
 * @property {number|null} batchCacheRead
 * @property {number|null} aaIndex Artificial Analysis Intelligence Index, 2026-12-11
 * @property {number} contextK
 * @property {string} pricingUrl
 * @property {string} qualityUrl
 * @property {string} note
 */

/** @type {Model[]} */
export const MODELS = [
  // ── OpenAI ────────────────────────────────────────────────────────────────
  {
    id: "gpt-6.2-astra",
    provider: "openai",
    name: "GPT-6.2 Astra",
    role: "Flagship",
    input: 8,
    output: 40,
    cacheRead: 0.4,
    cacheWrite: 10,
    batchInput: 4,
    batchOutput: 20,
    batchCacheRead: 0.2,
    aaIndex: 62,
    contextK: 1000,
    pricingUrl: OPENAI_PRICING,
    qualityUrl: AA,
    note: "Short-context standard rate; long context and fast mode cost more.",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    role: "Mid-tier",
    input: 2,
    output: 10,
    cacheRead: 0.1,
    cacheWrite: 2.5,
    batchInput: 1,
    batchOutput: 5,
    batchCacheRead: 0.05,
    aaIndex: 57,
    contextK: 1000,
    pricingUrl: OPENAI_PRICING,
    qualityUrl: AA,
    note: "The default workhorse tier in OpenAI's current line-up.",
  },
  {
    id: "gpt-6.1-terra",
    provider: "openai",
    name: "GPT-6.1 Terra",
    role: "Mid-tier",
    input: 1,
    output: 5,
    cacheRead: 0.05,
    cacheWrite: 1.25,
    batchInput: 0.5,
    batchOutput: 2.5,
    batchCacheRead: 0.025,
    aaIndex: 51,
    contextK: 1000,
    pricingUrl: OPENAI_PRICING,
    qualityUrl: AA,
    note: "Older generation than 6.2, but still clears the frontier band.",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    role: "Small",
    input: 0.1,
    output: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    batchInput: 0.05,
    batchOutput: 0.25,
    batchCacheRead: 0.005,
    aaIndex: 28,
    contextK: 1000,
    pricingUrl: OPENAI_PRICING,
    qualityUrl: AA,
    note: "Fast and cheap; fine for narrow, checked tasks.",
  },

  // ── Anthropic ─────────────────────────────────────────────────────────────
  {
    id: "claude-fable-5.2",
    provider: "anthropic",
    name: "Claude Fable 5.2",
    role: "Flagship",
    input: 8,
    output: 40,
    cacheRead: 0.2,
    cacheWrite: 10,
    batchInput: 4,
    batchOutput: 20,
    batchCacheRead: 0.1,
    aaIndex: 65,
    contextK: 1000,
    pricingUrl: ANTHROPIC_PRICING,
    qualityUrl: AA,
    note: "Frontier model for long-running agentic work.",
  },
  {
    id: "claude-opus-5.5",
    provider: "anthropic",
    name: "Claude Opus 5.5",
    role: "Flagship",
    input: 4,
    output: 20,
    cacheRead: 0.2,
    cacheWrite: 5,
    batchInput: 2,
    batchOutput: 10,
    batchCacheRead: 0.1,
    aaIndex: 59,
    contextK: 1000,
    pricingUrl: ANTHROPIC_PRICING,
    qualityUrl: AA,
    note: "Anthropic's daily-driver frontier tier for coding and agents.",
  },
  {
    id: "claude-sonnet-5.5",
    provider: "anthropic",
    name: "Claude Sonnet 5.5",
    role: "Mid-tier",
    input: 2,
    output: 10,
    cacheRead: 0.1,
    cacheWrite: 2.5,
    batchInput: 1,
    batchOutput: 5,
    batchCacheRead: 0.05,
    aaIndex: 55,
    contextK: 1000,
    pricingUrl: ANTHROPIC_PRICING,
    qualityUrl: AA,
    note: "High-performance mid tier; still in the frontier band.",
  },
  {
    id: "claude-haiku-5.5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    role: "Small",
    input: 0.1,
    output: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    batchInput: 0.05,
    batchOutput: 0.25,
    batchCacheRead: 0.005,
    aaIndex: 37,
    contextK: 1000,
    pricingUrl: ANTHROPIC_PRICING,
    qualityUrl: AA,
    note: "Prices shown for prompts ≤100K tokens; >100K input is $0.50 / $2.50.",
  },

  // ── Google ────────────────────────────────────────────────────────────────
  {
    id: "gemini-4-carbon",
    provider: "google",
    name: "Gemini 4 Carbon",
    role: "Flagship",
    input: 4,
    output: 20,
    cacheRead: 0.2,
    cacheWrite: null,
    batchInput: 2,
    batchOutput: 10,
    batchCacheRead: 0.1,
    aaIndex: 60,
    contextK: 1000,
    pricingUrl: GOOGLE_PRICING,
    qualityUrl: AA,
    note: "Reasoning flagship; implicit caching only.",
  },
  {
    id: "gemini-4-neon",
    provider: "google",
    name: "Gemini 4 Neon",
    role: "Mid-tier",
    input: 3,
    output: 15,
    cacheRead: 0.15,
    cacheWrite: null,
    batchInput: 1.5,
    batchOutput: 7.5,
    batchCacheRead: 0.075,
    aaIndex: 62,
    contextK: 1000,
    pricingUrl: GOOGLE_PRICING,
    qualityUrl: AA,
    note: "Frontier-level intelligence at a lower price than Carbon.",
  },
  {
    id: "gemini-3.8-flash",
    provider: "google",
    name: "Gemini 3.8 Flash",
    role: "Mid-tier",
    input: 0.75,
    output: 3.75,
    cacheRead: 0.075,
    cacheWrite: null,
    batchInput: 0.375,
    batchOutput: 1.875,
    batchCacheRead: 0.0375,
    aaIndex: null,
    contextK: 1000,
    pricingUrl: GOOGLE_PRICING,
    qualityUrl: "https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash",
    note: "Promotional rate through 2026-12-31; doubles on 2027-01-01.",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    name: "Gemini 3.5 Flash-Lite",
    role: "Small",
    input: 0.3,
    output: 2.5,
    cacheRead: 0.03,
    cacheWrite: null,
    batchInput: 0.15,
    batchOutput: 1.25,
    batchCacheRead: 0.015,
    aaIndex: 12,
    contextK: 1000,
    pricingUrl: GOOGLE_PRICING,
    qualityUrl: AA,
    note: "High-volume, low-cost tier for simple data processing.",
  },

  // ── Mistral ───────────────────────────────────────────────────────────────
  {
    id: "mistral-large-4",
    provider: "mistral",
    name: "Mistral Large 4",
    role: "Flagship",
    input: 0.7,
    output: 2.1,
    cacheRead: 0.07,
    cacheWrite: null,
    batchInput: 0.35,
    batchOutput: 1.05,
    batchCacheRead: 0.035,
    aaIndex: 26,
    contextK: 256,
    pricingUrl: MISTRAL_PRICING,
    qualityUrl: AA,
    note: "Cheapest frontier-brand flagship in the catalogue, but not frontier quality.",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    name: "Mistral Small 4",
    role: "Mid-tier",
    input: 0.15,
    output: 0.6,
    cacheRead: null,
    cacheWrite: null,
    batchInput: 0.075,
    batchOutput: 0.3,
    batchCacheRead: null,
    aaIndex: 4,
    contextK: 256,
    pricingUrl: MISTRAL_PRICING,
    qualityUrl: AA,
    note: "No published cached-input rate on the API pricing table.",
  },
  {
    id: "ministral-3-14b",
    provider: "mistral",
    name: "Ministral 3 14B",
    role: "Mid-tier",
    input: 0.2,
    output: 0.2,
    cacheRead: null,
    cacheWrite: null,
    batchInput: 0.1,
    batchOutput: 0.1,
    batchCacheRead: null,
    aaIndex: null,
    contextK: 256,
    pricingUrl: MISTRAL_PRICING,
    qualityUrl: "https://docs.mistral.ai/models/",
    note: "Edge-sized open model served by Mistral.",
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    name: "Ministral 3 3B",
    role: "Small",
    input: 0.1,
    output: 0.1,
    cacheRead: null,
    cacheWrite: null,
    batchInput: 0.05,
    batchOutput: 0.05,
    batchCacheRead: null,
    aaIndex: null,
    contextK: 256,
    pricingUrl: MISTRAL_PRICING,
    qualityUrl: "https://docs.mistral.ai/models/",
    note: "The smallest paid Mistral tier. Use only for narrow tasks.",
  },

  // ── DeepSeek ──────────────────────────────────────────────────────────────
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro",
    role: "Flagship",
    input: 1.32,
    output: 3.96,
    cacheRead: 0.044,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    batchCacheRead: null,
    aaIndex: 23,
    contextK: 1000,
    pricingUrl: DEEPSEEK_PRICING,
    qualityUrl: AA,
    note: "Peak-hour rate. Off-peak is half; no batch API discount is published.",
  },
  {
    id: "deepseek-v4.1-flash",
    provider: "deepseek",
    name: "DeepSeek V4.1 Flash",
    role: "Mid-tier",
    input: 0.3,
    output: 1.2,
    cacheRead: 0.006,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    batchCacheRead: null,
    aaIndex: 32,
    contextK: 1000,
    pricingUrl: DEEPSEEK_PRICING,
    qualityUrl: AA,
    note: "Peak-hour rate; cache hits are automatic and billed at $0.006/M.",
  },

  // ── Groq (open-weight models) ─────────────────────────────────────────────
  {
    id: "gpt-oss-120b",
    provider: "groq",
    name: "GPT-OSS 120B",
    role: "Flagship",
    input: 0.33,
    output: 0.71,
    cacheRead: 0.165,
    cacheWrite: null,
    batchInput: 0.165,
    batchOutput: 0.355,
    batchCacheRead: 0.165,
    aaIndex: 4,
    contextK: 131,
    pricingUrl: GROQ_PRICING,
    qualityUrl: AA,
    note: "Open-weight; Groq caching gives 50% off cached input, batch is 50% but does not stack with cache.",
  },
  {
    id: "qwen3.8-27b",
    provider: "groq",
    name: "Qwen3.8 27B",
    role: "Mid-tier",
    input: 0.8,
    output: 4,
    cacheRead: null,
    cacheWrite: null,
    batchInput: 0.4,
    batchOutput: 2,
    batchCacheRead: null,
    aaIndex: null,
    contextK: 131,
    pricingUrl: GROQ_PRICING,
    qualityUrl: "https://console.groq.com/docs/models",
    note: "Open-weight Qwen served on Groq. No prompt-caching discount listed.",
  },
  {
    id: "gpt-oss-20b",
    provider: "groq",
    name: "GPT-OSS 20B",
    role: "Small",
    input: 0.17,
    output: 0.36,
    cacheRead: 0.085,
    cacheWrite: null,
    batchInput: 0.085,
    batchOutput: 0.18,
    batchCacheRead: 0.085,
    aaIndex: null,
    contextK: 131,
    pricingUrl: GROQ_PRICING,
    qualityUrl: "https://console.groq.com/docs/models",
    note: "Cheapest hosted open-weight option here; caching at 50% off input.",
  },
];

/** @param {string} id */
export const getModel = (id) => MODELS.find((model) => model.id === id);

/** @param {string} provider */
export const modelsFor = (provider) => MODELS.filter((model) => model.provider === provider);

/** @param {string} provider */
export const defaultModelFor = (provider) => {
  const models = modelsFor(provider);
  return models.find((model) => model.role === "Mid-tier") ?? models[0];
};

export const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const currencyPrecise = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const money = (value) =>
  Math.abs(value) >= 1000 ? currency.format(value) : currencyPrecise.format(value);

export const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
