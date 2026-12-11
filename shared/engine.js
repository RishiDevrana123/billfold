import { MODELS, getModel, money } from "./models.js";
import { TIER_LABELS, requiredTier, tierFor } from "./tiers.js";
import { taskLabel } from "./taxonomy.js";

/**
 * Levers are applied in a fixed order so their savings never double-count:
 *   1. downgrade  — reprice the same tokens on the recommended model
 *   2. caching    — discounted repeated prefix, on the recommended model only
 *   3. batch      — batch rates for the share that can wait
 *   4. routing    — small model for a share of online, easy requests
 *   5. Meterline  — 20% committed-capacity discount on what is left
 *
 * Steps 1–4 are a waterfall: each line's four lever values sum exactly to
 * current − optimised. Step 5 is deliberately separate because it only exists
 * if the user buys committed capacity through Meterline.
 */

export const ROUTING_EASY_SHARE = 0.6;
export const METERLINE_DISCOUNT = 0.2;
export const ROUTING_TASKS = new Set(["chat", "classification", "summarisation", "rag"]);

/**
 * A tier floor alone can turn "good enough" into a 99% price cut that guts
 * quality. For "good" and "frontier" we also cap the Intelligence Index drop
 * relative to the user's current model. "Cheapest that works" deliberately
 * opts out: the user has said price wins after the task floor is met.
 */
export const MAX_AA_DROP = { frontier: 10, good: 15, cheapest: Infinity };

/**
 * @typedef {Object} Line
 * @property {string} id
 * @property {string} label
 * @property {string} provider
 * @property {string} modelId
 * @property {number} requestsPerMonth
 * @property {number} avgInputTokens
 * @property {number} avgOutputTokens
 * @property {string} task
 * @property {string} quality
 * @property {number} prefixPct
 * @property {number} batchPct
 */

/** Standard list-price cost of one request. */
export function standardUnit(model, line) {
  return (
    (line.avgInputTokens * model.input + line.avgOutputTokens * model.output) / 1_000_000
  );
}

/** One request with the repeated prefix billed at the provider's cached rate. */
export function cachedUnit(model, line) {
  if (model.cacheRead === null || model.cacheRead === undefined) {
    return standardUnit(model, line);
  }
  const prefix = (line.prefixPct / 100) * line.avgInputTokens;
  const fresh = line.avgInputTokens - prefix;
  return (
    (fresh * model.input + prefix * model.cacheRead + line.avgOutputTokens * model.output) /
    1_000_000
  );
}

/**
 * One request at batch rates. batchCacheRead is set provider-by-provider:
 * Groq explicitly does not stack batch and prompt-caching discounts, so its
 * batchCacheRead equals batchInput.
 */
export function batchUnit(model, line) {
  if (model.batchInput === null || model.batchInput === undefined) {
    return cachedUnit(model, line);
  }
  const prefix = (line.prefixPct / 100) * line.avgInputTokens;
  const fresh = line.avgInputTokens - prefix;
  const cacheRate = model.batchCacheRead ?? model.batchInput;
  return (
    (fresh * model.batchInput + prefix * cacheRate + line.avgOutputTokens * model.batchOutput) /
    1_000_000
  );
}

/** Total monthly cost of a line on a model, with optional cache/batch maths. */
export function monthlyCost(line, model, { cache = false, batch = false } = {}) {
  let unit = standardUnit(model, line);
  if (cache) unit = cachedUnit(model, line);
  if (batch) unit = batchUnit(model, line);
  return line.requestsPerMonth * unit;
}

const compareModels = (a, b, line) => {
  const diff = monthlyCost(line, a) - monthlyCost(line, b);
  if (Math.abs(diff) > 1e-9) return diff;
  return tierFor(b, line.task) - tierFor(a, line.task);
};

/**
 * Pick the cheapest model that meets the quality bar and does not cost more
 * than what the user already pays. If nothing qualifies, keep the current
 * model and surface a warning rather than inventing a saving.
 */
