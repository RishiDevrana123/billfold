import { PROVIDERS, PROVIDER_IDS, QUALITY, QUALITY_IDS, TASKS, TASK_IDS } from "../../shared/taxonomy.js";
import { defaultModelFor, modelsFor } from "../../shared/models.js";
import { plainNumber } from "../lib/format.js";

function Field({ label, hint = "", guessed = false, children, wide = false }) {
  return (
    <label className={`field${wide ? " field-wide" : ""}`}>
      <span className="field-label">
        {label}
        {guessed && <span className="guess-tag">AI guess</span>}
      </span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function NumberField({ label, value, onChange, min = 0, max, step = 1, hint = "", guessed = false, suffix }) {
  return (
    <Field label={label} hint={hint} guessed={guessed}>
      <span className="input-with-suffix">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))}
          aria-label={`${label} for this line`}
        />
        {suffix && <span>{suffix}</span>}
      </span>
    </Field>
  );
}

export default function LineEditor({ line, index, total, onChange, onRemove, onDuplicate }) {
  const guessed = new Set(line.inferred ?? []);
  const models = modelsFor(line.provider);
  const update = (patch) => onChange(patch);
  const percent = (field) => ({
    type: "range",
    min: 0,
    max: 100,
    step: 1,
    value: line[field],
    onChange: (event) => update({ [field]: Number(event.target.value) }),
    "aria-label": `${field === "prefixPct" ? "Repeated prefix" : "Batchable traffic"} percentage`,
  });

  return (
    <article className="line-card">
      <header className="line-head">
        <div className="line-number">
          <span>{String(index + 1).padStart(2, "0")}</span>
          <div>
            <input
              className="line-title-input"
              type="text"
              value={line.label}
              maxLength={80}
              aria-label={`Name of workload line ${index + 1}`}
              onChange={(event) => update({ label: event.target.value })}
            />
            <span className="line-sub">
              {plainNumber(line.requestsPerMonth)} requests · {(line.avgInputTokens + line.avgOutputTokens).toLocaleString("en-US")} tokens each
            </span>
          </div>
        </div>
        <div className="line-actions">
          {total < 8 && (
            <button type="button" className="icon-button" onClick={onDuplicate} aria-label="Duplicate this line">
              Duplicate
            </button>
          )}
          {total > 1 && (
            <button type="button" className="icon-button danger" onClick={onRemove} aria-label="Remove this line">
              Remove
            </button>
          )}
        </div>
      </header>

      <div className="field-grid">
        <Field label="Provider">
          <select
            value={line.provider}
            onChange={(event) => {
              const provider = event.target.value;
              const model = defaultModelFor(provider);
              update({ provider, modelId: model.id });
            }}
            aria-label="Provider"
          >
            {PROVIDER_IDS.map((id) => (
              <option key={id} value={id}>
                {PROVIDERS[id]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Current model">
          <select value={line.modelId} onChange={(event) => update({ modelId: event.target.value })} aria-label="Current model">
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} — ${model.input}/${model.output} per 1M
              </option>
            ))}
          </select>
        </Field>

        <NumberField
          label="Requests / month"
          value={line.requestsPerMonth}
          onChange={(value) => update({ requestsPerMonth: value })}
          max={1_000_000_000}
          suffix="req"
          hint="Use your real monthly volume."
        />

        <NumberField
          label="Avg input tokens"
          value={line.avgInputTokens}
          onChange={(value) => update({ avgInputTokens: value })}
          min={1}
          max={2_000_000}
          suffix="tok"
          guessed={guessed.has("avgInputTokens")}
        />

        <NumberField
          label="Avg output tokens"
          value={line.avgOutputTokens}
          onChange={(value) => update({ avgOutputTokens: value })}
          min={1}
          max={2_000_000}
          suffix="tok"
          guessed={guessed.has("avgOutputTokens")}
        />

        <Field label="Task" guessed={guessed.has("task")}>
          <select value={line.task} onChange={(event) => update({ task: event.target.value })} aria-label="Task type">
            {TASK_IDS.map((id) => (
              <option key={id} value={id}>
                {TASKS[id]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Quality bar" guessed={guessed.has("quality")}>
          <select value={line.quality} onChange={(event) => update({ quality: event.target.value })} aria-label="Quality bar">
            {QUALITY_IDS.map((id) => (
              <option key={id} value={id}>
                {QUALITY[id]}
              </option>
            ))}
          </select>
        </Field>

        <div className="span-two">
          <div className="slider-field">
            <div className="slider-head">
              <span className="field-label">
                Repeated prefix
                {guessed.has("prefixPct") && <span className="guess-tag">AI guess</span>}
              </span>
              <output>{line.prefixPct}% of input</output>
            </div>
            <input {...percent("prefixPct")} />
            <span className="field-hint">Fixed system prompt or shared context that a provider can cache.</span>
          </div>

          <div className="slider-field">
            <div className="slider-head">
              <span className="field-label">
                Can wait for batch
                {guessed.has("batchPct") && <span className="guess-tag">AI guess</span>}
              </span>
              <output>{line.batchPct}% of requests</output>
            </div>
            <input {...percent("batchPct")} />
            <span className="field-hint">Traffic that can tolerate a 24-hour turnaround.</span>
          </div>
        </div>
      </div>
    </article>
  );
}
