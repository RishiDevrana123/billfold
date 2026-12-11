import { money } from "../../shared/models.js";

export const perMonth = (value) => `${money(value)}/mo`;
export const perYear = (value) => `${money(value)}/yr`;
export const pct = (value, digits = 0) => `${(value * 100).toFixed(digits)}%`;
export const whole = (value) => `$${Math.round(value).toLocaleString("en-US")}`;

export const number = (value) => {
  if (!Number.isFinite(value)) return "0";
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(value % 1_000 === 0 ? 0 : 1)}k`;
  return String(Math.round(value));
};

export const plainNumber = (value) => Number(value).toLocaleString("en-US");

export const readableDate = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.valueOf())) return "11 December 2026";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

export const tierTone = (tier) => {
  if (tier === 4) return "frontier";
  if (tier === 3) return "strong";
  if (tier === 2) return "capable";
  return "budget";
};
