/**
 * Dependency-free validator for lines stored inside a share link.
 *
 * The public report page is the one route where JavaScript weight is most
 * visible, and schema.js pulls in zod. Report links only ever carry workload
 * lines that this app produced, so a small explicit validator keeps zod out of
 * the report bundle without weakening the API's schema checks. Keep the rules
 * here in sync with `lineSchema` in schema.js.
 */
import { QUALITY_IDS, TASK_IDS, isProvider } from "./taxonomy.js";
import { getModel } from "./models.js";

export const REPORT_LINE_FIELDS = [
  "id",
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

const NUMERIC_FIELDS = {
  requestsPerMonth: [0, 1_000_000_000],
  avgInputTokens: [1, 2_000_000],
  avgOutputTokens: [1, 2_000_000],
  prefixPct: [0, 100],
  batchPct: [0, 100],
};

const makeId = () => `l_${Math.random().toString(36).slice(2, 10)}`;

/** @returns {never} */
function fail(path, message) {
  throw new Error(`${path}: ${message}`);
}

/**
 * @param {Record<string, unknown>} raw
 * @param {string} path
 * @param {keyof typeof NUMERIC_FIELDS} field
 */
function readNumber(raw, path, field) {
  const [min, max] = NUMERIC_FIELDS[field];
  const parsed = Number(raw[field]);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    fail(`${path}.${field}`, `must be between ${min} and ${max}`);
  }
  return parsed;
}

/**
 * @typedef {object} ReportLine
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

/**
 * @param {unknown} value
 * @returns {ReportLine[]}
 */
export function parseReportLines(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 8) {
    fail("workload", "expected 1 to 8 lines");
  }

  return value.map((raw, index) => {
    const path = `lines.${index}`;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) fail(path, "expected an object");

    for (const key of Object.keys(raw)) {
      if (!REPORT_LINE_FIELDS.includes(key)) fail(`${path}.${key}`, "unrecognized field");
    }

    if (typeof raw.label !== "string" || raw.label.trim().length < 1 || raw.label.trim().length > 80) {
      fail(`${path}.label`, "must be 1 to 80 characters");
    }
    if (!isProvider(raw.provider)) fail(`${path}.provider`, "unknown provider");

    const modelId = typeof raw.modelId === "string" ? raw.modelId : "";
    const model = getModel(modelId);
    if (!model) fail(`${path}.modelId`, `unknown model: ${raw.modelId}`);
    if (model.provider !== raw.provider) fail(`${path}.provider`, "the provider does not own that model");

    if (!TASK_IDS.includes(raw.task)) fail(`${path}.task`, "unknown task");
    if (!QUALITY_IDS.includes(raw.quality)) fail(`${path}.quality`, "unknown quality bar");

    let id = raw.id;
    if (id === undefined) id = makeId();
    if (typeof id !== "string" || id.length < 1 || id.length > 48) fail(`${path}.id`, "invalid id");

    return {
      id,
      label: raw.label.trim(),
      provider: raw.provider,
      modelId,
      requestsPerMonth: readNumber(raw, path, "requestsPerMonth"),
      avgInputTokens: readNumber(raw, path, "avgInputTokens"),
      avgOutputTokens: readNumber(raw, path, "avgOutputTokens"),
      prefixPct: readNumber(raw, path, "prefixPct"),
      batchPct: readNumber(raw, path, "batchPct"),
      task: raw.task,
      quality: raw.quality,
    };
  });
}
