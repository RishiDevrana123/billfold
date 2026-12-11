import "dotenv/config";

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: num(process.env.PORT, 8787),
  appUrl: (process.env.APP_URL ?? "").replace(/\/$/, ""),
  openaiKey: process.env.OPENAI_API_KEY ?? "",
  openaiBaseUrl: (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, ""),
  intakeModel: process.env.INTAKE_MODEL ?? "gpt-6-luna",
  llmDailyCapUsd: Math.min(5, Math.max(0, num(process.env.LLM_DAILY_CAP_USD, 1))),
  llmMaxOutputTokens: num(process.env.LLM_MAX_OUTPUT_TOKENS, 1200),
  supabaseUrl: (process.env.SUPABASE_URL ?? "").replace(/\/$/, ""),
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  resendKey: process.env.RESEND_API_KEY ?? "",
  resendFrom: process.env.RESEND_FROM ?? "Billfold <onboarding@resend.dev>",
  ipHashSalt: process.env.IP_HASH_SALT ?? "billfold-local-salt",
  calUrl: process.env.CAL_URL ?? "",
  allowHeuristicIntake: process.env.ALLOW_HEURISTIC_INTAKE !== "false",
};

export const isAiEnabled = () => Boolean(config.openaiKey);
export const isSupabaseEnabled = () => Boolean(config.supabaseUrl && config.supabaseKey);
