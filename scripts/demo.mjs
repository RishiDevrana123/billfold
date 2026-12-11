#!/usr/bin/env node
/**
 * A tiny, dependency-free demo of the deterministic engine.
 * Run `npm run demo` to see the sample workload and the lever waterfall.
 */
import { analyzeWorkload } from "../shared/engine.js";
import { money } from "../shared/models.js";
import { SAMPLE_LINES } from "../shared/presets.js";

const report = analyzeWorkload(SAMPLE_LINES);
const line = (value) => `${"─".repeat(64)}\n${value}`;

console.log(`\nBILLFOLD DEMO — ${SAMPLE_LINES.length} workload lines\n`);
for (const result of report.lines) {
  console.log(
    `${result.label}\n  ${result.currentModel.name} → ${result.recommendedModel.name}\n  ${money(
      result.currentCost,
    )}/mo → ${money(result.optimizedCost)}/mo  (${Math.round(result.savingsPct * 100)}% less)\n`,
  );
}

console.log(line("LEVER WATERFALL (monthly)"));
for (const [key, value] of Object.entries(report.levers)) {
  console.log(`  ${key.padEnd(12)} ${money(value)}`);
}
console.log(`  ${"sum".padEnd(12)} ${money(report.savings)}`);
console.log(`  ${"check".padEnd(12)} ${money(report.currentCost - report.optimizedCost)} (must equal sum)`);

console.log(line("HEADLINE"));
console.log(`  Current       ${money(report.currentCost)}/mo`);
console.log(`  Optimised     ${money(report.optimizedCost)}/mo`);
console.log(`  Savings       ${money(report.savings)}/mo · ${money(report.annualSavings)}/yr`);
console.log(`  Meterline     ${money(report.meterlineSavings)}/mo extra (separate, not stacked)`);
console.log(`  All-in annual ${money(report.annualWithMeterline)}/yr\n`);
