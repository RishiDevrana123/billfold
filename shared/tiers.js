import { TASK_IDS, TASKS, clamp } from "./taxonomy.js";

/**
 * Four honest bands, not a leaderboard. 4 = frontier, 3 = strong,
 * 2 = capable, 1 = budget. The base band comes from the Artificial Analysis
 * Intelligence Index (checked 2026-12-11); task-specific overrides encode
 * known strengths/weaknesses (e.g. a generalist with weak agentic reliability
 * drops a band for agentic work). Every override is documented in
 * MODEL_TIERS.md.
 */

export const TIER_LABELS = {
  4: "Frontier",
  3: "Strong",
  2: "Capable",
  1: "Budget",
};

export const TIER_COPY = {
  4: "Closest to the quality ceiling. Use when quality is non-negotiable.",
  3: "Good enough for most production work, at a fraction of frontier prices.",
  2: "Fine for narrow, checked jobs. Expect a visible quality drop on hard inputs.",
  1: "Only for simple, high-volume work where errors are cheap to catch.",
};

/** Minimum tier that still counts as "works" for each task. */
export const MIN_TIER = {
  chat: 2,
  classification: 1,
  summarisation: 2,
  code: 2,
  rag: 2,
  agentic: 2,
};

export const REQUIRED_TIER = {
  frontier: 4,
  good: 3,
  cheapest: null, // filled from MIN_TIER
};

/** Quick lookup for the UI and docs. */
export const TIER_SOURCES = {
  base: "https://artificialanalysis.ai/leaderboards/models",
  coding: "https://artificialanalysis.ai/leaderboards/models",
  agentic: "https://artificialanalysis.ai/leaderboards/models",
  provider: "Provider model cards (linked in PRICING_SOURCES.md)",
};

const OVERRIDES = {
  "gpt-6-luna": { code: 1, agentic: 1 },
  "claude-haiku-5.5": { code: 2, agentic: 2 },
  "gemini-3.8-flash": {
    chat: 3,
    classification: 3,
    summarisation: 3,
    code: 3,
    rag: 3,
    agentic: 2,
  },
  "qwen3.8-27b": { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2, agentic: 2 },
  "deepseek-v4.1-flash": { code: 2, agentic: 2 },
  "deepseek-v4-pro": { code: 2, agentic: 2 },
  "mistral-large-4": { code: 1, agentic: 1 },
  "gpt-oss-120b": { classification: 2 },
  "gpt-oss-20b": { classification: 1 },
  "ministral-3-14b": { classification: 2 },
};

/**
 * @param {number|null} aaIndex
 * @returns {1|2|3|4}
 */
export function bandFromIndex(aaIndex) {
  if (aaIndex === null || aaIndex === undefined) return 2;
  if (aaIndex >= 50) return 4;
  if (aaIndex >= 30) return 3;
  if (aaIndex >= 15) return 2;
  return 1;
}

/**
 * @param {import("./models.js").Model} model
 * @param {string} task
 * @returns {1|2|3|4}
 */
export function tierFor(model, task) {
  const override = OVERRIDES[model.id]?.[task];
  return /** @type {1|2|3|4} */ (clamp(override ?? bandFromIndex(model.aaIndex), 1, 4));
}

/**
 * @param {string} quality
 * @param {string} task
 * @returns {number}
 */
export function requiredTier(quality, task) {
  if (quality === "frontier") return 4;
  if (quality === "good") return 3;
  return MIN_TIER[task] ?? 2;
}

/**
 * A complete matrix for documentation and debugging.
 */
export const TIER_MATRIX = TASK_IDS.map((task) => ({
  task,
  label: TASKS[task],
  rows: [],
}));

/** @param {import("./models.js").Model[]} models */
export function buildTierMatrix(models) {
  return TASK_IDS.map((task) => ({
    task,
    label: TASKS[task],
    minimum: MIN_TIER[task],
    rows: models.map((model) => ({
      id: model.id,
      name: model.name,
      provider: model.provider,
      tier: tierFor(model, task),
      aaIndex: model.aaIndex,
    })),
  }));
}
