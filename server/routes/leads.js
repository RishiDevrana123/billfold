import { Router } from "express";
import { leadSchema } from "../../shared/schema.js";
import { config } from "../config.js";
import { rateLimit } from "../lib/rate-limit.js";
import { sendReportEmail } from "../lib/email.js";
import { saveLead, StorageError } from "../lib/store.js";
import { originFor } from "../lib/meta.js";

const router = Router();
const limiter = rateLimit({ name: "leads", windowMs: 60 * 60 * 1000, max: 8 });

const safePath = (value) => {
  if (!value.startsWith("/r/")) return "/";
  return value.slice(0, 2000);
};

router.post("/", limiter, async (req, res) => {
  // Honeypot: real people never see this field. Answer 200 so bots do not retry.
  if (typeof req.body?.website === "string" && req.body.website.trim() !== "") {
    return res.status(200).json({ ok: true });
  }

  const parsed = leadSchema.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return res.status(400).json({
      error: first?.message ?? "Check your email address and try again.",
      code: "BAD_LEAD",
    });
  }

  const lead = parsed.data;
  const origin = originFor(req);
  const reportPath = safePath(lead.reportPath);

  try {
    const saved = await saveLead(lead, {
      ip: req.ip,
      userAgent: req.get("user-agent") ?? "",
    });

    const email = await sendReportEmail({
      to: lead.email,
      reportUrl: `${origin}${reportPath}`,
      intent: lead.intent,
      result: {
        currentCost: lead.currentCost || Math.max(0, lead.monthlySavings + lead.optimizedCost),
        optimizedCost: lead.optimizedCost,
        annualSavings: lead.monthlySavings * 12,
      },
    });

    console.info(
      JSON.stringify({
        event: "lead",
        id: saved.id,
        storage: saved.storage,
        intent: lead.intent,
        emailSent: email.sent,
        reason: email.reason,
      }),
    );

    return res.status(201).json({
      ok: true,
      id: saved.id,
      emailSent: email.sent,
      emailConfigured: Boolean(config.resendKey),
      message: email.sent
        ? "Sent. Check your inbox for the report."
        : "Saved. Email delivery is not configured on this instance, so use the copy-link button.",
    });
  } catch (error) {
    if (error instanceof StorageError) {
      console.error(
        JSON.stringify({ event: "lead_storage_failed", detail: error.detail || error.message }),
      );
      return res.status(503).json({
        error: "Could not save your details right now. Your report link still works — copy it and try again later.",
        code: "STORAGE_FAILED",
      });
    }
    console.error(JSON.stringify({ event: "lead_error", name: error.name ?? "Error" }));
    return res.status(500).json({
      error: "Something went wrong saving your details. Your report link still works.",
      code: "LEAD_UNKNOWN",
    });
  }
});

export default router;
