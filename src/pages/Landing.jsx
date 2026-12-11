import { Link } from "react-router-dom";
import { analyzeWorkload } from "../../shared/engine.js";
import { SAMPLE_LINES } from "../../shared/presets.js";
import { encodeReport, reportPath } from "../../shared/report.js";
import { money } from "../../shared/models.js";
import { MiniReceipt } from "../components/Receipt.jsx";
import { pct } from "../lib/format.js";

const sample = analyzeWorkload(SAMPLE_LINES);
const sampleLink = reportPath("sample", encodeReport(SAMPLE_LINES));

const LEVERS = [
  {
    n: "01",
    title: "Downgrade",
    copy: "Find the cheapest model that still clears the quality bar you set. Not the cheapest model, full stop.",
    detail: "Quality is a task-specific tier, not a vibe.",
    tone: "ink",
  },
  {
    n: "02",
    title: "Cache the prefix",
    copy: "If a fixed system prompt repeats, providers charge a fraction for those input tokens. Billfold only counts the share you tell it.",
    detail: "No invented cache hit rate.",
    tone: "lime",
  },
  {
    n: "03",
    title: "Batch what can wait",
    copy: "Nightly jobs and backfills can take 24 hours. Batch APIs often halve the price. Interactive traffic stays out.",
    detail: "You choose the batchable share.",
    tone: "sky",
  },
  {
    n: "04",
    title: "Route the easy traffic",
    copy: "Easy online requests go to the cheapest model that clears the bar, hard ones stay on the stronger model.",
    detail: "Off by default for code and agents.",
    tone: "peach",
  },
];

const FAQS = [
  {
    q: "Does it double-count the levers?",
    a: "No. Caching is calculated on the model after the downgrade. Batch is calculated on the cached price. Routing is calculated on the post-batch cost. Each lever owns only its own delta, and a test asserts the four levers sum exactly to current minus optimised.",
  },
  {
    q: "What if the honest answer is “you are already cheap”?",
    a: "The report says so. Billfold never manufactures a saving to make a nicer headline. If nothing clears your quality bar at a lower cost, it keeps your current model and shows the zero-savings case.",
  },
  {
    q: "Where do the prices come from?",
    a: "Official provider pricing pages, checked on 11 December 2026. Every model in the catalogue carries its source URL. Promotional rates are labelled and expiry dates are noted.",
  },
  {
    q: "Do I need an account?",
    a: "No. The whole report is encoded in the share link, so there is no account, no dashboard and no cold outbound sequence. Email is optional and only used to send the report you asked for.",
  },
  {
    q: "Is the AI intake allowed to invent numbers?",
    a: "It is allowed to guess, but every guessed field is labelled in the review panel before you apply it. The model output is validated against a strict schema; unknown models, out-of-range values and extra keys are rejected. If the LLM is unavailable, a clearly labelled local fallback fills a draft, and manual entry always works.",
  },
];