export function recommendModel(line) {
  const current = getModel(line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);
  const required = requiredTier(line.quality, line.task);
  const gap = MAX_AA_DROP[line.quality] ?? Infinity;
  const withinQualityGap = (model) => {
    if (line.quality === "cheapest") return true;
    if (current.aaIndex === null) return true;
    if (model.aaIndex === null) return false;
    return model.aaIndex >= current.aaIndex - gap;
  };
  const eligible = MODELS.filter(
    (model) => tierFor(model, line.task) >= required && withinQualityGap(model),
  );
  const currentCost = monthlyCost(line, current);
  const affordable = eligible
    .filter((model) => monthlyCost(line, model) <= currentCost + 1e-9)
    .sort((a, b) => compareModels(a, b, line));

  return {
    current,
    required,
    eligible,
    recommended: affordable[0] ?? current,
    qualityMismatch: tierFor(current, line.task) < required,
  };
}

/**
 * @param {Line} line
 * @returns {Object}
 */
export function analyzeLine(line) {
  const { current, required, recommended, eligible, qualityMismatch } = recommendModel(line);
  const requests = Math.max(0, line.requestsPerMonth);
  const normalized = { ...line, requestsPerMonth: requests };

  const currentCost = monthlyCost(normalized, current);
  const downgradedCost = monthlyCost(normalized, recommended);
  const cachedCost = requests * cachedUnit(recommended, normalized);
  const batchShare = Math.min(1, Math.max(0, normalized.batchPct / 100));
  const postBatchCost =
    requests * ((1 - batchShare) * cachedUnit(recommended, normalized) + batchShare * batchUnit(recommended, normalized));

  // Routing: a share of online, easy traffic to the cheapest model one band
  // below the user's bar. Disabled for frontier work, code and agents.
  let route = null;
  let optimizedCost = postBatchCost;
  if (
    normalized.quality !== "frontier" &&
    ROUTING_TASKS.has(normalized.task) &&
    batchShare < 1 &&
    required > 1
  ) {
    const routeTier = Math.max(1, required - 1);
    const routeCandidates = MODELS.filter(
      (model) =>
        model.id !== recommended.id &&
        tierFor(model, normalized.task) >= routeTier &&
        monthlyCost(normalized, model) < downgradedCost - 1e-9,
    ).sort((a, b) => compareModels(a, b, normalized));
    route = routeCandidates[0] ?? null;
    if (route) {
      const easy = ROUTING_EASY_SHARE;
      const onlineMixedUnit = easy * cachedUnit(route, normalized) + (1 - easy) * cachedUnit(recommended, normalized);
      optimizedCost =
        requests * ((1 - batchShare) * onlineMixedUnit + batchShare * batchUnit(recommended, normalized));
    }
  }

  const levers = {
    downgrade: Math.max(0, currentCost - downgradedCost),
    caching: Math.max(0, downgradedCost - cachedCost),
    batch: Math.max(0, cachedCost - postBatchCost),
    routing: Math.max(0, postBatchCost - optimizedCost),
  };
  const savings = levers.downgrade + levers.caching + levers.batch + levers.routing;
  const finalCost = Math.max(0, currentCost - savings);
  const optimizationPct = currentCost > 0 ? savings / currentCost : 0;
  const recTier = tierFor(recommended, normalized.task);

  const must = [...new Set([current, recommended])];
  const optionPool = [...must, ...eligible.filter((model) => !must.includes(model))]
    .sort((a, b) => compareModels(a, b, normalized))
    .slice(0, 3)
    .sort((a, b) => compareModels(a, b, normalized));

  const options = optionPool.map((model) => {
    const tier = tierFor(model, normalized.task);
    const cost = monthlyCost(normalized, model);
    const isCurrent = model.id === current.id;
    const isRecommended = model.id === recommended.id;
    let tradeoff;
    if (isCurrent) {
      tradeoff = `Your current model. ${TIER_LABELS[tier]} tier for ${taskLabel(normalized.task).toLowerCase()}.`;
    } else if (isRecommended) {
      const drop = currentCost > 0 ? 1 - cost / currentCost : 0;
      tradeoff = `Recommended. ${TIER_LABELS[tier]} tier, ${Math.round(drop * 100)}% below your current list cost.`;
    } else {
      const delta = cost - monthlyCost(normalized, recommended);
      tradeoff = `${TIER_LABELS[tier]} tier; ${delta < 0 ? "cheaper" : `${money(delta)} more`} than the recommended option at list price.`;
    }
    return {
      modelId: model.id,
      name: model.name,
      provider: model.provider,
      role: model.role,
      tier,
      tierLabel: TIER_LABELS[tier],
      cost,
      isCurrent,
      isRecommended,
      tradeoff,
    };
  });

  let reason;
  if (savings < 1) {
    reason = "Already efficient — we could not find a defensible saving on this line.";
  } else if (current.id === recommended.id) {
    reason = qualityMismatch
      ? `Your current model sits below your quality bar; staying put is the cheapest defensible option.`
      : `Already on the cheapest ${TIER_LABELS[recTier].toLowerCase()}-tier model for ${taskLabel(normalized.task).toLowerCase()}; the savings come from the remaining levers.`;
  } else {
    const drop = currentCost > 0 ? 1 - downgradedCost / currentCost : 0;
    reason = `${recommended.name} is the cheapest ${TIER_LABELS[recTier].toLowerCase()}-tier option for ${taskLabel(normalized.task).toLowerCase()}, cutting list cost by ${Math.round(drop * 100)}% before caching or batch.`;
  }

  return {
    id: normalized.id,
    label: normalized.label,
    task: normalized.task,
    taskLabel: taskLabel(normalized.task),
    quality: normalized.quality,
    requiredTier: required,
    qualityMismatch,
    currentModel: { ...current },
    recommendedModel: { ...recommended },
    currentTier: tierFor(current, normalized.task),
    recommendedTier: recTier,
    currentCost,
    downgradedCost,
    optimizedCost: finalCost,
    savings,
    savingsPct: optimizationPct,
    levers,
    route: route ? { modelId: route.id, name: route.name, easyShare: ROUTING_EASY_SHARE } : null,
    reason,
    options,
    inputs: {
      requestsPerMonth: requests,
      avgInputTokens: normalized.avgInputTokens,
      avgOutputTokens: normalized.avgOutputTokens,
      prefixPct: normalized.prefixPct,
      batchPct: normalized.batchPct,
    },
    warning: qualityMismatch
      ? "Your current model is below the quality tier you selected. We kept your current model because every upgrade would cost more; revisit your quality setting if that is not what you meant."
      : "",
  };
}

