/** Realistic workloads used for the demo and the landing-page receipt. */
export const SAMPLE_LINES = [
  {
    id: "sample-support",
    label: "Support assistant",
    provider: "openai",
    modelId: "gpt-6.2-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_200,
    avgOutputTokens: 350,
    task: "chat",
    quality: "good",
    prefixPct: 65,
    batchPct: 5,
  },
  {
    id: "sample-tagging",
    label: "Nightly ticket tagging",
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 200_000,
    avgInputTokens: 900,
    avgOutputTokens: 25,
    task: "classification",
    quality: "cheapest",
    prefixPct: 10,
    batchPct: 85,
  },
  {
    id: "sample-rag",
    label: "Docs RAG",
    provider: "anthropic",
    modelId: "claude-sonnet-5.5",
    requestsPerMonth: 25_000,
    avgInputTokens: 4_000,
    avgOutputTokens: 500,
    task: "rag",
    quality: "good",
    prefixPct: 70,
    batchPct: 0,
  },
];

export const PRESETS = [
  {
    id: "support",
    name: "Support bot + nightly tagging",
    blurb: "The classic mix: a frontier chat model plus a high-volume classification job.",
    lines: [
      {
        ...SAMPLE_LINES[0],
        id: "preset-support-chat",
      },
      {
        ...SAMPLE_LINES[1],
        id: "preset-support-tags",
      },
    ],
  },
  {
    id: "rag",
    name: "RAG with a long shared context",
    blurb: "A big repeated prefix is the giveaway: caching should do real work here.",
    lines: [
      {
        ...SAMPLE_LINES[2],
        id: "preset-rag",
      },
    ],
  },
  {
    id: "agent",
    name: "Agentic coding assistant",
    blurb: "High token counts, little batchable traffic, and a frontier-only quality bar.",
    lines: [
      {
        id: "preset-agent",
        label: "Coding agent",
        provider: "anthropic",
        modelId: "claude-opus-5.5",
        requestsPerMonth: 18_000,
        avgInputTokens: 9_000,
        avgOutputTokens: 1_200,
        task: "agentic",
        quality: "frontier",
        prefixPct: 45,
        batchPct: 0,
      },
    ],
  },
];

export const defaultLines = () => [
  {
    ...SAMPLE_LINES[0],
    id: "default-support",
  },
];
