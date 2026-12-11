import { defaultModelFor, getModel } from "../../shared/models.js";
import { lineFields } from "../../shared/schema.js";
import { clamp } from "../../shared/taxonomy.js";

/**
 * Deterministic last resort for environments with no LLM key. It is clearly
 * labelled as a rough local parse in the UI, never presented as AI output.
 * It only fills the review panel; the user must confirm every field.
 */

const DEFAULTS = {
  chat: { requests: 10_000, input: 900, output: 250 },
  classification: { requests: 50_000, input: 700, output: 25 },
  summarisation: { requests: 5_000, input: 2_500, output: 350 },
  code: { requests: 4_000, input: 1_800, output: 700 },
  rag: { requests: 8_000, input: 3_000, output: 450 },
  agentic: { requests: 2_000, input: 2_500, output: 600 },
};

const numberFrom = (raw) => {
  const cleaned = raw.replace(/,/g, "");
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(k|m|million|thousand)?/i);
  if (!match) return null;
  const base = Number(match[1]);
  const suffix = (match[2] ?? "").toLowerCase();
  if (!Number.isFinite(base)) return null;
  if (suffix === "k" || suffix === "thousand") return Math.round(base * 1_000);
  if (suffix === "m" || suffix === "million") return Math.round(base * 1_000_000);
  return Math.round(base);
};

const monthlyMultiplier = (text) => {
  if (/\b(per|a|each)\s*day\b|\bdaily\b/i.test(text)) return 30;
  if (/\b(per|a|each)\s*week\b|\bweekly\b/i.test(text)) return 4.33;
  return 1;
};

const WORKLOAD_NOUN =
  /\b(bot|assistant|agent|job|pipeline|nightly|classif|tag|summar|chat|ticket|workflow|model|calls?|requests?|queries|documents?)\b/i;

const splitClauses = (text) => {
  const normalized = text.replace(/\r/g, "").replace(/\n{2,}/g, "\n").trim();
  const byLine = normalized.split(/\n|;\s*/).map((part) => part.trim()).filter(Boolean);
  if (byLine.length > 1) return byLine;

  // Join sentences until a sentence clearly opens a second workload. This
  // avoids splitting "2,200 input and 350 output tokens" into two lines.
  const sentences = normalized.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length > 1) {
    const groups = [sentences[0]];
    for (const sentence of sentences.slice(1)) {
      const opensNewWorkload =
        /^(also|plus|separately|additionally|we also|another)\b/i.test(sentence) &&
        /\d/.test(sentence) &&
        WORKLOAD_NOUN.test(sentence);
      if (opensNewWorkload) groups.push(sentence);
      else groups[groups.length - 1] += ` ${sentence}`;
    }
    return groups;
  }
  return [normalized];
};

const makeLabel = (clause, index) => {
  const clean = clause.replace(/\s+/g, " ").replace(/[.,;:!?]+$/, "").trim();
  if (!clean) return `Workload ${index + 1}`;
  const trimFiller = (value) => value.replace(/\s+(?:a|an|the|for|on|with|of|to|in|and|about|from|at|by)$/i, "").trim();
  if (clean.length <= 60) return trimFiller(clean);
  const cut = clean.slice(0, 57);
  const lastSpace = cut.lastIndexOf(" ");
  return `${trimFiller(lastSpace > 30 ? cut.slice(0, lastSpace) : cut)}…`;
};

const detectTask = (text) => {
  if (/\b(classif\w*|tag\w*|extract\w*|categor\w*|label\w*|moderat\w*)\b/i.test(text)) return "classification";
  if (/\b(summar\w*|digest\w*|brief\w*|recap\w*)\b/i.test(text)) return "summarisation";
  if (/\b(code|coding|program\w*|developer|swe|pull request|refactor\w*)\b/i.test(text)) return "code";
  if (/\b(rag|retriev\w*|knowledge base|docs? q&a|search over|vector)\b/i.test(text)) return "rag";
  if (/\b(agent\w*|workflow\w*|multi-step|tool use|autonomous)\b/i.test(text)) return "agentic";
  return "chat";
};

const detectModel = (text) => {
  const lower = text.toLowerCase();
  const picks = /** @type {Array<[RegExp, string]>} */ ([
    [/\b(astra)\b/, "gpt-6.2-astra"],
    [/\b(sol)\b/, "gpt-6.2-sol"],
    [/\b(terra)\b/, "gpt-6.1-terra"],
    [/\b(luna|gpt[- ]?3\.5|gpt[- ]?4o[- ]?mini|nano)\b/, "gpt-6-luna"],
    [/\b(opus)\b/, "claude-opus-5.5"],
    [/\b(fable)\b/, "claude-fable-5.2"],
    [/\b(haiku)\b/, "claude-haiku-5.5"],
    [/\b(claude|sonnet)\b/, "claude-sonnet-5.5"],
    [/\b(carbon)\b/, "gemini-4-carbon"],
    [/\b(neon)\b/, "gemini-4-neon"],
    [/\b(gemini.*lite|flash[- ]?lite)\b/, "gemini-3.5-flash-lite"],
    [/\b(gemini.*flash|flash)\b/, "gemini-3.8-flash"],
    [/\b(gemini)\b/, "gemini-4-neon"],
    [/\b(mistral.*large|large)\b/, "mistral-large-4"],
    [/\b(mistral.*small|small)\b/, "mistral-small-4"],
    [/\b(ministral)\b/, "ministral-3-14b"],
    [/\b(mistral)\b/, "mistral-large-4"],
    [/\b(deepseek.*pro|r1|reasoner)\b/, "deepseek-v4-pro"],
    [/\b(deepseek)\b/, "deepseek-v4.1-flash"],
    [/\b(qwen)\b/, "qwen3.8-27b"],
    [/\b(llama|oss|groq|open[- ]weight)\b/, "gpt-oss-120b"],
    [/\b(gpt[- ]?6|gpt[- ]?4|openai|chatgpt)\b/, "gpt-6.2-sol"],
  ]);
  for (const [pattern, id] of picks) if (pattern.test(lower)) return getModel(id);
  return null;
};

