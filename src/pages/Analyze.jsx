import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { analyzeWorkload } from "../../shared/engine.js";
import { money } from "../../shared/models.js";
import { PRESETS, SAMPLE_LINES, defaultLines } from "../../shared/presets.js";
import { encodeReport, newReportId, reportPath } from "../../shared/report.js";
import { lineSchema } from "../../shared/schema.js";
import { EMPTY_LINE, QUALITY, TASKS, providerLabel } from "../../shared/taxonomy.js";
import { parseWithAi } from "../lib/api.js";
import { number, pct, perMonth } from "../lib/format.js";
import { useDocumentTitle } from "../lib/hooks.js";
import LineEditor from "../components/LineEditor.jsx";
import { LeverBar } from "../components/Receipt.jsx";

const STORAGE_KEY = "billfold.workload.v2";

function loadLines() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!Array.isArray(raw)) return defaultLines();
    const lines = raw
      .slice(0, 8)
      .map((stored) => {
        if (!stored || typeof stored !== "object") return null;
        const { inferred, ...rest } = stored;
        const parsed = lineSchema.safeParse(rest);
        if (!parsed.success) return null;
        return { ...parsed.data, inferred: Array.isArray(inferred) ? inferred : [] };
      })
      .filter(Boolean);
    return lines.length ? lines : defaultLines();
  } catch {
    return defaultLines();
  }
}

function formLine(line) {
  const { inferred: _inferred, ...rest } = line;
  return rest;
}

const AI_EXAMPLES = [
  "Support assistant on GPT-6.2 Astra, 40k chats a month, 2,200 input and 350 output tokens, long system prompt. Plus 200k nightly ticket tags on GPT-6.2 Sol that can wait for batch.",
  "A RAG app on Claude Sonnet 5.5, 25k questions/month, 4k input tokens with 70% shared context, 500 output. Good enough quality is fine.",
  "Agentic coding assistant on Claude Opus 5.5, 18k runs a month, 9k input, 1.2k output. It must stay frontier and can’t wait for batch.",
];

const modeCopy = {
  ai: "AI intake",
  manual: "Manual entry",
};

