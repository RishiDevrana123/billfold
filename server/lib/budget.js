import { promises as fs } from "node:fs";
import path from "node:path";
import { config } from "../config.js";

/**
 * Hard daily LLM budget. The cap is checked BEFORE a call and the estimate is
 * reserved, so a burst cannot overshoot by more than one small call. Default
 * $1/day, far below the brief's $5 ceiling. Persisted to a local file so a
 * restart does not reset the counter. Horizontal scaling would move this to
 * Postgres/Redis.
 */
const DATA_DIR = path.join(process.cwd(), "data");
const SPEND_FILE = path.join(DATA_DIR, "llm-spend.json");
const today = () => new Date().toISOString().slice(0, 10);

let state = { date: today(), usd: 0 };
let loaded = false;
let chain = Promise.resolve();

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const parsed = JSON.parse(await fs.readFile(SPEND_FILE, "utf8"));
    if (parsed?.date === today() && Number.isFinite(parsed.usd)) {
      state = { date: parsed.date, usd: parsed.usd };
    }
  } catch {
    // No spend file yet: start at zero.
  }
}

async function save() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(SPEND_FILE, JSON.stringify(state), "utf8");
  } catch {
    // An ephemeral filesystem is fine; the in-memory cap still holds.
  }
}

export class BudgetError extends Error {
  constructor(message) {
    super(message);
    this.name = "BudgetError";
    this.code = "BUDGET_EXHAUSTED";
  }
}

export function spendToday() {
  return state.usd;
}

export function reserveBudget(estimateUsd) {
  const task = chain.then(async () => {
    await load();
    if (state.date !== today()) {
      state = { date: today(), usd: 0 };
    }
    if (state.usd + estimateUsd > config.llmDailyCapUsd) {
      throw new BudgetError(
        `The free AI intake has hit its $${config.llmDailyCapUsd.toFixed(2)} daily spend cap. Use the manual form — it does not use the LLM.`,
      );
    }
    state.usd = Math.round((state.usd + estimateUsd) * 1e8) / 1e8;
    await save();
  });
  // Keep the serial chain usable after a rejected reservation. Without this,
  // one budget rejection would poison every later request in the process.
  chain = task.catch(() => {});
  return task;
}

export async function settleBudget(estimateUsd, actualUsd) {
  const delta = actualUsd - estimateUsd;
  const task = chain.then(async () => {
    state.usd = Math.max(0, Math.round((state.usd + delta) * 1e8) / 1e8);
    await save();
  });
  chain = task.catch(() => {});
  await task;
}
