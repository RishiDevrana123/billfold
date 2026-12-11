import { Router } from "express";
import { intakeRequestSchema } from "../../shared/schema.js";
import { config, isAiEnabled } from "../config.js";
import { BudgetError } from "../lib/budget.js";
import { parseHeuristic } from "../lib/heuristic-intake.js";
import { extractWorkload, IntakeError } from "../lib/llm.js";
import { rateLimit } from "../lib/rate-limit.js";

const router = Router();
const limiter = rateLimit({ name: "intake", windowMs: 60 * 60 * 1000, max: 6 });

router.post("/", limiter, async (req, res) => {
  const parsed = intakeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return res.status(400).json({
      error: first?.message ?? "Describe your workload in 20–2,000 characters.",
      code: "BAD_INPUT",
    });
  }

  const started = Date.now();
  try {
    if (!isAiEnabled()) {
      if (!config.allowHeuristicIntake) {
        return res.status(503).json({
          error: "AI intake is not configured. Use the manual form below — it works without AI.",
          code: "AI_OFF",
          fallback: "manual",
        });
      }
      const fallback = parseHeuristic(parsed.data.description);
      return res.json({
        mode: "heuristic",
        ...fallback,
        model: null,
        note: "AI key not configured; this is a labelled local fallback. Manual entry works too.",
      });
    }

    const result = await extractWorkload(parsed.data.description);
    console.info(
      JSON.stringify({
        event: "intake",
        mode: "ai",
        ms: Date.now() - started,
        model: result.model,
        lines: result.lines.length,
        tokens: result.tokens,
        costUsd: Number(result.costUsd.toFixed(6)),
      }),
    );
    return res.json({
      mode: "ai",
      lines: result.lines,
      notes: result.notes,
      model: result.model,
    });
  } catch (error) {
    if (error instanceof BudgetError) {
      return res.status(429).json({
        error: error.message,
        code: error.code,
        fallback: "manual",
      });
    }
    if (error instanceof IntakeError) {
      console.warn(
        JSON.stringify({
          event: "intake_failed",
          code: error.code,
          status: error.status,
          ms: Date.now() - started,
          detail: error.detail || undefined,
        }),
      );
      return res.status(error.status).json({
        error: error.message,
        code: error.code,
        fallback: "manual",
      });
    }
    console.error(JSON.stringify({ event: "intake_error", ms: Date.now() - started, name: error.name }));
    return res.status(500).json({
      error: "AI intake failed. Use the manual form below — it works without AI.",
      code: "INTAKE_UNKNOWN",
      fallback: "manual",
    });
  }
});

export default router;
