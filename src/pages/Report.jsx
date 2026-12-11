import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { analyzeWorkload } from "../../shared/engine.js";
import { money } from "../../shared/models.js";
import { decodeReport } from "../../shared/report.js";
import { QUALITY, providerLabel } from "../../shared/taxonomy.js";
import LeadCapture from "../components/LeadCapture.jsx";
import { LeverBar } from "../components/Receipt.jsx";
import {
  number,
  pct,
  perMonth,
  plainNumber,
  readableDate,
  tierTone,
} from "../lib/format.js";
import { useCopy, useDocumentTitle } from "../lib/hooks.js";

function ModelBadge({ model, tier, role }) {
  return (
    <div className="model-badge">
      <span className={`tier-dot tier-${tierTone(tier)}`} aria-hidden="true" />
      <div>
        <strong>{model.name}</strong>
        <span>
          {providerLabel(model.provider)} · {role ?? `Tier ${tier}`}
        </span>
      </div>
    </div>
  );
}

function ReportMissing({ message }) {
  return (
    <main id="main" className="report-page">
      <div className="shell report-missing">
        <span className="stamp">BROKEN LINK</span>
        <h1>This receipt didn’t survive the trip.</h1>
        <p>
          {message} Every report lives entirely in its share link, so there is no account to sign into and no server copy
          to recover. Build a fresh one — it takes about two minutes.
        </p>
        <div className="hero-actions">
          <Link className="button button-large" to="/analyze">
            Build a new report <span aria-hidden="true">→</span>
          </Link>
          <Link className="button button-large button-ghost" to="/">
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}

function ReportContent({ result, generatedAt, reportId }) {
  useDocumentTitle(
    result.savings >= 1
      ? `${money(result.annualSavings)}/year in LLM savings — Billfold`
      : `Your LLM bill is already lean — Billfold`,
  );
  const { copied, copy } = useCopy();
  const annual = money(result.annualSavings);
  const annualWith = money(result.annualWithMeterline);
  const lineMax = Math.max(...result.lines.map((line) => line.currentCost), 1);
  const reportPath = `/r/${reportId}?d=${new URLSearchParams(window.location.search).get("d") ?? ""}`;
  const efficient = result.isEfficient;

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: efficient ? "My LLM bill is already lean" : `${annual}/year in LLM savings`,
          text: efficient
            ? "Billfold found no defensible savings. Here's the proof."
            : `Billfold found ${annual}/year in potential LLM savings.`,
          url,
        });
        return;
      } catch {
        // User cancelled share; fall back to the clipboard below.
      }
    }
    await copy(url);
  };

  return (
    <main id="main" className="report-page">
      <div className="shell report-hero">
        <div className="report-hero-copy">
          <div className="report-topline">
            <span className="stamp">PUBLIC REPORT</span>
            <span>Generated {readableDate(generatedAt)}</span>
            <span className="mono-note">#{reportId}</span>
          </div>
          <h1>
            {efficient ? (
              <>
                Your bill is already
                <br />
                <span className="marker">close to the floor.</span>
              </>
            ) : (
              <>
                {annual}
                <br />
                <span className="marker">a year is on the table.</span>
              </>
            )}
          </h1>
          <p className="report-lede">
            {efficient
              ? "We could not find a defensible saving at your quality bar, so we are not going to invent one. This page shows the full math, including the near-misses."
              : `Across ${result.lineCount} workload line${result.lineCount === 1 ? "" : "s"}, your list-price spend can go from ${perMonth(
                  result.currentCost,
                )} to ${perMonth(result.optimizedCost)} at the same quality bar, before any Meterline capacity discount.`}
          </p>
          <div className="report-badges">
            <span className="pill pill-lime">{pct(result.savingsPct)} cheaper</span>
            <span className="pill pill-dark">{money(result.savings)}/mo saved</span>
            <span className="pill pill-outline">Prices checked 11 Dec 2026</span>
          </div>
          <div className="report-actions">
            <button type="button" className="button" onClick={share}>
              <span aria-hidden="true">↗</span> {copied ? "Link copied" : "Share this report"}
            </button>
            <button type="button" className="button button-ghost" onClick={() => window.print()}>
              Print / save PDF
            </button>
            <Link className="text-link" to="/analyze">
              Analyze another workload →
            </Link>
          </div>
          <p className="share-note" aria-live="polite">
            {copied ? "Share link copied to your clipboard." : "Your share link contains only workload inputs — never email or company."}
          </p>
        </div>

        <div className="report-summary" aria-label="Report summary">
          <div className="summary-head">
            <span className="stamp">SUMMARY</span>
            <span className="summary-id">{reportId}</span>
          </div>
          <div className="summary-big">
            <span>Annual savings</span>
            <strong>{annual}</strong>
            <em>{money(result.savings)}/month</em>
          </div>
          <div className="summary-rows">
            <div>
              <span>Today</span>
              <strong>{perMonth(result.currentCost)}</strong>
            </div>
            <div>
              <span>After four levers</span>
              <strong>{perMonth(result.optimizedCost)}</strong>
            </div>
            <div className="summary-meterline">
              <span>With Meterline (20% off)</span>
              <strong>{perMonth(result.optimizedWithMeterline)}</strong>
            </div>
            <div>
              <span>Total annual upside</span>
              <strong>{annualWith}</strong>
            </div>
          </div>
          <div className="summary-rule" />
          <p className="summary-fine">
            Four levers, applied in one fixed order. The Meterline discount is shown separately because you only get it
            if you buy committed capacity.
          </p>
        </div>
      </div>

      {efficient && (
        <section className="shell report-honest">
          <div className="honest-icon" aria-hidden="true">
            0
          </div>
          <div>
            <span className="stamp">THE HONEST CASE</span>
            <h2>No manufactured savings.</h2>
            <p>
              At your chosen quality bar, no lower-priced model clears the bar by enough to be defensible, and your
              caching, batch and routing inputs leave at most {money(result.savings)} a month on the table. We could have
              routed your traffic to a weaker model and printed a bigger number. That would have been a worse report.
            </p>
          </div>
        </section>
      )}

      <section className="shell report-section" aria-labelledby="levers-title">
        <div className="section-head section-head-row">
          <div>
            <p className="eyebrow">The waterfall</p>
            <h2 id="levers-title">Where the money actually comes from.</h2>
          </div>
          <span className="equation">
            {money(result.currentCost)} − {money(result.savings)} ={" "}
            <strong>{money(result.optimizedCost)}</strong>
          </span>
        </div>

        <div className="lever-panel">
          <LeverBar levers={result.levers} total={result.savings} />
          <div className="lever-table">
            <div className="lever-table-head">
              <span>Lever</span>
              <span>Monthly</span>
              <span>Share of current</span>
            </div>
            {[
              ["Model downgrade", result.levers.downgrade],
              ["Prompt caching", result.levers.caching],
              ["Batch API", result.levers.batch],
              ["Smart routing", result.levers.routing],
            ].map(([label, value]) => (
              <div className="lever-table-row" key={label}>
                <span>{label}</span>
                <strong>{money(value)}</strong>
                <span>{result.currentCost > 0 ? pct(value / result.currentCost, 1) : "0%"}</span>
              </div>
            ))}
            <div className="lever-table-row lever-table-total">
              <span>Total saving</span>
              <strong>{money(result.savings)}</strong>
              <span>{pct(result.savingsPct, 1)}</span>
            </div>
          </div>
        </div>
        <p className="section-footnote">
          Each lever is calculated on the price left by the previous one, so the four values sum exactly to current minus
          optimised. Caching is applied to the recommended model, not the original model. Batch only touches the
          batchable share. Routing only touches the online, easy share.
        </p>
      </section>

      <section className="shell report-section" aria-labelledby="lines-title">
        <div className="section-head section-head-row">
          <div>
            <p className="eyebrow">Line by line</p>
            <h2 id="lines-title">The math, with the tradeoffs visible.</h2>
          </div>
          <span className="stamp">{result.lineCount} LINES</span>
        </div>

        <div className="report-line-stack">
          {result.lines.map((line, index) => {
            const currentWidth = Math.max(3, (line.currentCost / lineMax) * 100);
            const optimizedWidth = Math.max(2, (line.optimizedCost / lineMax) * 100);
            return (
              <article className="report-line" key={line.id}>
                <header className="report-line-head">
                  <div className="report-line-title">
                    <span className="line-index">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{line.label}</h3>
                      <p>
                        {line.taskLabel} · {QUALITY[line.quality]} · {plainNumber(line.inputs.requestsPerMonth)} req/mo ·{" "}
                        {number(line.inputs.avgInputTokens)} in / {number(line.inputs.avgOutputTokens)} out
                      </p>
                    </div>
                  </div>
                  <div className="report-line-cost">
                    <span>{perMonth(line.currentCost)}</span>
                    <strong>{perMonth(line.optimizedCost)}</strong>
                  </div>
                </header>

                {line.warning && (
                  <div className="notice notice-warn">
                    <div>
                      <strong>Quality flag.</strong>
                      <p>{line.warning}</p>
                    </div>
                  </div>
                )}

                <div className="model-swap">
                  <ModelBadge model={line.currentModel} tier={line.currentTier} role="your model" />
                  <span className="swap-arrow" aria-hidden="true">
                    →
                  </span>
                  <ModelBadge model={line.recommendedModel} tier={line.recommendedTier} role="recommended" />
                  <span className={`pill tier-pill tier-${tierTone(line.recommendedTier)}`}>
                    {line.recommendedModel.aaIndex !== null
                      ? `AA index ${line.recommendedModel.aaIndex}`
                      : "Quality from task tier"}
                  </span>
                </div>

                <div className="line-bars" aria-label={`Cost bars for ${line.label}`}>
                  <div className="bar-row">
                    <span>Current</span>
                    <div className="bar-track">
                      <span className="bar-fill bar-current" style={{ width: `${currentWidth}%` }} />
                    </div>
                    <strong>{money(line.currentCost)}</strong>
                  </div>
                  <div className="bar-row">
                    <span>Optimised</span>
                    <div className="bar-track">
                      <span className="bar-fill bar-optimized" style={{ width: `${optimizedWidth}%` }} />
                    </div>
                    <strong>{money(line.optimizedCost)}</strong>
                  </div>
                </div>

                <div className="line-math-grid">
                  <div>
                    <h4>Why this model</h4>
                    <p className="line-reason">{line.reason}</p>
                    {line.route && (
                      <p className="line-route">
                        <strong>Routing:</strong> {Math.round(line.route.easyShare * 100)}% of online requests go to{" "}
                        {line.route.name}.
                      </p>
                    )}
                    <div className="line-meta">
                      <span>Quality bar: tier {line.requiredTier}</span>
                      <span>Prefix: {line.inputs.prefixPct}%</span>
                      <span>Batchable: {line.inputs.batchPct}%</span>
                    </div>
                  </div>
                  <div>
                    <h4>Levers on this line</h4>
                    <LeverBar levers={line.levers} total={line.savings} />
                  </div>
                </div>

                <div className="options-block">
                  <div className="options-head">
                    <h4>Top 3 options for this line</h4>
                    <span>Standard list cost before caching or batch</span>
                  </div>
                  <div className="option-grid">
                    {line.options.map((option) => (
                      <div
                        className={`option-card${option.isRecommended ? " recommended" : ""}${option.isCurrent ? " current" : ""}`}
                        key={option.modelId}
                      >
                        <div className="option-top">
                          <span className={`tier-dot tier-${tierTone(option.tier)}`} aria-hidden="true" />
                          <strong>{option.name}</strong>
                          {option.isRecommended && <span className="pill pill-lime">Pick</span>}
                          {option.isCurrent && !option.isRecommended && <span className="pill pill-outline">Current</span>}
                        </div>
                        <p>{providerLabel(option.provider)} · {option.role}</p>
                        <div className="option-cost">{money(option.cost)}<span>/mo</span></div>
                        <p className="option-tradeoff">{option.tradeoff}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="source-row">
                  <span>
                    <strong>List price</strong> ${line.currentModel.input}/${line.currentModel.output} per 1M input/output
                  </span>
                  <a href={line.currentModel.pricingUrl} target="_blank" rel="noreferrer noopener">
                    Provider pricing page ↗
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="shell report-section">
        <div className="meterline-card">
          <div className="meterline-mark" aria-hidden="true">
            M
          </div>
          <div className="meterline-copy">
            <span className="stamp">OPTIONAL · SEPARATE LEVER</span>
            <h2>One more lever, if your volume is stable.</h2>
            <p>
              Meterline buys committed capacity across providers and passes a 20% discount back. On your optimised spend
              that is <strong>{money(result.meterlineSavings)}/month</strong>, or{" "}
              <strong>{money(result.meterlineSavings * 12)}/year</strong> on top of the four levers. It only makes sense if
              your usage is predictable and you are comfortable with a term commitment.
            </p>
            <div className="meterline-stats">
              <span>
                <em>Optimised today</em>
                <strong>{perMonth(result.optimizedCost)}</strong>
              </span>
              <span>
                <em>With Meterline</em>
                <strong>{perMonth(result.optimizedWithMeterline)}</strong>
              </span>
              <span>
                <em>All-in annual upside</em>
                <strong>{annualWith}</strong>
              </span>
            </div>
            <div className="meterline-actions">
              <a className="button button-lime" href="#capture">
                Request a Meterline call <span aria-hidden="true">→</span>
              </a>
              <span className="field-hint">Choose “Book a Meterline call” in the form below.</span>
            </div>
          </div>
        </div>
      </section>

      {!efficient && (
        <section className="shell report-section">
          <div className="not-counted">
            <div>
              <p className="eyebrow">The fine print</p>
              <h2>What we did not count.</h2>
            </div>
            <ul>
              <li>Taxes, card fees and negotiated enterprise discounts.</li>
              <li>Long-context surcharges above each model&apos;s standard threshold.</li>
              <li>Cache-write premiums on the first request of a prefix.</li>
              <li>Retries, failed calls and evaluation traffic.</li>
              <li>Any quality regression that would make you switch back.</li>
            </ul>
            <p>
              We would rather under-promise and have you find extra savings than hand you a number that falls apart in
              procurement.
            </p>
          </div>
        </section>
      )}

      <section className="shell report-section capture-section">
        <LeadCapture result={result} reportId={reportId} reportPath={reportPath} />
      </section>

      <section className="shell report-footer-cta">
        <div>
          <span className="stamp">WANT A SECOND OPINION?</span>
          <h2>Run the numbers on another workload.</h2>
        </div>
        <Link className="button button-large" to="/analyze">
          Analyze again <span aria-hidden="true">→</span>
        </Link>
      </section>
    </main>
  );
}

export default function Report() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const decoded = useMemo(() => {
    try {
      const report = decodeReport(params.get("d") ?? "");
      return { ...report, result: analyzeWorkload(report.lines), error: null };
    } catch (error) {
      return { error: error.message, result: null };
    }
  }, [params]);

  const reportId = /^[a-zA-Z0-9_-]{4,40}$/.test(id ?? "") ? id : "sample";

  if (decoded.error) {
    return <ReportMissing message={decoded.error} />;
  }

  return (
    <ReportContent
      result={decoded.result}
      generatedAt={decoded.generatedAt}
      reportId={reportId}
    />
  );
}
