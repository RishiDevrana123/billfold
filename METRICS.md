# METRICS

> **Instrumentation status: none.** No analytics, event pipeline or dashboard is wired up in this build. This file defines the metrics and the events that *would* be tracked. It does not report numbers, because there are no users yet.
>
> Do not fill this file with invented traffic, conversion or savings figures. Add a real measurement section only after a real deployment and a real analytics tool.

---

## North star

**Qualified monthly savings identified — in dollars — from reports that are actually shared.**

Why not “reports created”? Because a report that is run and abandoned has no value. Why not “leads”? Because a lead is a downstream event; the product's job is to produce a credible, shareable saving number. The metric combines value (savings) with distribution (shared), which is what the Meterline wedge depends on.

A secondary north star for the paid motion: **committed-capacity conversations started from a report** (not raw calls booked).

---

## Funnel

```text
Visit
  │
  ├─▶ Start analyzer            (intent)
  │      │
  │      ├─▶ Complete a valid workload   (activation)
  │      │      │
  │      │      ├─▶ View report          (value delivered)
  │      │      │      │
  │      │      │      ├─▶ Copy/share link     (distribution)
  │      │      │      ├─▶ Submit email         (lead)
  │      │      │      └─▶ Request Meterline call (sales intent)
  │      │      │
  │      │      └─▶ Abandon form         (friction)
  │      │
  │      └─▶ Use AI intake
  │             ├─▶ Review draft
  │             ├─▶ Apply draft
  │             └─▶ Fall back to manual
  │
  └─▶ View a shared report      (viral / internal forwarding)
         └─▶ Start own analyzer (conversion from shared link)
```

---

## Event definitions

Events are named in `object_action` form. Properties are deliberately small and contain **no workload contents, email, company or IP**.

| Event | When | Properties | Notes |
| --- | --- | --- | --- |
| `page_view` | Route render | `route`, `referrer_domain`, `utm_*` | No query string beyond allowlisted UTM keys. |
| `analyzer_started` | First input focus or preset click | `entry` = `manual` \| `ai` \| `preset` \| `shared_report` | Fires once per session. |
| `line_added` | Add/duplicate line | `line_count` | Cap is 8. |
| `line_removed` | Remove line | `line_count` | |
| `preset_applied` | Preset chip | `preset_id` | |
| `intake_submitted` | AI parse request | `description_chars` (bucket) | Do not send the description. |
| `intake_succeeded` | Valid draft returned | `mode` = `ai` \| `heuristic`, `line_count`, `duration_ms` | |
| `intake_failed` | Error returned | `code`, `status`, `fallback` | Codes from [PROMPTS.md](PROMPTS.md). |
| `intake_applied` | User clicks “Looks right” | `line_count`, `guessed_field_count` | |
| `intake_discarded` | User discards draft | `line_count` | |
| `report_created` | Valid workload submitted | `line_count`, `current_cost_bucket`, `optimized_cost_bucket`, `savings_bucket`, `savings_pct_bucket` | Buckets, never exact values, if privacy matters. |
| `report_viewed` | Report page render | `source` = `own` \| `shared`, `line_count` | |
| `share_copied` | Copy-link success | `method` = `clipboard` \| `native_share` \| `print` | |
| `lead_submitted` | Lead API success | `intent`, `has_company`, `email_sent` | **Never** the email address. |
| `lead_failed` | Lead API error | `code`, `status` | |
| `meterline_clicked` | CTA to the call form | `savings_bucket`, `optimized_spend_bucket` | |
| `zero_savings_viewed` | Report with savings < $1 | `line_count` | Honest-state metric. |
| `quality_warning_shown` | A line has `qualityMismatch` | `task`, `quality` | Measures how often the bar blocks a downgrade. |
| `error_shown` | User-visible error | `surface`, `code` | No stack traces or payloads. |

### Privacy rules

- Do not send workload descriptions, prompts, model inputs or outputs.
- Do not send email, company, role or raw IP.
- Do not send the full report URL (it contains the workload). Send `report_id` only if ids are random and not reversible; otherwise send nothing.
- Honour Do Not Track / Global Privacy Control if analytics is added.
- If using a third-party analytics tool, self-host or use a privacy-first provider; do not put a session recorder on a page where people type workloads.

---

## Target funnel (hypothesis, not measured)

