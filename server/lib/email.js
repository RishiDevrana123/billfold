import { config } from "../config.js";
import { money } from "../../shared/models.js";

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

/**
 * Transactional email via Resend. If no key is configured the lead is still
 * stored; the API reports emailSent:false instead of pretending it sent.
 */
export async function sendReportEmail({ to, reportUrl, result, intent }) {
  if (!config.resendKey) return { sent: false, reason: "not_configured" };

  const annual = money(result.annualSavings);
  const current = money(result.currentCost);
  const optimized = money(result.optimizedCost);
  const callLine =
    intent === "call"
      ? "<p style=\"margin:16px 0;padding:12px 16px;background:#EAF7CF;border-radius:10px;color:#173D2B\"><strong>Meterline call requested.</strong> A cost specialist will reply within one business day.</p>"
      : "";
  const subject =
    intent === "call"
      ? `Your Billfold report + Meterline call request — ${annual}/year`
      : `Your Billfold report — ${annual}/year in potential savings`;

  const html = `<!doctype html><html><body style="margin:0;background:#F6F3EA;font-family:Arial,Helvetica,sans-serif;color:#11120F">
  <div style="max-width:580px;margin:0 auto;padding:32px 20px">
    <div style="background:#FFFDF7;border:1px solid #D9D4C5;border-radius:18px;padding:28px">
      <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#5E6157">Billfold · LLM cost report</div>
      <h1 style="font-size:30px;line-height:1.15;margin:14px 0 8px">${annual} a year is on the table.</h1>
      <p style="color:#5E6157;margin:0 0 22px">Your workload could go from ${current}/month to ${optimized}/month using the levers in your report.</p>
      <a href="${escapeHtml(reportUrl)}" style="display:inline-block;background:#11120F;color:#FFFDF7;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">Open my report</a>
      ${callLine}
      <p style="font-size:13px;color:#5E6157;margin:22px 0 0">You are receiving this because you asked Billfold to email your report. No login, no newsletter. Reply to this email if you want it deleted.</p>
    </div>
    <p style="font-size:12px;color:#7C7F73;text-align:center;margin:16px 0 0">Billfold · Find your LLM bill's cheaper twin</p>
  </div></body></html>`;

  const text = `Your Billfold report\n\nPotential annual savings: ${annual}\nCurrent: ${current}/month\nOptimized: ${optimized}/month\n\n${reportUrl}\n\n${intent === "call" ? "Meterline call requested — a specialist will reply within one business day." : ""}\n\nYou asked for this report. Reply to have your data deleted.`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.resendFrom,
        to: [to],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error(JSON.stringify({ event: "email_failed", status: response.status, detail: body.slice(0, 160) }));
      return { sent: false, reason: "provider_error" };
    }
    return { sent: true };
  } catch (error) {
    console.error(JSON.stringify({ event: "email_failed", detail: error.name }));
    return { sent: false, reason: "network_error" };
  }
}