export default function Landing() {
  const annual = money(sample.annualSavings);

  return (
    <>
      <main id="main">
        <section className="hero">
          <div className="shell hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="status-dot" aria-hidden="true" /> Meterline assignment · LLM cost optimizer
              </p>
              <h1>
                Your LLM bill has a <span className="marker">cheaper twin.</span>
              </h1>
              <p className="hero-lede">
                Paste your workload. Billfold finds the cheapest model that still clears your quality bar, then layers
                caching, batch, routing and committed capacity — with the math shown and the double-counting removed.
              </p>
              <div className="hero-actions">
                <Link className="button button-large" to="/analyze">
                  Find my cheaper twin <span aria-hidden="true">→</span>
                </Link>
                <Link className="button button-large button-ghost" to={sampleLink}>
                  Open a sample report
                </Link>
              </div>
              <ul className="hero-proof">
                <li>6 providers</li>
                <li>Quality-first</li>
                <li>No login</li>
                <li>Public share link</li>
              </ul>
            </div>

            <div className="hero-receipt" aria-label="Sample Billfold report">
              <div className="floating-note note-top">
                <span>ANNUAL SAVINGS</span>
                <strong>{annual}</strong>
              </div>
              <MiniReceipt result={sample} sample />
              <div className="floating-note note-bottom">
                <strong>{pct(sample.savingsPct)}</strong>
                <span>cheaper without touching quality</span>
              </div>
            </div>
          </div>
        </section>

        <section className="provider-strip" aria-label="Providers covered">
          <div className="shell provider-inner">
            <span className="provider-label">PRICES FROM</span>
            <div className="provider-names">
              <span>OpenAI</span>
              <span>Anthropic</span>
              <span>Google Gemini</span>
              <span>Mistral</span>
              <span>DeepSeek</span>
              <span>Groq</span>
            </div>
          </div>
        </section>

        <section className="section" id="levers">
          <div className="shell">
            <div className="section-head">
              <p className="eyebrow">The whole method</p>
              <h2>Four levers. One fixed order.</h2>
              <p>
                Most cost calculators add up every discount they can think of. That is how you get a 94% saving that
                evaporates in production. Billfold applies each lever once, to the price the previous lever left behind.
              </p>
            </div>

            <div className="lever-grid">
              {LEVERS.map((lever) => (
                <article className={`lever-card tone-border-${lever.tone}`} key={lever.n}>
                  <span className="lever-number">{lever.n}</span>
                  <h3>{lever.title}</h3>
                  <p>{lever.copy}</p>
                  <span className={`pill pill-${lever.tone}`}>{lever.detail}</span>
                </article>
              ))}
            </div>

            <div className="waterfall">
              <div className="waterfall-copy">
                <span className="eyebrow">THE WATERFALL</span>
                <h3>Each lever owns only its own delta.</h3>
                <p>
                  Downgrade first. Cache on the recommended model. Batch the share that can wait. Route only the easy
                  online traffic. The four savings sum to exactly <strong>current − optimised</strong>. A test proves it.
                </p>
              </div>
              <div className="waterfall-chain" aria-label="Lever order">
                <span className="chain-node tone-ink">List price</span>
                <i aria-hidden="true">→</i>
                <span className="chain-node tone-lime">Cached</span>
                <i aria-hidden="true">→</i>
                <span className="chain-node tone-sky">Batched</span>
                <i aria-hidden="true">→</i>
                <span className="chain-node tone-peach">Routed</span>
                <i aria-hidden="true">→</i>
                <span className="chain-node chain-final">Optimised</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section section-paper" id="method">
          <div className="shell two-col">
            <div>
              <p className="eyebrow">The honest part</p>
              <h2>A quality bar you set, not a leaderboard we picked.</h2>
              <p className="large-copy">
                Every recommendation is the cheapest model that clears your task-specific quality tier. We publish the
                tier matrix and the source for every score. If nothing lower-priced qualifies, we say so.
              </p>
              <div className="stat-row">
                <div className="stat">
                  <strong>20</strong>
                  <span>models across 6 providers</span>
                </div>
                <div className="stat">
                  <strong>4</strong>
                  <span>quality bands, task-specific</span>
                </div>
                <div className="stat">
                  <strong>0</strong>
                  <span>numbers invented at report time</span>
                </div>
              </div>
            </div>
            <div className="method-card">
              <p className="stamp">THE RULE</p>
              <p className="method-quote">
                “Find the cheapest model that clears the bar — then stop pretending every other discount stacks.”
              </p>
              <div className="method-list">
                <span>
                  <strong>Frontier</strong> Non-negotiable quality
                </span>
                <span>
                  <strong>Good</strong> Ship it, keep an eye on evals
                </span>
                <span>
                  <strong>Cheapest</strong> Price wins after the floor
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="shell">
            <div className="section-head section-head-row">
              <div>
                <p className="eyebrow">Plain-English intake</p>
                <h2>Type it like you’d tell a colleague.</h2>
              </div>
              <Link className="text-link" to="/analyze">
                Try the analyzer <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="intake-demo">
              <div className="chat-bubble">
                <span className="chat-label">YOU</span>
                <p>
                  “We run a support bot on GPT-6.2 Astra, about 40k chats a month, 2,200 input and 350 output tokens.
                  Long system prompt. Plus 200k nightly ticket tags on GPT-6.2 Sol that can wait for a batch.”
                </p>
              </div>
              <div className="chat-bubble chat-bubble-ai">
                <span className="chat-label">BILLFOLD</span>
                <p>
                  Two workload lines found. I guessed 65% repeated prefix on support and 85% batchable on tagging. Every
                  guess is marked for review before it touches your report.
                </p>
                <div className="chat-tags">
                  <span>2 lines</span>
                  <span>schema checked</span>
                  <span>review required</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section section-dark" id="faq">
          <div className="shell two-col">
            <div>
              <p className="eyebrow eyebrow-light">Straight answers</p>
              <h2>What this tool will not do.</h2>
              <p className="large-copy light-copy">
                No fake interviews. No “we found $40k” with a hidden asterisk. No pretending that committed capacity is
                free. Here is the fine print, in public.
              </p>
              <Link className="button button-lime" to="/analyze">
                Build my report <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="faq-list">
              {FAQS.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section cta-section">
          <div className="shell cta-card">
            <div>
              <p className="eyebrow">Your turn</p>
              <h2>
                The cheapest token
                <br />
                is the one you <span className="marker">stop overpaying for.</span>
              </h2>
            </div>
            <div>
              <p>
                Two minutes, no account. If the honest answer is that your bill is already lean, the report will tell you
                that too.
              </p>
              <Link className="button button-large" to="/analyze">
                Analyze my workload <span aria-hidden="true">→</span>
              </Link>
              <p className="micro">Free · No login · Public report link included</p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
