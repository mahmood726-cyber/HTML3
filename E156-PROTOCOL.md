# E156-PROTOCOL — Fragility Index Studio

- **Project:** html3-fragility (GitHub repo `HTML3`)
- **Built:** 2026-06-04
- **Type:** single-file offline browser tool + Node-testable engine
- **Dashboard:** GitHub Pages (`index.html`)

## Recon

No standalone interactive Fragility Index tool in the portfolio. MLM501 reports
a MAFI column over a fixed 501-review dataset, but nothing computes FI / FQ /
reverse-FI live for an arbitrary 2×2 table. Net-new.

- **Reused:** `chartkit.js` (e156 chart-kit, `renderCurve`), vendored verbatim.
- **Net-new:** Fisher-exact and chi-square engine, fragility algorithm, UI.

## Body (E156 draft — CURRENT BODY)

A statistically significant randomised trial can rest on a handful of events,
and the Fragility Index quantifies exactly how few: the number of patients whose
outcome would have to change to overturn the result. This offline tool takes a
2×2 outcome table and, following Walsh and colleagues, flips one patient at a
time within a single arm — holding that arm's total fixed — recomputing the
two-sided p-value (Fisher exact by default, or chi-square with Yates) until
significance reverses, reporting the Fragility Index, the Fragility Quotient
(index divided by total N), and the full modification trace. For trials that are
not significant it computes the Reverse Fragility Index, the flips needed to
reach significance, so a "negative" result's proximity to the threshold is
visible too. The engine reproduces 18/18 reference checks, including Fisher's
exact p against R's fisher.test, the boundary property that the index flips
significance while one fewer change does not, and the invariant that every
modification touches only one arm. A p-value trajectory plot shows how the result
decays toward the α line as outcomes are flipped. The Fragility Index is a
robustness heuristic that correlates with sample size and complements, rather
than replaces, the confidence interval and effect size.

SUBMITTED: [ ]
