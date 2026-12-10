// Tax form comparison engine for a Polish sole proprietorship (JDG).
// Pure functions, no DOM: used by index.html and by test.mjs.
// All amounts are annual PLN unless the name says otherwise.

export const DEFAULTS = {
  year: 2027,
  // --- your business ---
  revenueMonthly: 14000,      // net revenue (bez VAT) per month
  costsAnnual: 10000,         // deductible business costs per year (net)
  ikzeAnnual: 0,              // IKZE contribution, deductible on every form
  // --- social ZUS ---
  zusMonthsStart: 4,          // ulga na start: no social ZUS
  zusMonthsPreferential: 8,   // preferencyjny ZUS
  zusMonthsFull: 0,           // pełny ("duży") ZUS
  zusBasePreferential: 1485.00,   // 30% of 2027 minimum wage (4 950)
  zusBaseFull: 6019.80,           // 60% of forecast average wage (budget 2027)
  zusSickness: false,             // dobrowolne chorobowe
  // --- health insurance (składka zdrowotna) ---
  healthRateSkala: 0.09,
  healthRateLiniowy: 0.049,
  healthMinJanuary: 432.54,       // minimum for the January contribution (2026 minimum wage)
  healthMinFebDec: 445.50,        // 9% of 4 950, from the February contribution
  liniowyHealthCap: 15100,        // annual cap on deducting health on liniowy (verify)
  ryczaltHealthMonthly: [498.35, 830.58, 1495.04], // ≤60k / 60–300k / >300k (2026 values, update for 2027)
  // --- tax ---
  skalaThreshold: 120000,
  skalaLow: 0.12,
  skalaHigh: 0.32,
  skalaReducing: 3600,
  liniowyRate: 0.19,
  jointFiling: false,             // skala only: wspólne rozliczenie z małżonkiem
  spouseIncome: 0,                // spouse's taxable income (after their deductions)
  ryczaltRates: ["8.5", "12", "14", "15"],
  customRyczalt: 0,
  // --- comparison grid ---
  gridRevenues: [9000, 10000, 11000, 12000, 13000, 14000, 19000, 24000, 29000],
  gridCosts: [10000, 20000, 30000],
  view: "month",             // "year" or "month" for the breakdown table
};

// Ryczałt variants (art. 12 ust. 1 ustawy o zryczałtowanym podatku dochodowym).
export const RYCZALT_VARIANTS = {
  "2":    { label: "Ryczałt 2%",   desc: "art. 6 ust. 1d (sale of certain farm produce)", rate: 0.02 },
  "3":    { label: "Ryczałt 3%",   desc: "trade, production, catering (food)", rate: 0.03 },
  "5.5":  { label: "Ryczałt 5,5%", desc: "production, construction", rate: 0.055 },
  "8.5":  { label: "Ryczałt 8,5%", desc: "services not listed elsewhere, e.g. PKWiU 74.90 (pkt 5a)", rate: 0.085 },
  "8.5s": { label: "Ryczałt 8,5% / 12,5%", desc: "pkt 4 items only (rental, R&D…): 12,5% above 100 000", rate: 0.085, split: { limit: 100000, rate: 0.125 } },
  "10":   { label: "Ryczałt 10%",  desc: "buying and selling real estate on own account", rate: 0.10 },
  "12":   { label: "Ryczałt 12%",  desc: "IT: software, IT consulting (62.01, ex 62.02…)", rate: 0.12 },
  "14":   { label: "Ryczałt 14%",  desc: "health care, architecture/engineering (71), design (74.1)", rate: 0.14 },
  "15":   { label: "Ryczałt 15%",  desc: "management consulting (70.22), advertising and market research (73), 82.9…", rate: 0.15 },
  "17":   { label: "Ryczałt 17%",  desc: "liberal professions (wolne zawody)", rate: 0.17 },
};

const r2 = (x) => Math.round(x * 100) / 100;
const zl = (x) => Math.round(x); // tax base and tax are rounded to full złoty (Ordynacja podatkowa art. 63)

export function socialZus(p) {
  const rates = 0.1952 + 0.08 + 0.0167 + (p.zusSickness ? 0.0245 : 0);
  const pref = r2(p.zusBasePreferential * rates);
  const full = r2(p.zusBaseFull * (rates + 0.0245)); // Fundusz Pracy + FS only on the full base
  const total = r2(p.zusMonthsPreferential * pref + p.zusMonthsFull * full);
  return { prefMonthly: pref, fullMonthly: full, total };
}

