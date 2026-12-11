import "dotenv/config";
import { promises as fs } from "node:fs";
import path from "node:path";
import compression from "compression";
import express from "express";
import { analyzeWorkload } from "../shared/engine.js";
import { decodeReport } from "../shared/report.js";
import { config, isAiEnabled, isSupabaseEnabled } from "./config.js";
import { spendToday } from "./lib/budget.js";
import { injectMeta, originFor, reportMeta, buildMeta } from "./lib/meta.js";
import { renderOgImage } from "./lib/og-image.js";
import intakeRouter from "./routes/intake.js";
import leadsRouter from "./routes/leads.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(compression());
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({
    ok: true,
    ai: isAiEnabled() ? "configured" : "fallback",
    database: isSupabaseEnabled() ? "supabase" : "local-jsonl",
    email: config.resendKey ? "configured" : "disabled",
    llmSpendTodayUsd: Math.round(spendToday() * 1e6) / 1e6,
    llmDailyCapUsd: config.llmDailyCapUsd,
    time: new Date().toISOString(),
  });
});

app.use("/api/intake", intakeRouter);
app.use("/api/leads", leadsRouter);

app.get("/api/og", async (req, res) => {
  try {
    const png = await renderOgImage(req.query);
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, immutable");
    res.send(png);
  } catch (error) {
    console.error(JSON.stringify({ event: "og_failed", name: error.name ?? "Error", message: error.message }));
    res.status(500).type("text").send("Could not render image");
  }
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Unknown API route.", code: "NOT_FOUND" });
});

const distDir = path.join(process.cwd(), "dist");
let indexHtmlCache;

async function readIndexHtml() {
  if (config.nodeEnv === "production") {
    if (!indexHtmlCache) {
      indexHtmlCache = fs.readFile(path.join(distDir, "index.html"), "utf8");
    }
    return indexHtmlCache;
  }
  // In development a rebuild changes the hashed asset names, so never pin
  // index.html for the lifetime of the process.
  return fs.readFile(path.join(distDir, "index.html"), "utf8");
}

function landingMeta(origin) {
  return buildMeta({
    origin,
    title: "Billfold — your LLM bill has a cheaper twin",
    description:
      "Paste your LLM workload. Billfold shows the cheapest model that clears your quality bar, then applies caching, batch, routing and committed capacity without double-counting.",
    path: "/",
    imagePath: "/api/og?current=1999&optimized=104&savings=1895&lines=3",
  });
}

function analyzeMeta(origin) {
  return buildMeta({
    origin,
    title: "Analyze your LLM workload — Billfold",
    description:
      "Enter six providers' worth of workload detail, or describe it in plain English. Get a deterministic monthly cost report in seconds.",
    path: "/analyze",
    imagePath: "/api/og?current=1999&optimized=104&savings=1895&lines=3",
  });
}

async function sendApp(req, res, meta) {
  try {
    const html = await readIndexHtml();
    res.setHeader("Cache-Control", "no-cache");
    res.type("html").send(injectMeta(html, meta));
  } catch {
    res
      .status(503)
      .type("text")
      .send("Billfold is still building. Run `npm run build` first, or use `npm run dev` for local development.");
  }
}

app.use("/assets", express.static(path.join(distDir, "assets"), { maxAge: "1y", immutable: true }));
app.use(express.static(distDir, { index: false, maxAge: 0 }));

app.get("/", (req, res) => sendApp(req, res, landingMeta(originFor(req))));

app.get("/analyze", (req, res) => sendApp(req, res, analyzeMeta(originFor(req))));

app.get("/r/:id", (req, res) => {
  const origin = originFor(req);
  let meta;
  try {
    const { lines } = decodeReport(String(req.query.d ?? ""));
    meta = reportMeta({ origin, id: req.params.id, result: analyzeWorkload(lines) });
  } catch {
    meta = buildMeta({
      origin,
      title: "Billfold report — link expired or incomplete",
      description:
        "Every Billfold report lives in its own share link, so there is no account to log into. Build a fresh report in under a minute.",
      path: `/r/${encodeURIComponent(req.params.id)}`,
      imagePath: "/api/og?current=1999&optimized=104&savings=1895&lines=3",
      robots: "noindex,follow",
    });
  }
  return sendApp(req, res, meta);
});

app.get("/robots.txt", (req, res) => {
  res.type("text/plain").send(`User-agent: *\nAllow: /\nSitemap: ${originFor(req)}/sitemap.xml\n`);
});

app.get("/sitemap.xml", (req, res) => {
  const origin = originFor(req);
  res.type("application/xml").send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n  <url><loc>${origin}/analyze</loc></url>\n</urlset>\n`,
  );
});

app.use((req, res) => sendApp(req, res, landingMeta(originFor(req))));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error(JSON.stringify({ event: "server_error", name: error.name ?? "Error" }));
  if (req.path.startsWith("/api/")) {
    return res.status(500).json({ error: "Something went wrong.", code: "SERVER_ERROR" });
  }
  return res.status(500).type("text").send("Something went wrong.");
});

app.listen(config.port, () => {
  console.info(
    JSON.stringify({
      event: "server_started",
      port: config.port,
      env: config.nodeEnv,
      ai: isAiEnabled() ? "configured" : "heuristic-fallback",
      storage: isSupabaseEnabled() ? "supabase" : "local-jsonl",
      email: config.resendKey ? "configured" : "disabled",
    }),
  );
});

export default app;
