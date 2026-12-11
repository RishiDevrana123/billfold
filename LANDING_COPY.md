# LANDING COPY

The copy below is **shipped copy** from [`src/pages/Landing.jsx`](src/pages/Landing.jsx). Alternatives and the reasoning are included, but no A/B test has been run — there is no traffic data yet. Treat the alternatives as hypotheses.

Voice: direct, numerate, lightly dry. Receipts, not revolution. No “10x your AI ROI”. Short sentences. Fine print in public.

---

## 1. Meta and social

| Slot | Shipped |
| --- | --- |
| `<title>` | Billfold — your LLM bill has a cheaper twin |
| Meta description | A free LLM cost optimizer. Find the cheapest model that still clears your quality bar, then apply caching, batch, routing and committed capacity once each — with the math shown. |
| OG title | Billfold — your LLM bill has a cheaper twin |
| OG description | Paste a workload. Get a public cost report in two minutes. 20 models, 6 providers, no login. |
| OG image | Dynamic 1200×630 PNG showing annual savings, current vs optimised monthly cost and line count. |

The OG title is the hero line because it is the only line that needs to work with no context in a Slack or LinkedIn card.

---

## 2. Hero

### Eyebrow

> ● Meterline assignment · LLM cost optimizer

### H1

> Your LLM bill has a **cheaper twin.**

“Cheaper twin” is the whole product in two words: same workload, same quality bar, different price. It is more concrete than “optimize your AI spend” and less aggressive than “cut your LLM bill by 90%”.

### Lede

> Paste your workload. Billfold finds the cheapest model that still clears your quality bar, then layers caching, batch, routing and committed capacity — with the math shown and the double-counting removed.

Deliberate choices:

- “Paste your workload” sets the input, not the outcome.
- “Cheapest model that still clears your quality bar” is the differentiator in one clause.
- “Double-counting removed” is a claim a competitor would find hard to copy without changing their engine.
- “Committed capacity” is mentioned but not quantified, because it is a separate commercial lever.

### Primary CTA

> Find my cheaper twin →

### Secondary CTA

> Open a sample report

The sample report is important: it lets a sceptic see the output before investing two minutes in the form.

### Proof strip

> 6 providers · Quality-first · No login · Public share link

These are facts, not adjectives. No customer logos, because there are no customers yet.

### Floating receipt notes

> ANNUAL SAVINGS — $22,745
>
> 94.8% cheaper without touching quality

The sample numbers come from the same engine as the live report. They are labelled “sample” in the receipt footer.

---

## 3. Provider strip

> PRICES FROM
>
> OpenAI · Anthropic · Google Gemini · Mistral · DeepSeek · Groq

No logo images. Names in mono type are enough and keep the page light.

---

## 4. Method section

### Eyebrow

> The whole method

### H2

> Four levers. One fixed order.

### Body

> Most cost calculators add up every discount they can think of. That is how you get a 94% saving that evaporates in production. Billfold applies each lever once, to the price the previous lever left behind.

This paragraph is the positioning against every “stack all the discounts” calculator. It concedes that the big number is attractive and then explains why it is wrong.

### The four levers

| # | Title | Copy | Pill |
| ---: | --- | --- | --- |
| 01 | Downgrade | Find the cheapest model that still clears the quality bar you set. Not the cheapest model, full stop. | Quality is a task-specific tier, not a vibe. |
| 02 | Cache the prefix | If a fixed system prompt repeats, providers charge a fraction for those input tokens. Billfold only counts the share you tell it. | No invented cache hit rate. |
| 03 | Batch what can wait | Nightly jobs and backfills can take 24 hours. Batch APIs often halve the price. Interactive traffic stays out. | You choose the batchable share. |
| 04 | Route the easy traffic | Easy online requests go to the cheapest model that clears the bar, hard ones stay on the stronger model. | Off by default for code and agents. |

Each card has a claim and a restraint. The restraint is what makes the claim credible.

### Waterfall callout

> **Each lever owns only its own delta.**
>
> Downgrade first. Cache on the recommended model. Batch the share that can wait. Route only the easy online traffic. The four savings sum to exactly **current − optimised**. A test proves it.

The chain graphic reads: List price → Cached → Batched → Routed → Optimised.

---

## 5. Honesty section

### Eyebrow

> The honest part

### H2

> A quality bar you set, not a leaderboard we picked.

### Body

> Every recommendation is the cheapest model that clears your task-specific quality tier. We publish the tier matrix and the source for every score. If nothing lower-priced qualifies, we say so.

### Stats

> **20** models across 6 providers
>
> **4** quality bands, task-specific
>
> **0** numbers invented at report time

### Method card

> THE RULE
>
> “Find the cheapest model that clears the bar — then stop pretending every other discount stacks.”

