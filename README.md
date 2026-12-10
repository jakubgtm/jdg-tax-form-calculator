# JDG tax form calculator

Compare skala, liniowy and every ryczałt rate for a Polish sole proprietorship (JDG). Every parameter is editable; settings are kept in the page link, so a link reopens the same scenario.

Open it: https://jakubgtm.github.io/jdg-tax-form-calculator/

- `calc.js`: the calculation engine (pure functions).
- `index.html`: the page.
- `test.mjs`: hand-worked checks, run with `node test.mjs`.

Defaults are 2027 values where published (minimum wage 4 950 zł, preferential ZUS base 1 485 zł, health minimum 445,50 zł). Ryczałt health amounts are 2026 values until GUS publishes Q4 2026 average wage. Estimates for planning, not tax advice.
