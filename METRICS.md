# METRICS

> **No analytics are wired up.** This file defines what would be measured; it reports no numbers because there are no users yet. Nothing here is filled with invented traffic or conversion data.

## North star

**Qualified annual savings identified by shared reports, in dollars.**

Not reports created: a report that is run and abandoned has no value. Not leads: a lead is downstream of the product doing its job. This metric multiplies the value of the output by whether anyone was convinced enough to send it to a colleague — which is exactly the Meterline wedge. It also fits a tool people use **a few times a year**, at budget reviews and model launches, instead of pretending they will come back daily.

Secondary north star for the paid motion: **committed-capacity conversations started from a report link**, not raw calls booked.

## Three input metrics

1. **Completion rate** — valid workload submitted ÷ analyzer started. Measures whether the token questions are answerable without help. If this falls, the form is too long or the AI intake is not landing.
2. **Share rate** — share links copied ÷ reports viewed. Measures whether the artifact is good enough to forward. This is the growth loop; without it there is no free distribution.
3. **Report → email/call intent** — the fraction of report viewers who leave an email or ask for a Meterline call. Measures whether the savings number is material and credible to the buyer.

Supporting inputs: AI-intake success rate (target > 95%, counting heuristic fallback as a fallback, not a success), median lines per report (≥ 2 means a real workload, not a toy), and time-to-first-report (target < 2 minutes).

## What to instrument first

Route views, `analyzer_started` with entry source, `report_viewed`, `share_copied`, `lead_submitted`, and `call_requested`. Every event carries a small allowlisted property set — no workload contents, no email, no IP. The first dashboard should be a four-step funnel (start → complete → view report → share/lead) split by referrer, because the first question is whether Hacker News traffic behaves differently from a shared link.

## What would change direction

- **Report → share below 10%** after 200 reports: the artifact is not shareable. Stop adding features and fix the report's headline and OG card.
- **Completion below 40%**: the input asks too much. Cut token fields behind "advanced" and default them from task type.
- **Median identified savings below $1,000/year** across 50 real reports: the audience is too small for Meterline; pivot the tool toward high-volume batch workloads or a different buyer.
- **Share rate healthy but call intent below 3%**: the Meterline offer, not the report, is the problem. Test a different threshold or a smaller first commitment.

The one number that would make me stop entirely: **fewer than 5% of report viewers doing anything at all** after 500 sessions. That means the report reads as a curiosity, not a decision tool.
