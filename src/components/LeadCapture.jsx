import { useState } from "react";
import { SPEND_BANDS, ROLES } from "../../shared/taxonomy.js";
import { saveLead } from "../lib/api.js";
import { money } from "../../shared/models.js";

const INTENTS = [
  { id: "save_report", label: "Email me the report" },
  { id: "price_alert", label: "Send me price-drop alerts" },
  { id: "call", label: "Book a Meterline call" },
];

export default function LeadCapture({ result, reportId, reportPath }) {
  const [form, setForm] = useState({
    email: "",
    company: "",
    role: "",
    spendBand: "",
    intent: "save_report",
    website: "",
  });
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const update = (patch) => {
    setForm((current) => ({ ...current, ...patch }));
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    setError("");
    try {
      const response = await saveLead({
        ...form,
        reportId,
        reportPath,
        monthlySavings: result.savings,
        currentCost: result.currentCost,
        optimizedCost: result.optimizedCost,
      });
      setStatus("success");
      setMessage(response.message);
    } catch (requestError) {
      setStatus("error");
      setError(requestError.message);
    }
  };

  if (status === "success") {
    return (
      <div className="capture-card capture-success" id="capture">
        <span className="capture-icon" aria-hidden="true">
          ✓
        </span>
        <h2>Report {form.intent === "save_report" ? "saved" : "received"}.</h2>
        <p>{message}</p>
        <div className="success-meta">
          <span>
            <strong>{money(result.annualSavings)}</strong> annual potential
          </span>
          <span>
            <strong>{result.lineCount}</strong> workload line{result.lineCount === 1 ? "" : "s"}
          </span>
          <span>
            <strong>{form.intent === "call" ? "Meterline call" : "Report link"}</strong> requested
          </span>
        </div>
        <p className="field-hint">
          Your details are stored on the server. The public report link never contains your email or company name.
        </p>
      </div>
    );
  }

  return (
    <div className="capture-card" id="capture">
      <div className="capture-head">
        <div>
          <p className="eyebrow">Keep the receipt</p>
          <h2>Want this report in your inbox?</h2>
          <p>
            Optional. The link already works without an account. We’ll email this report and, if you ask, have a
            Meterline cost specialist follow up.
          </p>
        </div>
        <span className="stamp">NO NEWSLETTER</span>
      </div>

      <form onSubmit={submit} className="capture-form">
        <label className="field">
          <span className="field-label">Work email</span>
          <input
            type="email"
            required
            maxLength={160}
            autoComplete="email"
            value={form.email}
            onChange={(event) => update({ email: event.target.value })}
            placeholder="you@company.com"
          />
        </label>

        <label className="field">
          <span className="field-label">Company <span className="optional">optional</span></span>
          <input
            type="text"
            maxLength={100}
            autoComplete="organization"
            value={form.company}
            onChange={(event) => update({ company: event.target.value })}
            placeholder="Acme Inc."
          />
        </label>

        <label className="field">
          <span className="field-label">Role <span className="optional">optional</span></span>
          <select value={form.role} onChange={(event) => update({ role: event.target.value })}>
            <option value="">Select a role</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Monthly LLM spend <span className="optional">optional</span></span>
          <select value={form.spendBand} onChange={(event) => update({ spendBand: event.target.value })}>
            <option value="">Select a range</option>
            {SPEND_BANDS.map((band) => (
              <option key={band} value={band}>
                {band}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="intent-field">
          <legend className="field-label">What do you want?</legend>
          <div className="intent-options">
            {INTENTS.map((intent) => (
              <label key={intent.id} className={form.intent === intent.id ? "intent active" : "intent"}>
                <input
                  type="radio"
                  name="intent"
                  value={intent.id}
                  checked={form.intent === intent.id}
                  onChange={() => update({ intent: intent.id })}
                />
                <span>{intent.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="hp" aria-hidden="true">
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(event) => update({ website: event.target.value })}
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="capture-foot">
          <button className="button" type="submit" disabled={status === "loading"}>
            {status === "loading" ? (
              <>
                <span className="spinner" aria-hidden="true" /> Saving…
              </>
            ) : (
              <>
                Send my report <span aria-hidden="true">→</span>
              </>
            )}
          </button>
          <p className="field-hint">
            One report email, no sequence. Reply to have your details deleted. We never put email or company in the
            public URL.
          </p>
        </div>
      </form>
    </div>
  );
}
