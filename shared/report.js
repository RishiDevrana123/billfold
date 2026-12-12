import { parseReportLines } from "./report-schema.js";

const MAX_ENCODED_LENGTH = 12_000;

/** Browser + Node base64url helpers. TextEncoder/TextDecoder are global in both. */
export function encodeBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * @param {object[]} lines
 * @param {string} [generatedAt]
 * @returns {string}
 */
export function encodeReport(lines, generatedAt = new Date().toISOString()) {
  const payload = { v: 1, t: generatedAt, lines: parseReportLines(lines) };
  const encoded = encodeBase64Url(JSON.stringify(payload));
  if (encoded.length > MAX_ENCODED_LENGTH) {
    throw new Error("This workload is too large to put in a shareable link. Remove a line and try again.");
  }
  return encoded;
}

/**
 * @param {string} encoded
 */
export function decodeReport(encoded) {
  if (!encoded || encoded.length > MAX_ENCODED_LENGTH) {
    throw new Error("This report link is missing or too long.");
  }
  const payload = JSON.parse(decodeBase64Url(encoded));
  if (payload?.v !== 1 || !Array.isArray(payload.lines)) {
    throw new Error("This report link is not a valid Billfold report.");
  }
  return {
    lines: parseReportLines(payload.lines),
    generatedAt: typeof payload.t === "string" ? payload.t : new Date().toISOString(),
  };
}

export function reportPath(id, encoded) {
  return `/r/${encodeURIComponent(id)}?d=${encoded}`;
}

export function newReportId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  return Math.random().toString(36).slice(2, 14);
}

/** Short query string for the OG image and social meta tags. */
export function ogParams(result) {
  return new URLSearchParams({
    current: Math.round(result.currentCost).toString(),
    optimized: Math.round(result.optimizedCost).toString(),
    savings: Math.round(result.savings).toString(),
    annual: Math.round(result.annualSavings).toString(),
    lines: String(result.lineCount),
  }).toString();
}
