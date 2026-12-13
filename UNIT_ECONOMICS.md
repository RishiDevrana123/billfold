# UNIT ECONOMICS

All figures are **modelled estimates in USD for December 2026**, not observed revenue or invoices. The point is not to prove a profitable business; it is to show the free tool is cheap enough to give away and to separate its cost from Meterline's committed-capacity economics.

## 1. What a converted customer is worth

Assumptions, stated so they can be argued with:

- Average converted customer has **$8,000/month of optimised LLM spend**. At a 20% committed-capacity discount they sign a **$6,400/month contract, $76,800/year**.
- Meterline buys the underlying capacity at a wholesale discount and resells at 20% off list. Modelled **gross margin: 30%** — i.e. **$23,040 gross profit per customer per year**.
- Average contract life: **2 years** (capacity commitments renew; model prices fall, which pressures renewal).
- **LTV ≈ $46,000.** CAC target: **under $15,000**, payback under 8 months.

Meterline's true margin is internal data the brief does not provide. The model direction is what matters: a single mid-size conversion pays for a lot of free reports.

## 2. CAC by channel

| Channel | Monthly cost | Customers/month | CAC |
| --- | ---: | ---: | ---: |
| Founder/engineer DMs | $2,000 (40 h at $50/h) | 0.35 | ~$5,700 |
| Communities + Show HN | $500 (10 h) | 0.25 | ~$2,000 |
| Agency partners (20% rev share) | $4,600 variable | 0.10 | ~$4,600 + $4,600 rev share |
| SEO comparison pages | $1,000 (content) | 0.10 after month 6 | ~$10,000 early, near-zero later |
| Meterline's own book | $500 (CSM time) | 0.80 | ~$625 |

Assumption behind the DM line: 200 touches → ~9 reports (4.5%) → ~1.4 calls (15% of reports) → 0.35 customers (25% of calls).

## 3. Conversion rates needed

The funnel is **report → email → call → paying customer**:

| Step | Modelled rate |
| --- | ---: |
| Report → email or explicit call intent | 8% |
| Email/intent → call booked | 20% |
| Call → committed-capacity customer | 25% |
| **Report → customer** | **0.4%** |

At 0.4%, one customer costs 250 reports. With $2,000/month of blended acquisition spend producing ~150 reports/month, that is ~0.6 customers/month — enough to cover the tool's ~$20/month running cost many times over. **The free tool is profitable at a 0.4% close rate as long as CAC stays under $15k.** If report→call drops below 10%, the offer is wrong, not the math.

## 4. $1M ARR in 18 months

At $76,800 ACV, **$1M ARR needs 14 customers**. At 0.4% report→customer, that is **3,500 reports over 18 months, ~195/month average**. A realistic ramp — 20 reports in week 1, 60/month by month 3, 300/month by month 12 — gets there with margin. The binding constraint is not traffic; it is that **25% of calls must close and 20% of high-savings leads must take a call**, which requires the report to be trusted by a finance-literate buyer.

What would have to be true: median identified savings stay above $5k/year (otherwise no call), committed-capacity contracts keep a 30% gross margin, and at least one channel produces 50+ reports/month without paid spend. If savings are real but nobody books, the problem is the Meterline offer, not the report.

## 5. Cost to run the free tool

- **Manual report:** ~$0 (computed in the browser; static files).
- **AI parse:** ~$0.0005 typical, ~$0.00085 worst case; capped at **$1/day default, hard $5/day**, so at most **$30–$150/month**.
- **Lead:** ~$0.001 (Supabase free tier + Resend free tier).
- **Hosting:** $0 on the current Render free tier (≈50 s cold start); $7/month for always-on.

**Fixed cost: ~$20/month at assignment scale.** The expensive part (the calculation) runs on the client; the AI is optional. That is why the free wedge works.