Quality labels:

> **Frontier** — Non-negotiable quality
>
> **Good** — Ship it, keep an eye on evals
>
> **Cheapest** — Price wins after the floor

---

## 6. Intake section

### Eyebrow

> Plain-English intake

### H2

> Type it like you’d tell a colleague.

### Example input

> “We run a support bot on GPT-6.2 Astra, about 40k chats a month, 2,200 input and 350 output tokens. Long system prompt. Plus 200k nightly ticket tags on GPT-6.2 Sol that can wait for a batch.”

This example is deliberately specific. It shows the expected level of detail and demonstrates two lines with different tasks.

### Example response

> Two workload lines found. I guessed 65% repeated prefix on support and 85% batchable on tagging. Every guess is marked for review before it touches your report.
>
> `2 lines` `schema checked` `review required`

The response admits the guesses instead of presenting them as facts.

---

## 7. FAQ

### H2

> What this tool will not do.

### Lede

> No fake interviews. No “we found $40k” with a hidden asterisk. No pretending that committed capacity is free. Here is the fine print, in public.

### Questions and answers

**Does it double-count the levers?**

> No. Caching is calculated on the model after the downgrade. Batch is calculated on the cached price. Routing is calculated on the post-batch cost. Each lever owns only its own delta, and a test asserts the four levers sum exactly to current minus optimised.

**What if the honest answer is “you are already cheap”?**

> The report says so. Billfold never manufactures a saving to make a nicer headline. If nothing clears your quality bar at a lower cost, it keeps your current model and shows the zero-savings case.

**Where do the prices come from?**

> Official provider pricing pages, checked on 11 December 2026. Every model in the catalogue carries its source URL. Promotional rates are labelled and expiry dates are noted.

**Do I need an account?**

> No. The whole report is encoded in the share link, so there is no account, no dashboard and no cold outbound sequence. Email is optional and only used to send the report you asked for.

**Is the AI intake allowed to invent numbers?**

> It is allowed to guess, but every guessed field is labelled in the review panel before you apply it. The model output is validated against a strict schema; unknown models, out-of-range values and extra keys are rejected. If the LLM is unavailable, a clearly labelled local fallback fills a draft, and manual entry always works.

The FAQ does the job a sales page usually does — objection handling — without a testimonial.

---

## 8. Final CTA

### Eyebrow

> Your turn

### H2

> The cheapest token is the one you **stop overpaying for.**

### Body

> Two minutes, no account. If the honest answer is that your bill is already lean, the report will tell you that too.

### Button

> Analyze my workload →

### Microcopy

> Free · No login · Public report link included

---

## 9. Alternatives considered (not shipped)

No test has been run. These are copy directions, kept so the reasoning is visible.

### Hero alternatives

| Alternative | Why it was not used |
| --- | --- |
| “Cut your LLM bill by 90%.” | A claim the tool cannot always make, and the exact overpromise the honesty positioning argues against. |
| “The AI cost calculator that doesn't lie.” | Strong voice, but negative-first and vague about the actual job. |
| “Find your cheapest quality-safe model.” | Accurate but flat; no image, no reason to click. |
| “Your AI spend, audited in two minutes.” | “Audit” sounds like a compliance product; the tool is a pre-purchase decision aid. |

### CTA alternatives

| Alternative | Note |
| --- | --- |
| “Check my bill” | Warmer, but implies the user connects billing data, which they do not. |
| “Run the numbers” | Good for an engineer; less clear for a founder. |
| “Find my cheaper twin” | Shipped. Ties directly to the H1 and sets the mental model. |

### Tone alternatives

| Direction | Trade-off |
| --- | --- |
| Dry receipt (shipped) | Credible, differentiated, slightly austere. |
| CFO-friendly | “Reduce AI infrastructure spend without a quality regression.” Clear, but generic. |
| Engineer-to-engineer | More token-level detail above the fold. Strong for ICP, may lose founders. |
| Playful | “Your model is eating your margin.” Memorable, but harder to trust for a finance audience. |

---

## 10. Copy rules for future changes

1. **Never claim a saving the engine cannot produce.** If the workload is already efficient, the copy must make that a respectable outcome.
2. **Label guesses.** Any inferred field says so. No silent defaults presented as data.
3. **Put the caveat next to the claim, not in a footnote.** “Committed capacity” is always described as a commitment.
4. **No invented social proof.** No logos, testimonials, user counts or “trusted by” strips until they are real and permissioned.
5. **Use the customer's words.** Once [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) has entries, replace our nouns with theirs where it does not change the meaning.
6. **Keep the fine print public.** The exclusions are part of the product, not legal boilerplate.
7. **Re-check the date.** The pricing date in the FAQ and footer must match the catalogue.
