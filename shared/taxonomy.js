/**
 * Shared vocabulary for Billfold. Kept in one place so the form, the LLM
 * schema, the URL encoder and the cost engine cannot drift apart.
 */

export const PROVIDERS = /** @type {const} */ ({
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open weights)",
});

export const PROVIDER_IDS = Object.keys(PROVIDERS);

export const TASKS = /** @type {const} */ ({
  chat: "Chat assistant",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
});

export const TASK_IDS = Object.keys(TASKS);

export const QUALITY = /** @type {const} */ ({
  frontier: "Must stay frontier",
  good: "Good enough is fine",
  cheapest: "Cheapest that works",
});

export const QUALITY_IDS = Object.keys(QUALITY);

export const SPEND_BANDS = [
  "Under $500 / month",
  "$500 – $2,000 / month",
  "$2,000 – $10,000 / month",
  "$10,000 – $50,000 / month",
  "$50,000+ / month",
  "I don't know yet",
];

export const ROLES = ["Engineer", "Founder", "Engineering lead", "Product", "Finance", "Other"];

/** One line per workload. Percentages are stored as 0–100 for human editing. */
export const EMPTY_LINE = () => ({
  id: globalThis.crypto?.randomUUID?.() ?? `line-${Math.random().toString(36).slice(2)}`,
  label: "Customer support chat",
  provider: "openai",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 40_000,
  avgInputTokens: 1_200,
  avgOutputTokens: 250,
  task: "chat",
  quality: "good",
  prefixPct: 55,
  batchPct: 0,
});

export const isProvider = (value) => PROVIDER_IDS.includes(value);
export const isTask = (value) => TASK_IDS.includes(value);
export const isQuality = (value) => QUALITY_IDS.includes(value);

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const taskLabel = (task) => TASKS[task] ?? task;
export const providerLabel = (provider) => PROVIDERS[provider] ?? provider;
