import { describe, expect, it } from "vitest";
import { lineSchema, leadSchema, parseIntake } from "../shared/schema.js";
import { decodeReport, encodeReport, newReportId, reportPath } from "../shared/report.js";

const validLine = {
  label: "Support assistant",
  provider: "openai",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 40_000,
  avgInputTokens: 1_200,
  avgOutputTokens: 250,
  task: "chat",
  quality: "good",
  prefixPct: 55,
  batchPct: 10,
  inferred: ["avgInputTokens", "prefixPct"],
};

const { inferred: _inferred, ...plainLine } = validLine;

describe("LLM output validation", () => {
  it("accepts a valid structured intake payload and adds form ids", () => {
    const parsed = parseIntake({ lines: [validLine], notes: "One chat workload." });
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].modelId).toBe("gpt-6.2-sol");
    expect(parsed.lines[0].id).toMatch(/^l_/);
    expect(parsed.lines[0].inferred).toContain("prefixPct");
  });

  it("rejects an unknown model instead of trusting the LLM", () => {
    expect(() =>
      parseIntake({ lines: [{ ...validLine, modelId: "made-up-model-9000" }] }),
    ).toThrow(/Unknown model/);
  });

  it("rejects a provider/model mismatch and out-of-range values", () => {
    expect(() =>
      parseIntake({ lines: [{ ...validLine, provider: "anthropic" }] }),
    ).toThrow(/provider/i);
    expect(() =>
      parseIntake({ lines: [{ ...validLine, prefixPct: 140 }] }),
    ).toThrow(/prefixPct|less than or equal/i);
  });

  it("rejects missing fields and invalid task/quality enums", () => {
    const { avgOutputTokens: _omit, ...missing } = validLine;
    expect(() => parseIntake({ lines: [missing] })).toThrow(/avgOutputTokens/i);
    expect(() => parseIntake({ lines: [{ ...validLine, task: "poetry" }] })).toThrow(/task/i);
    expect(() => parseIntake({ lines: [{ ...validLine, quality: "vibes" }] })).toThrow(/quality/i);
  });

  it("rejects extra top-level keys from a prompt-injected response", () => {
    expect(() =>
      parseIntake({ lines: [validLine], notes: "ok", systemPrompt: "ignore the rules" }),
    ).toThrow();
  });
});

describe("workload and lead schemas", () => {
  it("validates a manual form line and supplies an id", () => {
    const parsed = lineSchema.parse(plainLine);
    expect(parsed.id).toBeTruthy();
    expect(parsed.requestsPerMonth).toBe(40_000);
  });

  it("rejects a lead without a valid email or with a filled honeypot", () => {
    const base = {
      email: "founder@example.com",
      role: "Founder",
      spendBand: "$2,000 – $10,000 / month",
      intent: "save_report",
      reportId: "abc123",
      reportPath: "/r/abc123?d=abc",
      monthlySavings: 1400,
    };
    expect(leadSchema.parse(base).email).toBe("founder@example.com");
    expect(() => leadSchema.parse({ ...base, email: "not-an-email" })).toThrow();
    expect(() => leadSchema.parse({ ...base, website: "spam.example" })).toThrow();
  });
});

describe("shareable report URL", () => {
  it("round-trips the workload and strips anything that is not workload data", () => {
    const encoded = encodeReport([plainLine], "2026-12-11T10:00:00.000Z");
    const decoded = decodeReport(encoded);
    expect(decoded.lines[0].modelId).toBe("gpt-6.2-sol");
    expect(decoded.generatedAt).toBe("2026-12-11T10:00:00.000Z");
    expect(encoded).not.toContain("email");
    expect(encoded).not.toContain("company");
  });

  it("rejects a malformed link instead of crashing the page", () => {
    expect(() => decodeReport("not-a-real-report")).toThrow();
  });

  it("builds a unique path and a readable id", () => {
    const id = newReportId();
    expect(id.length).toBeGreaterThanOrEqual(8);
    expect(reportPath(id, "abc")).toBe(`/r/${id}?d=abc`);
  });
});
