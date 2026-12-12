# GTM

## One-line positioning

**Billfold finds the cheapest LLM model that still clears your quality bar — and shows the math, line by line.**

It is a free diagnostic that produces a public, shareable cost report. Meterline is the paid next step: committed capacity at a lower rate for teams whose optimized spend is stable.

---

## The problem

Engineering teams ship an LLM feature, pick a model once, and never revisit the price. Three things then happen:

1. **The model mix goes stale.** A newer mid-tier model can match yesterday's flagship on the task at a fraction of the price.
2. **Discounts are left on the table.** Teams know caching and batch exist, but not how much of their traffic actually qualifies, or whether the discounts stack.
3. **The finance conversation is vague.** “We spend about $4k on OpenAI” is not a line-item report. Nobody can defend or prioritize a change.

The result is not usually a catastrophic bill. It is quiet 30–80% waste that nobody owns.

## Who feels it most

| Segment | Why now | Who buys |
| --- | --- | --- |
| Seed–Series B AI products | Model spend is a top-3 infrastructure cost and the team is small | Founder, CTO, head of engineering |
| AI feature teams inside larger companies | Central platform team is asked to cut spend without a quality regression | Engineering manager, platform lead |
| Agencies / consultancies | Need to show clients a credible cost plan | Technical director, founder |
| Finance / procurement in AI-heavy orgs | Need an audit trail for vendor spend | FP&A, procurement |

**Best first customer:** a 5–50 person company with a live LLM feature, $2k–$50k/month of provider spend, and an engineer who can answer basic token questions. They can act in a week and do not need a six-month procurement cycle.

**Not a fit yet:** pre-product teams with no traffic, or enterprises that need a formal security review before sharing a workload description.

---

## The wedge

A free public report is the product and the lead magnet.

1. User describes a workload or enters numbers.
2. Billfold produces a deterministic report: current vs optimized, four levers, top-3 options, honest gaps.
3. The report has a share link with a proper OG card, so it can be dropped into Slack or a board deck.
4. If the optimized spend is material and stable, the user can request a Meterline call from the same page.

Why this wedge works:

- **Low friction.** No login, no SDK, no security review to get a first number.
- **Shareable artifact.** The report sells internally when the person who ran it is not in the room.
- **Trust through restraint.** The zero-savings state and the “what we did not count” section make the big numbers more credible.
- **Natural expansion.** The report quantifies the account before a sales call. Meterline does not need a discovery call to learn the spend.

---

## Differentiation

| Alternative | What it does | Billfold's difference |
| --- | --- | --- |
| Provider cost calculators | Show one provider's list price | Cross-provider, quality-gated, with workload volume |
| “Switch to the cheapest model” advice | Optimizes price only | Keeps a quality bar and caps the intelligence drop |
| FinOps dashboards | Show what you already spent | Show what you *could* spend before you commit |
| LLM routers | Runtime optimization | Pre-purchase decision + shareable report + committed-capacity path |
| A consultant spreadsheet | Bespoke, slow, opaque | Instant, auditable, public methodology |

The defensible asset is not the price table; it is the **quality-gated, non-double-counting methodology** plus the report artifact. Both are public, which is the point.

---

## Messaging

### Hero

**Your LLM bill has a cheaper twin.**

### Subhead

Paste your workload. Billfold finds the cheapest model that still clears your quality bar, then applies caching, batch, routing and committed capacity — with the math shown and the double-counting removed.

### Three proof points

- 20 models across 6 providers, every price linked to its source.
- Four levers, one fixed order, tested so the savings sum exactly.
- No login. A public report link you can send to your team.

### Objection handling

| Objection | Response |
| --- | --- |
| “We already use the cheapest model.” | The report may say so. It also checks caching, batch and routing, and shows the quality gap you would take to go lower. |
| “Quality will drop.” | You set the quality bar. The engine caps how far the intelligence score may fall for frontier/good work. |
| “Our traffic is too variable for batch.” | Set the batchable share to zero. The engine will not count it. |
| “Prices change.” | Every model has a source URL and a checked date. The report is a point-in-time audit, not a contract. |
| “Is my data safe?” | No login, no workload database. The share link contains only the workload; email/company never enter it. |
| “What is Meterline?” | The optional committed-capacity layer. The 20% discount is shown separately because it requires a commitment. |

### Voice

Direct, numerate, lightly dry. Receipts, not revolution. No “10x your AI ROI” language. Short sentences. Show the fine print.

---

## Launch plan

### Week 0 — before the link is public

- [x] Deploy the app and verify Lighthouse and OG cards. _Live at <https://billfold-5lop.onrender.com>._
- [ ] Run 5 real reports on public-ish workloads: a support bot, a RAG app, an agent, a classifier, a coding assistant.
- [ ] Ask two engineers to run their own workload and watch where they hesitate.
- [ ] Fix the top three comprehension failures before any promotion.