function healthMinimumYear(p) {
  return r2(p.healthMinJanuary + 11 * p.healthMinFebDec);
}

function skalaTax(base, p) {
  const b = Math.max(zl(base), 0);
  const t = Math.min(b, p.skalaThreshold) * p.skalaLow + Math.max(b - p.skalaThreshold, 0) * p.skalaHigh - p.skalaReducing;
  return Math.max(zl(t), 0);
}

export function computeSkala(p, revenue, costs) {
  const Z = socialZus(p).total;
  const income = revenue - costs - Z;                  // dochód after social ZUS
  const health = Math.max(r2(p.healthRateSkala * Math.max(income, 0)), healthMinimumYear(p));
  const taxBase = Math.max(income - p.ikzeAnnual, 0);  // health is NOT deductible on skala
  let pit;
  if (p.jointFiling) {
    const together = skalaTax((taxBase + p.spouseIncome) / 2, p) * 2;
    const spouseAlone = skalaTax(p.spouseIncome, p);
    pit = Math.max(together - spouseAlone, 0);          // the household's saving is credited to you
  } else {
    pit = skalaTax(taxBase, p);
  }
  return row("Skala", "skala", revenue, costs, Z, income, health, 0, taxBase, pit);
}

export function computeLiniowy(p, revenue, costs) {
  const Z = socialZus(p).total;
  const income = revenue - costs - Z;
  const health = Math.max(r2(p.healthRateLiniowy * Math.max(income, 0)), healthMinimumYear(p));
  const healthDeducted = Math.min(health, p.liniowyHealthCap);
  const taxBase = Math.max(zl(income - healthDeducted - p.ikzeAnnual), 0);
  const pit = zl(taxBase * p.liniowyRate);
  return row("Liniowy", "liniowy", revenue, costs, Z, income, health, healthDeducted, taxBase, pit);
}

export function ryczaltHealthMonthly(p, revenue) {
  const Z = socialZus(p).total;
  const r = revenue - Z; // revenue for the band is reduced by social ZUS
  const [low, mid, high] = p.ryczaltHealthMonthly;
  return r <= 60000 ? low : r <= 300000 ? mid : high;
}

export function computeRyczalt(p, revenue, costs, key) {
  const v = key === "custom"
    ? { label: `Ryczałt ${String(p.customRyczalt).replace(".", ",")}% (custom)`, rate: p.customRyczalt / 100 }
    : RYCZALT_VARIANTS[key];
  const Z = socialZus(p).total;
  const health = r2(12 * ryczaltHealthMonthly(p, revenue));
  const healthDeducted = r2(health * 0.5);
  const taxBase = Math.max(zl(revenue - Z - healthDeducted - p.ikzeAnnual), 0); // costs are NOT deductible
  let pit;
  if (v.split) {
    pit = zl(Math.min(taxBase, v.split.limit) * v.rate + Math.max(taxBase - v.split.limit, 0) * v.split.rate);
  } else {
    pit = zl(taxBase * v.rate);
  }
  return row(v.label, "ryczalt", revenue, 0, Z, null, health, healthDeducted, taxBase, pit, costs);
}

function row(label, kind, revenue, costsDeducted, Z, income, health, healthDeducted, taxBase, pit, costsPaid) {
  const costs = costsPaid ?? costsDeducted;
  const totalPaid = r2(pit + health + Z);
  const keep = r2(revenue - costs - totalPaid);
  return {
    label, kind, revenue, costsDeducted, costsPaid: costs, socialZus: Z, income, health, healthDeducted,
    taxBase, pit, totalPaid, effectiveRate: revenue > 0 ? totalPaid / revenue : 0, keep, keepMonthly: keep / 12,
  };
}

export function compareAll(p, revenue, costs) {
  const rows = [computeSkala(p, revenue, costs), computeLiniowy(p, revenue, costs)];
  for (const k of p.ryczaltRates) rows.push(computeRyczalt(p, revenue, costs, k));
  if (p.customRyczalt > 0) rows.push(computeRyczalt(p, revenue, costs, "custom"));
  const best = rows.reduce((a, b) => (b.keep > a.keep ? b : a));
  return { rows, best };
}
