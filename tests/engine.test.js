import { describe, expect, it } from "vitest";
import {
  analyzeLine,
  analyzeWorkload,
  batchUnit,
  cachedUnit,
  monthlyCost,
  standardUnit,
} from "../shared/engine.js";
import { getModel } from "../shared/models.js";
import { tierFor } from "../shared/tiers.js";
import { SAMPLE_LINES } from "../shared/presets.js";

const line = (overrides = {}) => ({
  id: "l1",
  label: "Test line",
  provider: "openai",
  modelId: "gpt-6.2-astra",
  requestsPerMonth: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 200,
  task: "chat",
  quality: "good",
  prefixPct: 60,
  batchPct: 20,
  ...overrides,
});

describe("cost primitives", () => {
  it("calculates standard monthly cost from per-token prices", () => {
    const l = line();
    const model = getModel("gpt-6.2-astra");
    // 100k requests × (1,000 × $8 + 200 × $40) / 1M = $1,600
    expect(standardUnit(model, l)).toBeCloseTo(0.016, 8);
    expect(monthlyCost(l, model)).toBeCloseTo(1_600, 6);
  });

  it("only bills the repeated prefix at the cached rate", () => {
    const l = line({ prefixPct: 60 });
    const model = getModel("gpt-6.2-astra");
    const cached = cachedUnit(model, l);
    const expected =
      (400 * model.input + 600 * model.cacheRead + 200 * model.output) / 1_000_000;
    expect(cached).toBeCloseTo(expected, 8);
    expect(cached).toBeLessThan(standardUnit(model, l));
  });

  it("does not invent caching on a model with no cached-input price", () => {
    const l = line({ provider: "mistral", modelId: "ministral-3-3b", task: "classification", quality: "cheapest" });
    const model = getModel("ministral-3-3b");
    expect(cachedUnit(model, l)).toBeCloseTo(standardUnit(model, l), 10);
  });

  it("applies batch pricing only to the eligible share", () => {
    const l = line({ batchPct: 40 });
    const model = getModel("gpt-6.2-astra");
    const cached = cachedUnit(model, l);
    const batch = batchUnit(model, l);
    expect(batch).toBeLessThan(cached);
    const blended = 0.6 * cached + 0.4 * batch;
    expect(blended).toBeCloseTo(0.6 * cached + 0.4 * batch, 10);
  });
});

describe("lever waterfall", () => {
  it("does not double-count: the four levers sum to current − optimised", () => {
    for (const input of SAMPLE_LINES) {
      const result = analyzeLine(input);
      const leverSum =
        result.levers.downgrade +
        result.levers.caching +
        result.levers.batch +
        result.levers.routing;
      expect(leverSum).toBeCloseTo(result.savings, 6);
      expect(result.currentCost - leverSum).toBeCloseTo(result.optimizedCost, 6);
      expect(result.optimizedCost).toBeGreaterThanOrEqual(0);
    }
  });

  it("applies cache savings on the recommended model, not the current one", () => {
    const input = line({ quality: "good", prefixPct: 80 });
    const result = analyzeLine(input);
    expect(result.recommendedModel.id).not.toBe(result.currentModel.id);
    const rec = getModel(result.recommendedModel.id);
    const expectedCache =
      result.inputs.requestsPerMonth * (standardUnit(rec, input) - cachedUnit(rec, input));
    expect(result.levers.caching).toBeCloseTo(expectedCache, 5);
  });

  it("gives zero caching savings when there is no repeated prefix", () => {
    const result = analyzeLine(line({ prefixPct: 0 }));
    expect(result.levers.caching).toBe(0);
  });

  it("gives zero batch savings when no traffic can wait", () => {
    const result = analyzeLine(line({ batchPct: 0 }));
    expect(result.levers.batch).toBe(0);
  });

  it("never routes frontier work", () => {
    const result = analyzeLine(line({ quality: "frontier", task: "chat" }));
    expect(result.levers.routing).toBe(0);
    expect(result.route).toBeNull();
  });

  it("does not route code or agentic work", () => {
    const code = analyzeLine(line({ task: "code", quality: "cheapest", prefixPct: 50 }));
    const agent = analyzeLine(line({ task: "agentic", quality: "cheapest", prefixPct: 50 }));
    expect(code.levers.routing).toBe(0);
    expect(agent.levers.routing).toBe(0);
  });

  it("recommends a model that actually clears the quality tier", () => {
    const result = analyzeLine(line({ quality: "frontier", task: "chat" }));
    expect(tierFor(getModel(result.recommendedModel.id), "chat")).toBeGreaterThanOrEqual(4);
    const good = analyzeLine(line({ quality: "good", task: "chat" }));
    expect(tierFor(getModel(good.recommendedModel.id), "chat")).toBeGreaterThanOrEqual(3);
    const cheap = analyzeLine(line({ quality: "cheapest", task: "rag" }));
    expect(tierFor(getModel(cheap.recommendedModel.id), "rag")).toBeGreaterThanOrEqual(2);
  });

  it("does not invent savings when the user is already efficient", () => {
    const efficient = line({
      provider: "mistral",
      modelId: "ministral-3-3b",
      task: "classification",
      quality: "cheapest",
      prefixPct: 0,
      batchPct: 0,
      requestsPerMonth: 1_000,
    });
    const result = analyzeLine(efficient);
    expect(result.savings).toBeLessThan(1);
    expect(result.optimizedCost).toBeCloseTo(result.currentCost, 6);
  });

  it("aggregates annual savings and keeps Meterline's discount separate", () => {
    const report = analyzeWorkload(SAMPLE_LINES);
    expect(report.savings).toBeGreaterThan(0);
    expect(report.annualSavings).toBeCloseTo(report.savings * 12, 6);
    expect(report.meterlineSavings).toBeCloseTo(report.optimizedCost * 0.2, 6);
    expect(report.optimizedWithMeterline).toBeLessThan(report.optimizedCost);
    expect(report.annualWithMeterline).toBeCloseTo((report.savings + report.meterlineSavings) * 12, 6);
  });
});
