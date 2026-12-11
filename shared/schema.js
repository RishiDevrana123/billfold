import { z } from "zod";
import { PROVIDER_IDS, QUALITY_IDS, TASK_IDS, isProvider } from "./taxonomy.js";
import { getModel } from "./models.js";

/** @param {unknown} value */
const finite = (value) => typeof value === "number" && Number.isFinite(value);

export const lineFields = [
  "label",
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "task",
  "quality",
  "prefixPct",
  "batchPct",
];

const modelRefinement = (line, ctx) => {
  const model = getModel(line.modelId);
  if (!model) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["modelId"],
      message: `Unknown model: ${line.modelId}`,
    });
    return;
  }
  if (!isProvider(line.provider) || model.provider !== line.provider) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["provider"],
      message: "The provider does not own that model.",
    });
  }
};

/** A workload line as stored in the form, localStorage and the report URL. */
export const lineSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .max(48)
      .default(() => `l_${Math.random().toString(36).slice(2, 10)}`),
    label: z.string().trim().min(1).max(80),
    provider: z.enum(PROVIDER_IDS),
    modelId: z.string().min(1).max(60),
    requestsPerMonth: z.coerce.number().finite().min(0).max(1_000_000_000),
    avgInputTokens: z.coerce.number().finite().min(1).max(2_000_000),
    avgOutputTokens: z.coerce.number().finite().min(1).max(2_000_000),
    task: z.enum(TASK_IDS),
    quality: z.enum(QUALITY_IDS),
    prefixPct: z.coerce.number().finite().min(0).max(100),
    batchPct: z.coerce.number().finite().min(0).max(100),
  })
  .strict()
  .superRefine(modelRefinement);

export const workloadSchema = z.array(lineSchema).min(1).max(8);

/** The LLM is allowed to return only these fields. */
export const intakeLineSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    provider: z.enum(PROVIDER_IDS),
    modelId: z.string().min(1).max(60),
    requestsPerMonth: z.coerce.number().finite().min(0).max(1_000_000_000),
    avgInputTokens: z.coerce.number().finite().min(1).max(2_000_000),
    avgOutputTokens: z.coerce.number().finite().min(1).max(2_000_000),
    task: z.enum(TASK_IDS),
    quality: z.enum(QUALITY_IDS),
    prefixPct: z.coerce.number().finite().min(0).max(100),
    batchPct: z.coerce.number().finite().min(0).max(100),
    inferred: z.array(z.enum(lineFields)).max(lineFields.length).default([]),
  })
  .strict()
  .superRefine(modelRefinement);

export const intakePayloadSchema = z
  .object({
    lines: z.array(intakeLineSchema).min(1).max(5),
    notes: z.string().trim().max(300).optional().default(""),
  })
  .strict();

export const leadSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(160),
    company: z.string().trim().max(100).optional().default(""),
    role: z.string().trim().max(60).optional().default(""),
    spendBand: z.string().trim().max(60).optional().default(""),
    intent: z.enum(["save_report", "price_alert", "call"]).default("save_report"),
    reportId: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{4,40}$/)
      .default("sample"),
    reportPath: z.string().trim().min(1).max(7000),
    monthlySavings: z.coerce.number().finite().min(0).max(1_000_000_000),
    currentCost: z.coerce.number().finite().min(0).max(1_000_000_000).default(0),
    optimizedCost: z.coerce.number().finite().min(0).max(1_000_000_000).default(0),
    website: z.string().max(0).optional().default(""), // honeypot; bots fill it
  })
  .strict();

export const intakeRequestSchema = z
  .object({
    description: z.string().trim().min(20, "Describe at least one workload.").max(2000, "Keep it under 2,000 characters."),
  })
  .strict();

/** Parse an untrusted object into form lines, or throw a readable error. */
export function parseLines(value) {
  const result = workloadSchema.safeParse(value);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(first ? `${first.path.join(".")}: ${first.message}` : "Invalid workload");
  }
  return result.data;
}

/** Parse untrusted LLM output, then turn it into form-ready lines. */
export function parseIntake(value) {
  const result = intakePayloadSchema.safeParse(value);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(first ? `${first.path.join(".")}: ${first.message}` : "Invalid intake JSON");
  }
  return {
    notes: result.data.notes,
    lines: result.data.lines.map((line) => ({
      ...line,
      id: `l_${Math.random().toString(36).slice(2, 10)}`,
    })),
  };
}

export { finite };
