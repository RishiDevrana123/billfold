# CUSTOMER CONVERSATIONS

> **Status at submission: 0 conversations.**
>
> Three real conversations are required and none were conducted before this submission. The brief is explicit that invented interviews are an instant rejection, so this file contains **zero fabricated quotes, names or spend figures**. Everything below is a recruitment plan, an interview script and a note-taking template — material to run the interviews, not a substitute for them.
>
> This is the honest cost of a two-day build: the product is shipped, the market assumptions are not yet tested. I would rather lose the marks than invent three people.

---

## Why this file is empty

The application was built on **11–12 December 2026**. No customer conversations were conducted in that window. Writing plausible quotes would be easy and would also be fraud. The honest state is: prototype built, assumptions untested.

The three biggest untested assumptions are:

1. Teams know their monthly request volume and token counts well enough to use the tool.
2. Quality is the main reason teams do not downgrade models — more than switching cost, procurement or inertia.
3. A shareable report is useful enough to forward internally, rather than a novelty.

Each interview below is designed to test one or more of these.

---

## Recruitment plan

### Who to talk to

Aim for **5–8 conversations** across at least three roles. Do not only talk to other engineers who agree with you.

| Segment | Role | Why | Target |
| --- | --- | --- | --- |
| Seed–Series B AI product | CTO / founding engineer | Owns the bill and can change the model | 3 |
| AI feature team, larger company | Engineering manager / platform lead | Feels the cost pressure but does not own the vendor contract | 2 |
| Agency / consultancy | Technical director | Repeats the same cost exercise for clients | 1 |
| Finance / procurement | FP&A or procurement lead | Sees the invoice, not the token counts | 1 |
| Failed / churned user | Anyone who ran a report and stopped | Tells you why the artifact is not useful | 1 |

### Where to find them

- Warm network first: former colleagues, founder Slack groups, local meetups.
- Public build-in-public posts: reply to people who have posted an LLM bill or a model-migration story.
- Communities where the ICP already discusses model choice (not generic “AI” groups).
- Do **not** cold-DM with a claimed saving. Ask for a workload, not a meeting.

### The ask

> “I'm building a free tool that re-prices an LLM workload across providers and shows the quality tradeoff. I'm not selling anything. Would you give me 20 minutes to walk me through how you currently pick models and whether this report would be useful? I'll send you the report for your own workload afterwards.”

### Consent and recording

- Ask before recording. If they decline, take notes and say so.
- Ask whether the workload can be described in aggregate. Never ask for customer data, prompts or API keys.
- Ask whether you may quote them by name, by role only, or not at all. Record the choice.
- Store raw notes outside the public repo if they contain anything identifying.

---

## Interview script (25 minutes)

### 1. Context (5 min)

1. What does your product do, and what does the LLM feature do for the user?
2. Which model(s) are you on today, and why those?
3. Roughly what does LLM spend look like per month? (Band is fine: <$500, $500–2k, $2k–10k, $10k–50k, >$50k.)
4. Who looks at that bill? Who can change the model?

### 2. Decision process (7 min)

5. When did you last change models? What triggered it?
6. What would have to be true for you to switch a production workload to a cheaper model?
7. Have you tried caching, batch or routing? What happened?
8. What is the hardest part of answering “are we overpaying for LLMs?”

### 3. Reaction to the prototype (8 min)

Show the landing page, then run **their** workload (or a realistic approximation) live.

9. Does the headline number feel credible? Why or why not?
10. Which part do you trust least — the model choice, the quality tier, the cache assumption, the routing assumption?
11. Would you send this link to a colleague? To your manager? To finance?
12. What is missing before you would act on it?
13. If the report said “you are already efficient”, would that still be useful?

### 4. Close (5 min)

14. What would you do next after receiving this report?
15. Would a committed-capacity discount be interesting, or is commitment a non-starter?
16. Who else should I talk to?
17. May I follow up when the next version is ready?

### Do not

- Pitch Meterline before they understand the report.
- Argue with their quality judgement.
- Ask for their API key, prompts or customer data.
- Treat a polite “this is cool” as validation. Ask what they would change or pay for.

---

## Note-taking template

Copy this block per conversation. Delete the guidance.

```markdown
### YYYY-MM-DD — [First name or “Participant 1”] — [role] — [company stage, no name if not permitted]

**Format:** video call / in person / async
**Recorded:** yes with permission / no, notes only
**Quoting:** name allowed / role only / no quotes
**Workload discussed:** [feature, model, rough volume band]
**Spend band:** <$500 / $500–2k / $2k–10k / $10k–50k / >$50k per month

**What they do today**
- ...

**Biggest cost pain**
- ...

**Reaction to the report**
- Headline number: credible / not credible — why
- Least trusted assumption: ...
- Would share with: ...
- Missing before acting: ...

**Direct quotes (verbatim, permission recorded)**
> “...”

**What I changed or will change because of this**
- ...

**Follow-up**
- ...
```

---

## Conversation log

_No entries yet. Add the first real conversation above this line._

---

## What counts as evidence

A conversation is evidence if:

- it happened on a dated call, in person or in a written thread;
- the participant's role and stage are recorded;
- at least one assumption was confirmed **or contradicted**;
- the note says what changed in the product or the copy as a result.

A conversation is **not** evidence if it is:

- a quote from a podcast, blog or social post;
- a hypothetical (“my friend would probably...”);
- a paraphrased compliment with no decision attached;
- reconstructed from memory days later without notes.

---

## Assumptions register

Update this table after each conversation. “Status” is `untested`, `supported`, `contradicted` or `mixed`.

| # | Assumption | Status | Evidence |
| ---: | --- | --- | --- |
| 1 | Teams can estimate request volume and token counts | untested | — |
| 2 | Quality risk is the main blocker to downgrading | untested | — |
| 3 | A shareable report gets forwarded internally | untested | — |
| 4 | A free instant report is preferred to a sales call | untested | — |
| 5 | Committed capacity is acceptable for stable workloads | untested | — |
| 6 | Finance needs the report more than engineering does | untested | — |
| 7 | Pricing pages are the source of truth teams already use | untested | — |

---

## Synthesis template

After 5+ conversations, replace this section with a real synthesis:

- **Segments that felt the pain most:** …
- **Most common current workaround:** …
- **Feature that mattered most:** …
- **Feature we assumed mattered but did not:** …
- **Language customers used** (use it in [LANDING_COPY.md](LANDING_COPY.md)): …
- **Pricing signal:** …
- **Reasons not to switch:** …
- **What changed in the product as a result:** …

Until then, this section stays deliberately blank.
