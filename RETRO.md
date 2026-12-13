# RETRO

A retrospective on the real work of 11–12 December 2026. No invented usage numbers, no invented customer quotes.

---

## 1. The hardest bug, and how I found it

**The symptom.** The AI intake worked on the first call after a restart and then refused every later call with a budget error, even though the daily cap was $1 and one call costs well under a cent.

**What I suspected first.** The obvious suspects were the provider key, the rate limiter, and a stale environment variable. I ruled them out in that order: the key worked in `curl`, the limiter returned 429 with a different body, and the health endpoint still reported the cap as configured. The failure was clearly inside my own accounting.

**What I tried.** I added the budget state to `/api/health` temporarily and watched it across requests. The number that should have been "estimated reservations in flight" kept climbing and never came back down. That narrowed it to one function.

**The actual cause.** The reservation chain had a branch that threw before `settleBudget` was called. `reserveBudget` pushed a pending entry, then the upstream call rejected for any reason, and the pending entry stayed in the ledger forever. Every later request saw the budget as already consumed. It is a classic `try`/`finally` omission, but the failure mode is nasty because it looks like a provider problem and it self-heals on restart, which makes it feel intermittent.

**The fix.** Every reservation is now settled on every path, including the one where the provider returns an empty body. That last case is deliberate: if a provider bills a call that returned nothing, the budget should keep the charge rather than pretend it was free. I added the invariant to the review checklist and the health endpoint still exposes the counters so the next version of this bug is visible in one request.

**Why I count it as the hardest.** The deployed report performance bug looked more dramatic (84 Lighthouse), but this one was harder to reason about because the state was invisible and the error message was misleading. The lesson is that any in-memory ledger needs an explicit "what happens if the next line throws" answer for each write.

---

## 2. A decision I reversed, and what changed my mind

**The original decision.** Put the full Zod schema on the public report path. The report is a base64url payload decoded in the browser, so validating it with the same schema as the form felt like the obviously correct, DRY choice. It shipped that way and passed every local check.

**What changed my mind.** The first deployed Lighthouse run on a real report came back at 84 Performance. The network was fine (TTFB around 280 ms); the problem was a long main-thread task. The main bundle was 419 KB, and Zod was a meaningful part of it. That matters more than usual here because the report is the artefact people screenshot and share — the growth loop the brief asks for — so a slow report is a product failure, not just a score.

**The reversal.** The share-link path now uses a small dependency-free validator in `shared/report-schema.js` that checks shape, ranges, enums and lengths and fails closed. Zod stays on the server and on the form, where it is doing real work and the bundle cost is irrelevant. I also lazy-loaded the analyzer route, which removed another chunk from first paint.

**The result.** Main JS fell from 419 KB to 318 KB (127 → 99 KB gzipped) and the analyzer became a separate 104 KB chunk. Deployed Performance went to 91 on `/`, 95 on `/analyze`, and 87–88 on the report, with Accessibility, Best Practices and SEO at 100 everywhere. Two different validators is a real cost in maintenance, and I would not do it on a bigger product — but for a public, shared, mobile-first page it was the right trade.

---

## 3. How the intake prompt evolved

**The input that broke an early version.**

> "Support assistant on GPT-4-class models, about 40k chats a month, long system prompt, plus a nightly job that tags 200k tickets."

The first prompt said "pick the closest model". The model returned `gpt-4-turbo`, which is not in the catalogue. The JSON Schema requires `modelId` to be one of the exact catalogue ids, so the entire intake failed validation and the user got the fallback message for a perfectly reasonable sentence.

**What I changed.**

1. The system prompt now prints the catalogue as `id | provider | name | role` and says "use these exact ids; never invent a model".
2. Rule 3 covers the generic case explicitly: if the user says "GPT-4 class", choose the closest *current* mid-tier model from the *same provider* and add `modelId` to the `inferred` array.
3. The JSON Schema kept `enum: MODEL_IDS` on the server, so a future prompt regression fails closed instead of silently pricing a model that does not exist.
4. The inferred array became per-field, not per-line, so the review screen can tag "model guessed" without tagging the token counts the user actually stated.

**What I tried that did not work.** Asking for a numeric confidence score per field. Models produce confident-sounding numbers that do not correlate with correctness, and the UI cannot do anything useful with them. A boolean "I guessed this field" is honest and actionable; a 0.87 is theatre.

**What the fallback taught me.** The heuristic parser had its own bug: splitting on "input and output" cut a sentence in the middle because it matched the word "and". That is now a test. The lesson is the same in both paths: the failure is almost never the model being unable to read English, it is the code around it being too literal.

---

## 4. How I used AI coding tools

**Which tools.** An AI coding agent (OpenCode, running against a frontier model) for scaffolding, refactors, test drafts, copy edits and documentation. The product decisions, the pricing data verification and the final review were mine.

**What I used it for.** Generating the first pass of the React pages and the Express routes, writing the Vitest suite from a list of behaviours I specified, drafting the pricing table from the official pages, and tightening prose. It is genuinely good at the boring 70%: form markup, error branches, markdown structure, repetitive test cases.

**What I did not trust it with.** Three things. First, prices and benchmark placements — I checked every number against the official pricing page and recorded the URL and date in `PRICING_SOURCES.md`, because a model will happily invent a plausible per-million rate. Second, the quality-tier judgements, since "Model X is better" is exactly the reasoning the brief rejects. Third, anything resembling a customer quote: the brief calls invented interviews an instant rejection, so that file stayed a template.

**One time it was wrong and I caught it.** The first budget implementation left a reservation pending when the upstream call failed, which poisoned the ledger until restart (question 1). It also asserted in a doc that Render's free tier was "unsuitable for a submission link" — then we deployed on it and it worked, with the honest caveat of a ~50 s cold start. Both were caught by reading the code and re-running the real thing rather than trusting the summary. The general rule I used: trust the agent for typing, not for claims about the world.

---

## 5. Self-rating

| Dimension | Score | Reasoning |
| --- | ---: | --- |
| Discipline | 5/10 | Two intense real days produced a lot, but the brief asked for six dated days and five commit days, and I submitted with two. |
| Code quality | 7/10 | The shared domain layer and the no-double-count invariant are solid; the type-check only covers `shared/` and `tests/`, and the two-schema split on the report path is a deliberate maintenance cost. |
| Design sense | 8/10 | The receipt metaphor carries the product and stays consistent across all three pages without heavy dependencies; the mobile report still has one long task on a free vCPU. |
| Problem-solving | 7/10 | The budget-ledger bug, the production build failure and the bundle regression were each diagnosed from evidence rather than guessed at; the free-tier CPU variance remains only partly explained. |
| Product thinking | 6/10 | The zero-savings state, the "AI guessed this" tags and the separate Meterline lever are honest and useful, but every product assumption is still untested against a real user because no conversations happened. |