const detectQuality = (text) => {
  if (/\b(must stay frontier|frontier|highest quality|best model|no quality drop)\b/i.test(text)) return "frontier";
  if (/\b(cheapest|cheap|lowest cost|budget|cost[- ]sensitive|price first)\b/i.test(text)) return "cheapest";
  return "good";
};

const detectPrefix = (text) => {
  if (/\b(long system prompt|shared context|same system prompt|repeated prefix|large fixed prompt|knowledge base)\b/i.test(text)) return 65;
  if (/\b(system prompt|prompt template|few[- ]shot|instructions)\b/i.test(text)) return 45;
  return 20;
};

const detectBatch = (text) => {
  if (/\b(nightly|batch|async|bulk|offline|backfill|can wait|up to 24 hours|overnight)\b/i.test(text)) return 80;
  return 0;
};

function extractTokens(text, taskDefault) {
  const inputMatch =
    text.match(/([\d,.]+\s*[km]?)\s*(?:input|prompt|context)\b/i) ??
    text.match(/([\d,.]+\s*[km]?)[- ]token/i);
  const outputMatch =
    text.match(/([\d,.]+\s*[km]?)\s*(?:output|response|completion)\b/i) ??
    text.match(/(?:output|response|completion)[^.\d]{0,12}([\d,.]+\s*[km]?)/i);
  const input = inputMatch ? numberFrom(inputMatch[1]) : null;
  const output = outputMatch ? numberFrom(outputMatch[1]) : null;
  return {
    input: clamp(input ?? taskDefault.input, 1, 2_000_000),
    output: clamp(output ?? taskDefault.output, 1, 2_000_000),
    inferredInput: input === null,
    inferredOutput: output === null,
  };
}

function extractRequests(text, taskDefault) {
  // Prefer a number next to a workload noun; fall back to the largest number.
  const noun = text.match(
    /([\d,.]+\s*[km]?)\s*(?:chats?|requests?|tickets?|queries|conversations?|calls?|messages?|documents?|items?|runs?)\b/i,
  );
  if (noun) return clamp(numberFrom(noun[1]) * monthlyMultiplier(text), 1, 1_000_000_000);

  const numbers = [...text.matchAll(/([\d,.]+\s*[km]?)/gi)]
    .map((match) => numberFrom(match[1]))
    .filter((value) => value && value >= 100);
  if (numbers.length) {
    return clamp(Math.max(...numbers) * monthlyMultiplier(text), 1, 1_000_000_000);
  }
  return Math.round(taskDefault.requests * monthlyMultiplier(text));
}

/**
 * @param {string} description
 */
export function parseHeuristic(description) {
  const clauses = splitClauses(description).slice(0, 5);
  const lines = clauses.map((clause, index) => {
    const task = detectTask(clause);
    const defaults = DEFAULTS[task];
    const detectedModel = detectModel(clause);
    const model = detectedModel ?? defaultModelFor("openai");
    const quality = detectQuality(clause);
    const prefixPct = detectPrefix(clause);
    const batchPct = detectBatch(clause);
    const requestsPerMonth = extractRequests(clause, defaults);
    const tokens = extractTokens(clause, defaults);
    const inferred = [...lineFields].filter((field) => {
      if (field === "label") return true;
      if (field === "provider" || field === "modelId") return !detectedModel;
      if (field === "task") return true;
      if (field === "quality") return true;
      if (field === "requestsPerMonth") return true;
      if (field === "avgInputTokens") return tokens.inferredInput;
      if (field === "avgOutputTokens") return tokens.inferredOutput;
      if (field === "prefixPct" || field === "batchPct") return true;
      return true;
    });

    return {
      id: `l_${Math.random().toString(36).slice(2, 10)}`,
      label: makeLabel(clause, index),
      provider: model.provider,
      modelId: model.id,
      requestsPerMonth,
      avgInputTokens: tokens.input,
      avgOutputTokens: tokens.output,
      task,
      quality,
      prefixPct,
      batchPct,
      inferred,
    };
  });

  return {
    lines,
    notes:
      "Local fallback: the AI intake is not configured here, so this is a keyword-based first draft. Check every field before calculating.",
  };
}
