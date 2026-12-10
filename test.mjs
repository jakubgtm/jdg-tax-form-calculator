// Hand-worked checks (2027 defaults). Run: node test.mjs
import { DEFAULTS, compareAll, socialZus, computeRyczalt } from "./calc.js";
import assert from "node:assert/strict";
const p = structuredClone(DEFAULTS);
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.01, `${m}: got ${a}, expected ${b}`);

near(socialZus(p).prefMonthly, 433.47, "preferential ZUS/month (1485 × 29,19%)");
near(socialZus(p).total, 3467.76, "social ZUS year (8 × 433,47)");

const { rows } = compareAll(p, 168000, 10000);
const by = Object.fromEntries(rows.map((r) => [r.label, r]));
// Skala: income 154 532,24; tax 14 400 + 32% × 34 532 − 3 600 = 21 850; health 9% = 13 907,90
near(by["Skala"].pit, 21850, "skala PIT"); near(by["Skala"].health, 13907.90, "skala health"); near(by["Skala"].keep, 118774.34, "skala keep");
// Liniowy: health 4,9% = 7 572,08; base 146 960; PIT 27 922
near(by["Liniowy"].pit, 27922, "liniowy PIT"); near(by["Liniowy"].health, 7572.08, "liniowy health"); near(by["Liniowy"].keep, 119038.16, "liniowy keep");
// Ryczałt 8,5%: health 12 × 830,58 = 9 966,96; base 168 000 − 3 467,76 − 4 983,48 = 159 549; PIT 13 562
near(by["Ryczałt 8,5%"].pit, 13562, "ryczałt PIT"); near(by["Ryczałt 8,5%"].keep, 131003.28, "ryczałt keep");
// Split variant: 8 500 + 12,5% × 59 549 = 15 943,63 → 15 944
near(computeRyczalt(p, 168000, 10000, "8.5s").pit, 15944, "8,5/12,5 split");
// Health minimum: loss-making year pays 432,54 + 11 × 445,50 = 5 333,04
near(compareAll(p, 12000, 10000).rows[0].health, 5333.04, "health minimum");
// Ryczałt band above 300 000
near(computeRyczalt(p, 360000, 0, "12").health, 12 * 1495.04, "ryczałt top band");
// Joint filing with spouse earning 0 halves the progressive tax
const j = { ...p, jointFiling: true, spouseIncome: 0 };
assert.ok(compareAll(j, 300000, 10000).rows[0].pit < compareAll(p, 300000, 10000).rows[0].pit, "joint filing lowers skala PIT");
console.log("All checks passed.");
