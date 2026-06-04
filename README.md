# Fragility Index Studio

A single-file, fully offline tool that answers one question about a randomised
trial: **how many patients' outcomes would have to change to overturn the
result's statistical significance?**

It computes the **Fragility Index (FI)**, the **Fragility Quotient (FQ = FI/N)**,
and — for non-significant trials — the **Reverse Fragility Index**, showing the
full patient-by-patient modification trace and a p-value trajectory plot.

**Live app:** open `index.html` (or the GitHub Pages link). No build, no
network, no dependencies.

## How the index is computed

Following Walsh et al. (2014):

1. Compute the two-sided p-value of the observed 2×2 table (Fisher exact by
   default, or chi-square with Yates correction).
2. Flip one patient at a time **within a single arm** (a non-event becomes an
   event), holding that arm's total fixed.
3. Recompute the p-value after each flip. The Fragility Index is the number of
   flips needed to cross the significance threshold.

The arm modified is chosen at the first step and **kept fixed** thereafter, so
all changes occur in one arm — the standard convention. The reported FI has the
boundary property: FI flips significance, FI−1 does not.

## Provenance / gotchas handled

| Item | Rule used here |
|---|---|
| arm modified | **one arm only**, fixed after step 1 |
| significance test | Fisher exact (two-sided, method of small p-values) or chi-square (Yates) |
| Fragility Quotient | `FI / total N` |
| non-significant trials | Reverse Fragility Index (flips to *reach* significance) |
| correctness guarantee | FI flips significance, FI−1 does not (verified in tests) |

## Layout

```
index.html   single-file UI (loads engine.js + chartkit.js)
engine.js    pure engine: Fisher exact, chi-square, FI/FQ/reverse-FI
tests.js     18 Node assertions
chartkit.js  vendored e156 chart-kit (offline SVG trajectory), MIT
```

## Tests

```
node tests.js
# 18 passed, 0 failed
```

Checks include Fisher's exact p against known references (tea-tasting
`[[3,1],[1,3]] = 0.4857`, perfect separation `[[10,0],[0,10]] = 2/C(20,10)`,
`[[8,2],[1,9]] = 0.005477` vs R `fisher.test`), the FI boundary property,
monotonicity (stronger results are less fragile), reverse-FI, and one-arm
invariance of every modification.

## Reuse vs net-new

- **Reused:** the e156 `chartkit.js` `renderCurve` primitive, vendored, offline.
- **Net-new:** Fisher/chi-square engine, fragility algorithm, UI. No standalone
  interactive fragility tool exists elsewhere in the portfolio (MLM501 reports a
  MAFI column over a fixed dataset; this computes FI for any table live).

## Caveats

The Fragility Index is a robustness *heuristic*; it correlates with sample size
and is not a substitute for the confidence interval or effect size. Compare the
FI against the number of patients lost to follow-up. MIT licensed.
