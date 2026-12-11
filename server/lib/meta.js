import { money } from "../../shared/models.js";
import { ogParams } from "../../shared/report.js";

const escapeAttr = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export function originFor(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  return `${req.protocol}://${req.get("host")}`;
}

export function buildMeta({ origin, title, description, path: pagePath, imagePath, robots = "index,follow" }) {
  const url = `${origin}${pagePath}`;
  const image = `${origin}${imagePath}`;
  const tags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Billfold" />`,
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
    `<meta property="og:image" content="${escapeAttr(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Billfold LLM cost report" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(image)}" />`,
    `<meta name="robots" content="${escapeAttr(robots)}" />`,
    `<link rel="canonical" href="${escapeAttr(url)}" />`,
  ].join("\n    ");

  return { title, description, tags };
}

export function reportMeta({ origin, id, result }) {
  const params = ogParams(result);
  const title =
    result.savings >= 1
      ? `I found ${money(result.annualSavings)}/year in LLM savings`
      : "My LLM bill is already efficient";
  const description =
    result.savings >= 1
      ? `${money(result.currentCost)}/mo → ${money(result.optimizedCost)}/mo across ${result.lineCount} workload line${result.lineCount === 1 ? "" : "s"}. See the model-by-model math.`
      : `${money(result.currentCost)}/mo across ${result.lineCount} workload lines. Billfold found no defensible savings — here's the proof.`;
  return buildMeta({
    origin,
    title,
    description,
    path: `/r/${encodeURIComponent(id)}`,
    imagePath: `/api/og?${params}`,
    robots: "index,follow",
  });
}

export function injectMeta(html, meta) {
  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(meta.title)}</title>`)
    .replace(
      /<meta name="description"[^>]*>/,
      `<meta name="description" content="${escapeAttr(meta.description)}" />`,
    )
    .replace(
      /<meta (?:property="og:[^"]*"|name="twitter:[^"]*")[^>]*>\s*/g,
      "",
    )
    .replace(/<link rel="canonical"[^>]*>\s*/g, "")
    .replace(/<meta name="robots"[^>]*>\s*/g, "");

  return cleaned.replace("<!--OG_HEAD-->", meta.tags);
}