These are starting targets for the first four weeks after launch. They are guesses, clearly labelled.

| Stage | Metric | Week 1 | Week 4 | Why |
| --- | --- | ---: | ---: | --- |
| Acquisition | Unique visitors | 100 | 500 | Enough to learn, not a growth target. |
| Intent | `analyzer_started` / visitor | 25% | 35% | The hero CTA is the main path. |
| Activation | `report_created` / analyzer start | 50% | 60% | Form friction is the main suspect. |
| Value | Median identified annual savings | $3,000 | $5,000 | A meaningful but honest number. |
| Distribution | `share_copied` / report | 15% | 25% | Tests whether the artifact is forwardable. |
| Lead | `lead_submitted` / report | 5% | 10% | Email is optional; most users should not need it. |
| Sales | `meterline_clicked` / report | 1% | 3% | Only material accounts should click. |
| Quality | AI intake failure rate | < 10% | < 5% | Fallback should be rare, not normal. |
| Honesty | `zero_savings_viewed` share | unknown | 10–20% | A healthy sign, not a failure. |

### Guardrails

| Guardrail | Threshold | Action if breached |
| --- | --- | --- |
| Daily LLM spend | $1 default / $5 hard | Investigate abuse; tighten per-IP limit |
| AI intake p95 latency | 8 s | Check provider; consider a faster model |
| Report decode errors | < 1% of views | Check codec versioning and link truncation |
| Lead failure rate | < 2% | Check Supabase/Resend configuration |
| Error rate (5xx) | < 1% | Roll back the last deploy |
| Lighthouse Performance (mobile) | ≥ 85 | Split below-the-fold report sections; keep the analyzer lazy |

---

## Definitions that need care

### “Report created”

Count only when the workload passes validation and the user navigates to a report. Do not count a page view of `/analyze` or a preset click.

### “Savings identified”

Use **annual savings** from the engine, not a marketing multiplier. Exclude Meterline's 20% from the headline savings metric; report it separately as `meterline_upside`. Otherwise the north star inflates with a commercial lever the user has not bought.

### “Qualified savings”

A report is qualified if:

- it has at least one line,
- the workload is not a sample/demo (`preset_id` may still be real, so use judgement),
- the savings number is produced by the deterministic engine,
- the user either copied the share link or submitted a lead.

This prevents counting idle curiosity as value.

### “Share”

Only count a successful clipboard write or native share. A click on a disabled button or a failed permission is not a share.

### “Meterline conversation”

A conversation is real only if there is a dated note in [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) or a CRM record. A CTA click is intent, not a conversation.

---

## What not to optimize

- **Time on page.** The best outcome is a fast, decisive report. Longer is not better.
- **Lines per report.** More lines is not more value; it may be more friction. Track the distribution, not the average as a target.
- **AI intake usage.** The manual form is a first-class path. If 100% of users use manual, the product still works. Do not push AI to inflate a vanity metric.
- **Email capture rate at the expense of the report.** Never gate the report behind an email. It is free and public by design.
- **Big claimed savings.** The honest zero state is a feature. A rising average saving could mean the quality guard is too loose.

---

## Instrumentation plan (not built)

If analytics is added:

1. Choose a privacy-first, cookieless tool or a self-hosted endpoint.
2. Add a small `track(event, props)` client helper with an allowlist of event names and property keys.
3. Send events to a same-origin `POST /api/events` that validates with Zod and forwards to the provider; never expose a write key in the browser.
4. Add server-side events for `intake_succeeded`, `intake_failed`, `lead_submitted`, `lead_failed` so client ad-blockers do not hide the truth.
5. Add a `/api/metrics/summary` admin endpoint behind a token for a daily digest: reports, AI failure rate, leads, spend, top tasks, savings distribution.
6. Document retention and deletion. Default retention: 90 days for raw events, aggregates only after that.
7. Add a cookie/consent banner only if the chosen tool requires it. Prefer a tool that does not.

Until this exists, the only real numbers are:

- tests passing (27),
- Lighthouse scores (deployed: 91 landing, 95 analyzer, 87–88 report; 100 accessibility/Best Practices/SEO),
- LLM spend in `data/llm-spend.json`,
- lead rows in Supabase or `data/leads.jsonl`.

Do not present those as product traction.
