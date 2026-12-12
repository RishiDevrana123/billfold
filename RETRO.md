# RETRO

A retrospective on the real work of **11–12 December 2026**. No invented usage numbers or customer quotes.

---

## What went well

### The invariant was designed before the UI

The “four levers sum to current − optimised” rule came from a simple question: what would make this report trustworthy? Every UI decision downstream — the lever table, the equation, the line-by-line bars — derives from that invariant. Writing the test first meant the engine could be changed without fear.

### Shared code removed a whole class of drift

The price book, quality tiers, schemas and cost engine live in `shared/` and are imported by both Vite and Node. There is no second copy of a price or a validation rule on the server. The AI intake is validated by the same code as the manual form. This is the single most useful architectural decision in the repo.

### The failure states are first-class

The product works with no API key, no database and no email provider. The AI intake can fail in five ways and each one leads to the manual form rather than a dead end. The report link can be corrupt and still produce a clear page. The lead form can save without sending email. This makes the assignment demo robust on a reviewer's machine.

### The design has a point of view

The receipt metaphor is not decoration. It explains the product: line items, a re-priced total, fine print, a stamp. The cream paper, mono provenance labels and acid-green highlighter are consistent across landing, analyzer and report. It avoids the generic purple-gradient SaaS look without adding heavy dependencies.

### Honesty is encoded, not just written

- The zero-savings case is a real UI state.
- “AI guess” tags are per field.
- The local fallback is labelled as a fallback.
- The Meterline discount is separate from the four levers.
- The pricing source and date appear in the product.
- The report says what was not counted.

---

## What did not go well

### The build history cannot be manufactured

The brief wants six dated log entries and commits on five distinct days. The app was built in one day and deployed on the next. I chose to ship an honest log with two real entries and visible placeholders rather than fabricate a week of work. That means **the submission is not yet compliant on history** until the builder does four more real sessions. This is the biggest gap.

### Customer conversations are still empty

The brief is explicit that invented interviews are an instant rejection. No interviews were conducted in this session, so `CUSTOMER_CONVERSATIONS.md` is a template. The product assumptions are therefore untested against real users. The most valuable next action is not more code; it is two real conversations.

### Type-check scope is narrower than ideal

`npm run typecheck` checks `shared/` and `tests/`, not the React components or Express routes. Checking third-party CommonJS packages with `checkJs` produced hundreds of irrelevant errors, so I scoped the check to the domain layer where the invariants live. It works, but it is not the same as full TypeScript. This is documented rather than hidden.

### The quality model is a judgement call

Artificial Analysis scores are one signal. A model can have a high index and still be wrong for a specific task. The task overrides are hand-written and debatable. The product says this, but a customer with their own eval set would rightly want to supply it.

### Routing is modelled, not measured

The 60/40 easy/hard split is a fixed assumption. It produces a real lever, but it is not derived from the customer's traffic. It should be configurable in v2, and the UI should probably let the user say “I don't trust routing” and turn it off.

### Some provider pricing details need a second verification pass

Mistral's batch discount and some promotional rates were modelled from the pricing pages and are flagged in `PRICING_SOURCES.md`. Before using this commercially, re-check each source on the day of a quote. Prices move faster than product copy.

### Report links are long

Stateless links avoid a database and login, but a three-line workload produces a long URL. It works in email and Slack, but it is not pretty. A short-link table is the obvious v2.

---

## What I would do differently

1. **Talk to two users before writing the quality-tier code.** The most consequential product decision was made from public benchmarks, not from a customer's eval pain.
2. **Build the deployed version earlier.** Local Lighthouse and OG previews can differ from production. Deploy on day one, then iterate.
3. **Make routing a user-controlled toggle from the start.** It is the least certain lever and currently always on for eligible tasks.
4. **Add a price-update script.** The catalogue is hand-maintained. A small script that diffs official pricing pages would reduce stale-price risk.
5. **Use a proper database for the budget counter** even at this size. A JSON file is fine for a demo, but a Postgres row is barely more work and survives deploys.
6. **Do the real customer conversations on day two, not after the code.** They would have changed the landing copy and possibly the entire “quality bar” framing.

---

## What I would keep

- The fixed waterfall and its test.
- The shared domain layer.
- The receipt design language.
- The manual-form fallback on every AI failure.
- The separate Meterline lever.
- The honest zero state.
- The plain-language explanation of what is not counted.

---

## Next 10 days (honest plan)

| Day | Work |
| --- | --- |
| 12 Dec | **Done:** deployed to Render, fixed the production build, ran Lighthouse, split the analyzer/report bundles, wrote real build-log Entry 2 |
| 13 Dec | Run two real customer conversations; log them verbatim with permission |
| 14 Dec | Fix the top usability finding from those conversations; add routing toggle |
| 15 Dec | Add a second real conversation; test lead email end-to-end with Resend |
| 16 Dec | Final QA, screenshots, README deploy links, Lighthouse re-run |
| 17 Dec | Submit; no new features, only verification |

---

## Confidence

| Area | Confidence | Why |
| --- | --- | --- |
| Cost engine correctness | High | Pure functions, 27 tests, explicit invariant |
| AI intake robustness | High | Strict schema + same validator + manual fallback |
| Abuse protection | Medium-high | Per-IP + daily cap, but single-process |
| Deployment readiness | High | Live on Render; health, reports, OG tags, leads and Lighthouse verified on the deployed origin |
| Product-market fit | Low | No real customer conversations yet |
| Submission compliance | Medium | Code, docs, repo, deployment and Lighthouse complete; four build-log entries, four more calendar days and interviews still pending |
