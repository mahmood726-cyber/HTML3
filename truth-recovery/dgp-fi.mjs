// ============================================================
// dgp-fi.mjs -- Known-truth DGP for the FRAGILITY INDEX.
//
// HTML3 computes the Fragility Index (FI) of a 2x2 RCT: the smallest number of
// single-patient event-status flips that overturns statistical significance. The
// FI is widely (mis)read as a measure of how RELIABLE / TRUE a significant result
// is -- "fragile (low-FI) results are less trustworthy". The wave-1 MAFI finding
// showed the meta-analytic fragility class is essentially uninformative about
// truth-recovery. This DGP runs the analogous honest test at the single-trial
// level: among results that reach significance, does the FI discriminate TRUE
// positives (a real effect exists) from FALSE positives (the null is true and the
// trial reached p<alpha by chance)?
//
// Each trial: arm1 (treatment) a~Bin(n1,p1), arm2 (control) c~Bin(n2,p2).
//   null:        p1 = p2 = pc            (no effect -> any significance is FALSE)
//   alternative: p1 = pc*(1+lift) clipped (real effect -> significance is TRUE)
// A trial is "null" with prob 0.5, else "alternative". Table convention matches
// the engine: arm1=[a,b], arm2=[c,d].
//
// Seeded -> reproducible. Standalone.
// ============================================================

export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rbinom(rng, n, p) { let x = 0; for (let i = 0; i < n; i++) if (rng() < p) x++; return x; }

// Returns one 2x2 trial with its ground-truth label.
export function generate(rng, { n = 100, pc = 0.30, lift = 0.5, pNull = 0.5 } = {}) {
  const isNull = rng() < pNull;
  const p2 = pc;
  const p1 = isNull ? pc : Math.min(0.97, Math.max(0.03, pc * (1 + lift)));
  const a = rbinom(rng, n, p1), c = rbinom(rng, n, p2);
  return { a, b: n - a, c, d: n - c, trueEffect: !isNull, n2: 2 * n };
}