export default function Analyze() {
  useDocumentTitle("Analyze your LLM workload — Billfold");
  const navigate = useNavigate();
  const [lines, setLines] = useState(loadLines);
  const [tab, setTab] = useState("ai");
  const [description, setDescription] = useState("");
  const [ai, setAi] = useState({ status: "idle", draft: null, error: null });
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Fine: the form still works for this session.
    }
  }, [lines]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const result = useMemo(() => {
    try {
      return analyzeWorkload(lines.map(formLine));
    } catch {
      return null;
    }
  }, [lines]);

  const updateLine = (id, patch) => {
    setLines((current) =>
      current.map((line) => {
        if (line.id !== id) return line;
        const inferred = (line.inferred ?? []).filter((field) => !(field in patch));
        return { ...line, ...patch, inferred };
      }),
    );
    setFormError("");
  };

  const addLine = () => {
    if (lines.length >= 8) return;
    setLines((current) => {
      const line = EMPTY_LINE();
      line.label = `Workload ${current.length + 1}`;
      return [...current, line];
    });
  };

  const duplicateLine = (id) => {
    setLines((current) => {
      if (current.length >= 8) return current;
      const source = current.find((line) => line.id === id);
      if (!source) return current;
      return [
        ...current,
        {
          ...source,
          id: EMPTY_LINE().id,
          label: `${source.label} (copy)`.slice(0, 80),
        },
      ];
    });
  };

  const removeLine = (id) => {
    setLines((current) => (current.length <= 1 ? current : current.filter((line) => line.id !== id)));
  };

  const applyPreset = (preset) => {
    setLines(
      preset.lines.map((line) => ({
        ...line,
        id: EMPTY_LINE().id,
        inferred: [],
      })),
    );
    setFormError("");
    setToast(`Loaded “${preset.name}”. Change anything you like.`);
  };

  const useSample = () => {
    setLines(
      SAMPLE_LINES.map((line) => ({
        ...line,
        id: EMPTY_LINE().id,
        inferred: [],
      })),
    );
    setToast("Sample workload loaded. Every field is editable.");
  };

  const resetToBlank = () => {
    const line = EMPTY_LINE();
    line.label = "My workload";
    setLines([line]);
    setFormError("");
    setToast("Cleared. One blank line ready.");
  };

  const submitAi = async (event) => {
    event?.preventDefault();
    const text = description.trim();
    if (text.length < 20) {
      setAi({ status: "error", draft: null, error: { message: "Give me at least a sentence — 20 characters minimum." } });
      textareaRef.current?.focus();
      return;
    }
    setAi({ status: "loading", draft: null, error: null });
    try {
      const draft = await parseWithAi(text);
      setAi({ status: "ready", draft, error: null });
    } catch (error) {
      setAi({
        status: "error",
        draft: null,
        error: {
          message: error.message,
          code: error.code,
          fallback: error.fallback,
        },
      });
    }
  };

  const applyDraft = () => {
    if (!ai.draft) return;
    const applied = ai.draft.lines.slice(0, 8).map((line) => ({
      ...line,
      id: EMPTY_LINE().id,
      label: line.label.slice(0, 80),
    }));
    setLines(applied);
    setTab("manual");
    setAi({ status: "idle", draft: null, error: null });
    setToast("Draft applied. Check every AI guess before you calculate.");
    window.setTimeout(() => {
      document.getElementById("manual-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const calculate = () => {
    try {
      const encoded = encodeReport(lines.map(formLine));
      const id = newReportId();
      setFormError("");
      navigate(reportPath(id, encoded));
    } catch (error) {
      setFormError(error.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <main id="main" className="analyze-page">
      <div className="shell page-top">
        <Link className="back-link" to="/">
          <span aria-hidden="true">←</span> Back to home
        </Link>
        <div className="page-title-row">
          <div>
            <p className="eyebrow">The analyzer</p>
            <h1>Let’s find your cheaper twin.</h1>
            <p className="page-lede">
              Describe the workload in English, or enter the numbers yourself. Either way you review every field before
              the deterministic engine runs.
            </p>
          </div>
          <div className="page-actions">
            <button type="button" className="button button-ghost button-small" onClick={useSample}>
              Load sample
            </button>
            <button type="button" className="text-button" onClick={resetToBlank}>
              Start blank
            </button>
          </div>
        </div>
      </div>

      <div className="shell analyzer-grid">
        <div className="analyzer-main">
          <div className="mode-tabs" role="tablist" aria-label="Input method">
            {Object.entries(modeCopy).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`tab-${key}`}
                aria-selected={tab === key}
                aria-controls={`panel-${key}`}
                className={tab === key ? "mode-tab active" : "mode-tab"}
                onClick={() => setTab(key)}
              >
                {key === "ai" && <span aria-hidden="true">✦</span>}
                {label}
              </button>
            ))}
          </div>

          {tab === "ai" && (
            <section className="panel ai-panel" id="panel-ai" role="tabpanel" aria-labelledby="tab-ai">
              <div className="panel-head">
                <div>
                  <h2>Describe the workload</h2>
                  <p>Who, what model, how much traffic, how long the prompts are. Messy is fine.</p>
                </div>
                <span className="pill pill-lime">Schema-checked</span>
              </div>

              <form onSubmit={submitAi}>
                <label className="ai-label" htmlFor="ai-description">
                  Your workload, in plain English
                </label>
                <textarea
                  id="ai-description"
                  ref={textareaRef}
                  rows={7}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="e.g. We run a support bot on GPT-6.2 Astra for 40k chats a month. About 2,200 input tokens and 350 output. Long system prompt. We also tag 200k tickets nightly and that can wait for a batch."
                />
                <div className="ai-form-foot">
                  <span className="field-hint">{description.length.toLocaleString("en-US")} / 2,000 characters</span>
                  <button className="button" type="submit" disabled={ai.status === "loading"}>
                    {ai.status === "loading" ? (
                      <>
                        <span className="spinner" aria-hidden="true" /> Parsing…
                      </>
                    ) : (
                      <>
                        Parse into fields <span aria-hidden="true">→</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="examples">
                <span className="stamp">TRY ONE</span>
                {AI_EXAMPLES.map((example, index) => (
                  <button
                    key={example}
                    type="button"
                    className="example-chip"
                    onClick={() => {
                      setDescription(example);
                      textareaRef.current?.focus();
                    }}
                  >
                    Example {index + 1}
                  </button>
                ))}
              </div>

              {ai.status === "error" && (
                <div className="notice notice-error" role="alert">
                  <div>
                    <strong>That parse didn’t work.</strong>
                    <p>{ai.error.message}</p>
                    {ai.error.code && <span className="mono-note">code: {ai.error.code}</span>}
                  </div>
                  <button type="button" className="text-button" onClick={() => setTab("manual")}>
                    Use manual form →
                  </button>
                </div>
              )}

              {ai.status === "ready" && ai.draft && (
                <div className="ai-review" aria-live="polite">
                  <div className="review-head">
                    <div>
                      <span className={`pill ${ai.draft.mode === "ai" ? "pill-lime" : "pill-peach"}`}>
                        {ai.draft.mode === "ai" ? "AI draft" : "Local fallback draft"}
                      </span>
                      <h3>
                        {ai.draft.lines.length} line{ai.draft.lines.length === 1 ? "" : "s"} found — review before applying.
                      </h3>
                      <p>{ai.draft.notes}</p>
                    </div>
                    <span className="stamp">NOT YET APPLIED</span>
                  </div>

                  <div className="review-lines">
                    {ai.draft.lines.map((line, index) => {
                      const guesses = new Set(line.inferred ?? []);
                      return (
                        <div className="review-line" key={`${line.label}-${index}`}>
                          <div className="review-line-title">
                            <span>{String(index + 1).padStart(2, "0")}</span>
                            <strong>{line.label}</strong>
                          </div>
                          <dl>
                            <div>
                              <dt>Model</dt>
                              <dd>
                                {providerLabel(line.provider)} · {line.modelId}
                                {guesses.has("modelId") && <em>guess</em>}
                              </dd>
                            </div>
                            <div>
                              <dt>Volume</dt>
                              <dd>
                                {number(line.requestsPerMonth)} req/mo
                                {guesses.has("requestsPerMonth") && <em>guess</em>}
                              </dd>
                            </div>
                            <div>
                              <dt>Tokens</dt>
                              <dd>
                                {number(line.avgInputTokens)} in / {number(line.avgOutputTokens)} out
                                {(guesses.has("avgInputTokens") || guesses.has("avgOutputTokens")) && <em>guess</em>}
                              </dd>
                            </div>
                            <div>
                              <dt>Task</dt>
                              <dd>
                                {TASKS[line.task]}
                                {guesses.has("task") && <em>guess</em>}
                              </dd>
                            </div>
                            <div>
                              <dt>Quality</dt>
                              <dd>
                                {QUALITY[line.quality]}
                                {guesses.has("quality") && <em>guess</em>}
                              </dd>
                            </div>
                            <div>
                              <dt>Prefix / batch</dt>
                              <dd>
                                {line.prefixPct}% / {line.batchPct}%
                                {(guesses.has("prefixPct") || guesses.has("batchPct")) && <em>guess</em>}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      );
                    })}
                  </div>

                  <div className="review-actions">
                    <button type="button" className="button" onClick={applyDraft}>
                      Looks right — edit the numbers
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setAi({ status: "idle", draft: null, error: null })}
                    >
                      Discard draft
                    </button>
                    <span className="field-hint">Applying replaces the current form. Nothing is calculated yet.</span>
                  </div>
                </div>
              )}

              <div className="ai-foot">
                <span className="stamp">HOW IT WORKS</span>
                <p>
                  The model returns strict JSON. The server validates every field against the same schema as the manual
                  form, then rejects unknown models, impossible ranges and extra keys. The output is a draft — never a
                  final answer.
                </p>
                <button type="button" className="text-button" onClick={() => setTab("manual")}>
                  Prefer numbers? Open the manual form →
                </button>
              </div>
            </section>
          )}

          {tab === "manual" && (
            <section id="panel-manual" role="tabpanel" aria-labelledby="tab-manual" className="manual-panel">
              <div className="manual-head" id="manual-form">
                <div>
                  <h2>Your workload lines</h2>
                  <p>One line per distinct job. Up to eight. Everything is editable.</p>
                </div>
                <span className="pill pill-dark">
                  {lines.length} / 8 line{lines.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="preset-row" aria-label="Starter presets">
                <span className="stamp">START FROM</span>
                {PRESETS.map((preset) => (
                  <button key={preset.id} type="button" className="preset-chip" onClick={() => applyPreset(preset)}>
                    {preset.name}
                  </button>
                ))}
              </div>

              {formError && (
                <div className="notice notice-error" role="alert">
                  <div>
                    <strong>Check the form.</strong>
                    <p>{formError}</p>
                  </div>
                </div>
              )}

              <div className="line-stack">
                {lines.map((line, index) => (
                  <LineEditor
                    key={line.id}
                    line={line}
                    index={index}
                    total={lines.length}
                    onChange={(patch) => updateLine(line.id, patch)}
                    onRemove={() => removeLine(line.id)}
                    onDuplicate={() => duplicateLine(line.id)}
                  />
                ))}
              </div>

              <button type="button" className="add-line" onClick={addLine} disabled={lines.length >= 8}>
                <span aria-hidden="true">+</span>
                {lines.length >= 8 ? "Eight lines is the limit" : "Add another workload line"}
              </button>
            </section>
          )}
        </div>

        <aside className="analyzer-aside" aria-label="Live estimate">
          <div className="preview-card">
            <div className="preview-head">
              <span className="stamp">LIVE ESTIMATE</span>
              <span className="status-dot" aria-hidden="true" />
            </div>

            {result ? (
              <>
                <p className="preview-label">Current spend</p>
                <p className="preview-current">{perMonth(result.currentCost)}</p>
                <div className="preview-arrow" aria-hidden="true">
                  ↓
                </div>
                <p className="preview-label">Optimised</p>
                <p className="preview-optimised">{perMonth(result.optimizedCost)}</p>
                <div className="preview-saving">
                  <span>Annual savings</span>
                  <strong>{money(result.annualSavings)}</strong>
                </div>
                {result.savings > 0 ? (
                  <p className="preview-pct">
                    <span className="pill pill-lime">{pct(result.savingsPct)} less</span> at the same quality bar
                  </p>
                ) : (
                  <p className="preview-pct">
                    <span className="pill pill-peach">Already lean</span> no defensible saving found
                  </p>
                )}

                <div className="preview-rule" />
                <LeverBar levers={result.levers} total={result.savings} />
                <div className="preview-rule" />
                <p className="preview-meterline">
                  A further <strong>{money(result.meterlineSavings)}/mo</strong> via Meterline committed capacity is shown
                  separately. It is not baked into the four levers.
                </p>
              </>
            ) : (
              <div className="preview-empty">
                <p>Finish the line and the estimate appears here.</p>
              </div>
            )}

            <button type="button" className="button button-large button-block" onClick={calculate}>
              Calculate full report <span aria-hidden="true">→</span>
            </button>
            <p className="preview-micro">Free. No login. You’ll get a public share link.</p>
          </div>

          <div className="aside-note">
            <span className="stamp">NO SURPRISES</span>
            <p>
              Prices are standard-tier list rates checked 11 Dec 2026. Taxes, long-context surcharges and negotiated
              discounts are not included.
            </p>
            <Link to="/#method" className="text-link">
              Read the method →
            </Link>
          </div>
        </aside>
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
