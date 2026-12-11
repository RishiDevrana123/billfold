import { promises as fs } from "node:fs";
import path from "node:path";
import React from "react";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { analyzeWorkload } from "../../shared/engine.js";
import { money } from "../../shared/models.js";
import { SAMPLE_LINES } from "../../shared/presets.js";

const h = React.createElement;
const FONT_DIR = path.join(process.cwd(), "server", "assets");

let fontsPromise;
async function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      fs.readFile(path.join(FONT_DIR, "Inter-Regular.ttf")),
      fs.readFile(path.join(FONT_DIR, "Inter-Bold.ttf")),
    ]).then(([regular, bold]) => [
      { name: "Inter", data: regular, weight: 400, style: "normal" },
      { name: "Inter", data: bold, weight: 700, style: "normal" },
    ]);
  }
  return fontsPromise;
}

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(parsed, 1_000_000_000)) : fallback;
};

const whole = (value) => `$${Math.round(value).toLocaleString("en-US")}`;

export async function renderOgImage(query = {}) {
  const sample = analyzeWorkload(SAMPLE_LINES);
  const current = num(query.current, sample.currentCost);
  const optimized = num(query.optimized, sample.optimizedCost);
  const monthlySavings = num(query.savings, Math.max(0, current - optimized));
  const annual = Math.max(monthlySavings * 12, num(query.annual, monthlySavings * 12));  const lines = Math.max(1, Math.min(8, Math.round(num(query.lines, sample.lineCount))));

  const tree = h(
    "div",
    {
      style: {
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#F6F3EA",
        color: "#11120F",
        fontFamily: "Inter",
        padding: "56px 64px 48px",
        position: "relative",
        boxSizing: "border-box",
      },
    },
    h(
      "div",
      { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "16px" } },
        h(
          "div",
          {
            style: {
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "#11120F",
              color: "#C9F158",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "30px",
              fontWeight: 700,
            },
          },
          "b",
        ),
        h("div", { style: { display: "flex", fontSize: "34px", fontWeight: 700, letterSpacing: "-1px" } }, "billfold"),
      ),
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            gap: "10px",
            background: "#11120F",
            color: "#FFFDF7",
            borderRadius: "999px",
            padding: "10px 20px",
            fontSize: "18px",
            fontWeight: 700,
            letterSpacing: "1.5px",
          },
        },
        "LLM COST REPORT",
      ),
    ),
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: "8px" } },
      h(
        "div",
        {
          style: {
            display: "flex",
            fontSize: "20px",
            letterSpacing: "2.5px",
            color: "#5E6157",
            fontWeight: 700,
          },
        },
        "POTENTIAL ANNUAL SAVINGS",
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "flex-end", gap: "16px" } },
        h(
          "div",
          { style: { display: "flex", fontSize: "150px", fontWeight: 700, lineHeight: 1, letterSpacing: "-7px" } },
          whole(annual),
        ),
        h("div", { style: { display: "flex", fontSize: "30px", color: "#5E6157", paddingBottom: "18px" } }, "/year"),
      ),
      h(
        "div",
        { style: { display: "flex", fontSize: "24px", color: "#5E6157" } },
        `${lines} workload line${lines === 1 ? "" : "s"} · model-by-model math · no login`,
      ),
    ),
    h(
      "div",
      { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
      h(
        "div",
        { style: { display: "flex", gap: "14px" } },
        h(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              background: "#FFFDF7",
              border: "1px solid #D9D4C5",
              borderRadius: "16px",
              padding: "16px 24px",
              minWidth: "220px",
            },
          },
          h("div", { style: { display: "flex", fontSize: "14px", color: "#7C7F73", letterSpacing: "1px" } }, "TODAY"),
          h("div", { style: { display: "flex", fontSize: "30px", fontWeight: 700 } }, `${whole(current)}/mo`),
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              background: "#C9F158",
              border: "1px solid #11120F",
              borderRadius: "16px",
              padding: "16px 24px",
              minWidth: "220px",
            },
          },
          h("div", { style: { display: "flex", fontSize: "14px", color: "#173D2B", letterSpacing: "1px" } }, "OPTIMISED"),
          h("div", { style: { display: "flex", fontSize: "30px", fontWeight: 700 } }, `${whole(optimized)}/mo`),
        ),
      ),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" } },
        h("div", { style: { display: "flex", fontSize: "26px", fontWeight: 700 } }, "billfold"),
        h("div", { style: { display: "flex", fontSize: "16px", color: "#5E6157" } }, "Find your bill's cheaper twin"),
      ),
    ),
  );

  const svg = await satori(tree, {
    width: 1200,
    height: 630,
    fonts: await loadFonts(),
  });
  return new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
}

export { money };
