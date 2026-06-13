# Truth-recovery yardstick — HTML3 (Fragility Index)

**Verdict: VALIDATION with an honest confound — and a notable CONTRAST with the
wave-1 meta-analytic fragility (MAFI) result.** At the single-trial level the
Fragility Index genuinely separates true-positive from false-positive significant
results; but it scales with sample size, so it is a relative, not absolute,
reliability scale.

## The question
The FI is routinely read as "how trustworthy is this significant result" —
fragile (low-FI) results are deemed less reliable. The wave-1 finding on the
*meta-analytic* fragility index (Pairwise70/MAFI) showed that interpretation
fails for meta-analyses (the MAFI robustness class was *anti*-predictive of
truth-recovery, AUROC 0.32–0.40). This harness runs the analogous honest test at
the **single-trial** level: among trials that reach significance, does a higher FI
mean the result is more likely TRUE?

## Method
- DGP (`dgp-fi.mjs`): each 2×2 trial is null (no effect) with prob 0.5, else has a
  real effect; counts are binomial. A trial's ground-truth label (true effect vs
  null) is known. Seeded → reproducible.
- Engine (`engine.js`): the app's `FragilityEngine` (Fisher exact + FI) used
  **verbatim**. Among significant trials we record FI and the true label.
- 40,000 trials/cell; α=0.05 Fisher.

## Results (among SIGNIFICANT trials)

| scenario              | nSig  | TDR  | AUROC | P(true\|FI=1) | P(true\|FI 2-3) | P(true\|FI≥4) | mean FI true/false |
|-----------------------|------:|-----:|------:|-------------:|---------------:|--------------:|--------------------|
| n=50,  moderate effect | 8282 | 0.926| 0.729 | 0.84 | 0.915 | 0.981 | 3.75 / 1.96 |
| n=100, moderate effect |11370 | 0.937| 0.775 | 0.81 | 0.902 | 0.975 | 6.07 / 2.63 |
| n=200, small effect    |11907 | 0.936| 0.767 | 0.824| 0.861 | 0.966 | 8.28 / 3.64 |
| n=500, tiny effect     |10736 | 0.918| 0.739 | 0.789| 0.835 | 0.941 | 12.11 / 5.63 |

## Findings (all measured)
1. **VALIDATION — single-trial FI is genuinely informative about truth.** It
   separates true effects from false positives with AUROC ≈ 0.73–0.78, and the
   probability that a significant result is true rises monotonically with FI:
   P(true | FI=1) ≈ 0.79–0.84 vs P(true | FI≥4) ≈ 0.94–0.98. A fragile (FI=1)
   significant result carries ~3–4× the false-positive risk of a robust one. The
   common "fragile = less trustworthy" reading is **supported** here.
2. **CONTRAST with the meta-analytic MAFI (wave 1).** This is the opposite of the
   meta-analytic fragility class, which was anti-predictive (AUROC 0.32–0.40). The
   single-trial FI works where the meta-analytic version did not — a clean,
   measured portfolio distinction worth stating in both write-ups.
3. **HONEST CONFOUND — the FI is not an absolute scale; it grows with n.** Mean FI
   for true effects climbs 3.75 → 6.07 → 8.28 → 12.11 as n goes 50 → 500. An FI of
   5 means "robust" at n=50 but "fragile" at n=500. This is exactly why the AUROC
   is only ~0.75, not higher: FI conflates effect-truth with precision and
   p-distance-below-α. → **Report the Fragility *Quotient* (FI/N) alongside FI and
   avoid a universal FI threshold** (the engine already computes FQ).

## What did NOT transfer
NPE/conformal/SBC/PartialID are estimator-of-μ machinery; the FI is a robustness
diagnostic, so only the known-truth simulation (the same diagnostic-vs-truth
design used for MAFI) transferred. No runtime dependency added; engine unchanged.

## Reproduce
```
node truth-recovery/harness.mjs --reps 40000
node --test truth-recovery/test-truth-recovery.mjs
```
