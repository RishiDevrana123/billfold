import { money } from "../../shared/models.js";
import { perMonth, pct } from "../lib/format.js";

export function MiniReceipt({ result, sample = false }) {
  const topLines = result.lines.slice(0, 3);
  return (
    <div className="receipt-wrap">
      <div className="receipt">
        <div className="receipt-head">
          <span className="receipt-kicker">{sample ? "SAMPLE REPORT" : "YOUR REPORT"}</span>
          <span className="receipt-stamp">BILLFOLD</span>
        </div>
        <p className="receipt-title">LLM spend, re-priced</p>
        <p className="receipt-sub">
          {result.lineCount} workload line{result.lineCount === 1 ? "" : "s"} · list prices · USD
        </p>

        <div className="receipt-rule" />

        {topLines.map((line) => (
          <div className="receipt-line" key={line.id}>
            <span>{line.label}</span>
            <span>{money(line.currentCost)}</span>
          </div>
        ))}
        {result.lineCount > 3 && (
          <div className="receipt-line receipt-more">
            <span>+ {result.lineCount - 3} more</span>
            <span />
          </div>
        )}

        <div className="receipt-rule dashed" />

        <div className="receipt-total">
          <span>Today</span>
          <strong>{perMonth(result.currentCost)}</strong>
        </div>
        <div className="receipt-total receipt-good">
          <span>Optimised</span>
          <strong>{perMonth(result.optimizedCost)}</strong>
        </div>

        <div className="receipt-rule dashed" />

        <div className="receipt-savings">
          <span>Annual savings</span>
          <strong>{money(result.annualSavings)}</strong>
        </div>
        <div className="receipt-pct">
          <span className="pill pill-dark">{pct(result.savingsPct)} less</span>
          <span>before Meterline</span>
        </div>

        <div className="receipt-barcode" aria-hidden="true">
          {Array.from({ length: 38 }, (_, index) => (
            <i key={index} style={{ width: `${(index * 7) % 3 === 0 ? 4 : 2}px` }} />
          ))}
        </div>
        <p className="receipt-fine">No login. The math is deterministic. Quality bar is yours.</p>
      </div>
      <span className="receipt-tape" aria-hidden="true">
        {sample ? "SAMPLE" : "VERIFIED MATH"}
      </span>
    </div>
  );
}

export function LeverBar({ levers, total, showMoney = true }) {
  const rows = [
    { key: "downgrade", label: "Model downgrade", tone: "ink" },
    { key: "caching", label: "Prompt caching", tone: "lime" },
    { key: "batch", label: "Batch API", tone: "sky" },
    { key: "routing", label: "Smart routing", tone: "peach" },
  ];
  const max = Math.max(...rows.map((row) => levers[row.key] ?? 0), 1);
  return (
    <div className="lever-list">
      {rows.map((row) => {
        const value = levers[row.key] ?? 0;
        const share = total > 0 ? value / total : 0;
        return (
          <div className="lever-row" key={row.key}>
            <div className="lever-meta">
              <span className="lever-name">{row.label}</span>
              {showMoney && <span className="lever-value">{money(value)}</span>}
            </div>
            <div className="lever-track" aria-hidden="true">
              <span className={`lever-fill tone-${row.tone}`} style={{ width: `${(value / max) * 100}%` }} />
            </div>
            <span className="lever-share">{Math.round(share * 100)}% of savings</span>
          </div>
        );
      })}
    </div>
  );
}
