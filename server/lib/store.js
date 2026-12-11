import { createHash, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { config, isSupabaseEnabled } from "../config.js";

const DATA_DIR = path.join(process.cwd(), "data");
const LEADS_FILE = path.join(DATA_DIR, "leads.jsonl");

export class StorageError extends Error {
  constructor(message, detail = "") {
    super(message);
    this.name = "StorageError";
    this.detail = detail;
  }
}

export function hashIp(ip) {
  return createHash("sha256").update(`${config.ipHashSalt}:${ip ?? "unknown"}`).digest("hex").slice(0, 32);
}

/**
 * Lead storage. Supabase/Postgres is the production path (the brief explicitly
 * names it). A local JSONL file makes `npm run dev` work with zero accounts.
 */
export async function saveLead(lead, meta = {}) {
  const row = {
    email: lead.email,
    company: lead.company || null,
    role: lead.role || null,
    spend_band: lead.spendBand || null,
    intent: lead.intent,
    report_id: lead.reportId,
    report_path: lead.reportPath,
    monthly_savings: lead.monthlySavings,
    current_cost: lead.currentCost,
    optimized_cost: lead.optimizedCost,
    user_agent: (meta.userAgent ?? "").slice(0, 300),
    ip_hash: hashIp(meta.ip),
  };

  if (isSupabaseEnabled()) {
    let response;
    try {
      response = await fetch(`${config.supabaseUrl}/rest/v1/leads`, {
        method: "POST",
        headers: {
          apikey: config.supabaseKey,
          Authorization: `Bearer ${config.supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify(row),
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      throw new StorageError("Could not reach the lead database. Please try again.");
    }
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new StorageError("Could not save the lead right now. Please try again.", `${response.status} ${body.slice(0, 200)}`);
    }
    const saved = await response.json().catch(() => []);
    return { id: saved?.[0]?.id ?? randomUUID(), storage: "supabase" };
  }

  const id = randomUUID();
  const record = { id, ...row, created_at: new Date().toISOString() };
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.appendFile(LEADS_FILE, `${JSON.stringify(record)}\n`, "utf8");
  } catch (error) {
    throw new StorageError("Could not save the lead locally.", error.message);
  }
  return { id, storage: "local" };
}
