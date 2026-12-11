import { describe, expect, it } from "vitest";
import { parseHeuristic } from "../server/lib/heuristic-intake.js";

describe("labelled local intake fallback", () => {
  it("splits two workloads without cutting a sentence at 'input and output'", () => {
    const result = parseHeuristic(
      "We run a support bot on GPT-6.2 Astra for 40k chats a month. About 2,200 input and 350 output tokens. Long system prompt. Also 200k ticket tags nightly that can wait.",
    );

    expect(result.lines).toHaveLength(2);
    expect(result.lines[0].requestsPerMonth).toBe(40_000);
    expect(result.lines[1].requestsPerMonth).toBe(200_000);
    expect(result.lines[1].task).toBe("classification");
    expect(result.notes).toMatch(/local fallback/i);
  });

  it("reads input and output token counts rather than using task defaults", () => {
    const [line] = parseHeuristic(
      "RAG app on Claude Sonnet 5.5, 25k questions a month, 4,000 input tokens, 500 output tokens.",
    ).lines;

    expect(line.modelId).toBe("claude-sonnet-5.5");
    expect(line.task).toBe("rag");
    expect(line.avgInputTokens).toBe(4_000);
    expect(line.avgOutputTokens).toBe(500);
    expect(line.inferred).not.toContain("avgInputTokens");
    expect(line.inferred).not.toContain("avgOutputTokens");
  });

  it("builds readable labels at a word boundary and marks guesses as inferred", () => {
    const [line] = parseHeuristic(
      "We run a support bot on GPT-6.2 Astra for 40k chats a month. About 2,200 input and 350 output tokens. Long system prompt.",
    ).lines;

    expect(line.label.length).toBeLessThanOrEqual(61);
    expect(line.label.endsWith("…")).toBe(true);
    expect(line.label).not.toMatch(/\s(for|about|and|the)$/);

    for (const field of ["label", "task", "quality", "prefixPct", "batchPct"]) {
      expect(line.inferred).toContain(field);
    }
  });

  it("caps a rambling description at five lines", () => {
    const description = Array.from({ length: 9 }, (_, index) => `Workload ${index + 1} has 1k requests.`).join("\n");
    expect(parseHeuristic(description).lines.length).toBeLessThanOrEqual(5);
  });
});