### Week 1 — first 20 reports

- Post a short build note with one real report screenshot. Lead with the methodology, not the product.
- Share in 2–3 communities where the ICP already talks about model costs (not generic “AI” groups).
- DM 10 founders/engineering leads who have publicly discussed LLM costs. Ask for a workload, not a meeting.
- Offer to run the report *for* them from a description if they are short on time.

### Week 2–3 — conversations and proof

- Turn the best anonymized reports into case-style posts: what the workload was, what the levers did, what the honest caveat was.
- Run the real customer interviews in `CUSTOMER_CONVERSATIONS.md`.
- Add a “request a Meterline call” path for reports above a materiality threshold (e.g. $1k/month optimized spend).
- Publish the methodology page and the price-source date.

### Week 4 — decide

- Is the free report being shared? Track copied links and report views (if instrumented).
- Are qualified users asking for the call? Track intent.
- If reports are run but not shared, the artifact is not compelling enough.
- If shared but no calls, the Meterline offer or threshold is wrong.

---

## Channels

| Channel | Role | Why |
| --- | --- | --- |
| Founder/engineering DMs | First 20 reports | Direct, high-signal, no audience required |
| Technical communities (Slack/Discord/forums) | Credibility | Where the ICP already debates model choice |
| LinkedIn / X build-in-public posts | Distribution | Receipt screenshots and the “no double-counting” claim are shareable |
| SEO pages (“GPT-6.2 Astra vs Gemini 4 Neon cost”) | Long tail | High-intent searches; each page can use the same engine |
| Partnerships with AI agencies | Distribution | They need a cost artifact for clients |
| Meterline sales team | Expansion | The report quantifies the account before the call |

Avoid: broad paid ads before the report is proven, generic “AI newsletter” sponsorships, and cold email that claims a saving the prospect never shared.

---

## Sales motion

```text
Free report
   │
   ├─ savings < $500/mo or quality bar already optimal
   │     └─ no call. Send the report, offer a price-drop alert.
   │
   ├─ savings $500–$2k/mo
   │     └─ email the report, offer a 15-min review of the levers.
   │
   └─ savings > $2k/mo and stable volume
         └─ Meterline call: verify workload, model migration plan,
            committed-capacity quote, 20% discount.
```

The report is the qualification. The call is not a demo; it is a working session on the three biggest lines.

**Sales assets**

- The public report link (always send it, never a PDF screenshot).
- A one-page “what we did not count” appendix.
- A migration checklist: eval set, canary, fallback model, rollback trigger.
- A committed-capacity quote with the 20% discount separated from the four levers.

---

## Pricing and packaging

### Free

- Unlimited manual reports.
- Public share link.
- AI intake within a daily cap.
- No login.

### Meterline committed capacity

- 20% off the optimized spend, shown separately.
- Requires stable volume and a term commitment.
- Sold after a report, not before.

### Future paid tier (not built)

- Private reports, team workspaces, saved history.
- Provider usage import.
- Custom quality evals and routing policy.
- Price-drop alerts.
- SSO and audit logs.

Do not charge for the report in the first version. The report is the distribution.

---

## Metrics that matter

| Stage | Metric | Early target |
| --- | --- | --- |
| Acquisition | Reports created / week | 20 in week 1, 50 by week 4 |
| Activation | Reports with ≥ 2 lines | ≥ 50% |
| Value | Median identified annual savings | ≥ $5k |
| Sharing | Share links copied / report | ≥ 20% |
| Lead | Email or call intent / report | 5–10% |
| Sales | Qualified calls / month | 5 by week 4 |
| Quality | Report → call → committed capacity | Track, no target yet |

Full definitions in [METRICS.md](METRICS.md).

---

## Risks

| Risk | Mitigation |
| --- | --- |
| Prices go stale | Source URL per model, checked date in the UI, monthly review |
| Quality tiers are contested | Publish the matrix, allow overrides, invite customers to supply evals |
| Report links are too long | Short-link table in v2 |
| Free users never convert | Only pitch Meterline when savings and stability justify it |
| LLM cost of the free tool | $1/day default cap, manual form fallback |
| Trust deficit (“another AI cost tool”) | Show the math, the zero state and the exclusions |
| Sensitive workloads | No workload database; share link contains inputs only. Add a “redact labels” option later |
| Sponsor conflict | Billfold recommends across providers, not only Meterline. The 20% lever is separate and optional. |

---

## What is not claimed

- No customers, revenue, waitlist or conversion numbers are claimed; none exist yet.
- No logos, testimonials or interview quotes are invented.
- The “20% committed capacity” is the Meterline offer modelled in the assignment, not a signed commercial term.