/**
 * @param {Line[]} lines
 */
export function analyzeWorkload(lines) {
  const lineResults = lines.map(analyzeLine);
  const currentCost = lineResults.reduce((sum, line) => sum + line.currentCost, 0);
  const optimizedCost = lineResults.reduce((sum, line) => sum + line.optimizedCost, 0);
  const savings = Math.max(0, currentCost - optimizedCost);
  const meterlineSavings = optimizedCost * METERLINE_DISCOUNT;
  const optimizedWithMeterline = optimizedCost - meterlineSavings;

  const leverTotals = lineResults.reduce(
    (totals, line) => ({
      downgrade: totals.downgrade + line.levers.downgrade,
      caching: totals.caching + line.levers.caching,
      batch: totals.batch + line.levers.batch,
      routing: totals.routing + line.levers.routing,
    }),
    { downgrade: 0, caching: 0, batch: 0, routing: 0 },
  );

  const savingsPct = currentCost > 0 ? savings / currentCost : 0;

  return {
    lines: lineResults,
    lineCount: lineResults.length,
    currentCost,
    optimizedCost,
    optimizedWithMeterline,
    meterlineSavings,
    savings,
    savingsPct,
    annualSavings: savings * 12,
    annualWithMeterline: (savings + meterlineSavings) * 12,
    levers: leverTotals,
    isEfficient: savings < 50 || savingsPct < 0.05,
    highSavings: savings >= 1000,
    hasBatch: lineResults.some((line) => line.levers.batch > 0),
    hasRouting: lineResults.some((line) => line.levers.routing > 0),
    hasCaching: lineResults.some((line) => line.levers.caching > 0),
  };
}

/** Safe wrapper for the live form preview. */
export function tryAnalyzeWorkload(lines) {
  try {
    return analyzeWorkload(lines);
  } catch {
    return null;
  }
}
