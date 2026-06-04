/* fragility-index engine — pure, dependency-free, Node + browser.
 *
 * Computes the Fragility Index (FI), Fragility Quotient (FQ) and Reverse
 * Fragility Index for a 2x2 RCT table, using Fisher's exact test (default) or
 * the chi-square test.
 *
 * Table convention:  arm1 = [events a, non-events b], arm2 = [events c, d].
 *
 * Rules baked in (see README "Provenance"):
 *  - Modify ONE arm only: the arm chosen at the first step is the arm modified
 *    for every subsequent step (per Walsh et al. 2014).
 *  - A modification moves a single patient between non-event and event within
 *    that arm, holding the arm total fixed.
 *  - FI is reported with the boundary property: FI changes flip significance,
 *    FI-1 changes do not.
 */
(function (root) {
  'use strict';

  // ---- log-gamma (Lanczos) and helpers -------------------------------------
  var G = [676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7];
  function logGamma(z) {
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    z -= 1; var x = 0.99999999999980993;
    for (var i = 0; i < G.length; i++) x += G[i] / (z + i + 1);
    var t = z + G.length - 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function logFact(n) { return logGamma(n + 1); }
  function logChoose(n, k) {
    if (k < 0 || k > n) return -Infinity;
    return logFact(n) - logFact(k) - logFact(n - k);
  }

  // ---- normal CDF (for chi-square p) ---------------------------------------
  function erf(x) { var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);
    return s * y; }
  function pnorm(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }

  // ---- Fisher's exact test, two-sided (method of small p-values) -----------
  function fisherTwoSided(a, b, c, d) {
    var r1 = a + b, r2 = c + d, c1 = a + c, N = a + b + c + d;
    var lo = Math.max(0, c1 - r2), hi = Math.min(r1, c1);
    var lnDenom = logChoose(N, c1);
    function lp(x) { return logChoose(r1, x) + logChoose(r2, c1 - x) - lnDenom; }
    var p0 = lp(a);
    var sum = 0, tol = 1e-7;
    for (var x = lo; x <= hi; x++) {
      var lpx = lp(x);
      if (lpx <= p0 + tol) sum += Math.exp(lpx);
    }
    return Math.min(1, sum);
  }

  // ---- chi-square two-sided p (df=1), optional Yates correction ------------
  function chiSquareP(a, b, c, d, yates) {
    var r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d, N = a + b + c + d;
    if (r1 === 0 || r2 === 0 || c1 === 0 || c2 === 0) return 1;
    var num = Math.abs(a * d - b * c);
    if (yates) num = Math.max(0, num - N / 2);
    var chi2 = N * num * num / (r1 * r2 * c1 * c2);
    return 2 * (1 - pnorm(Math.sqrt(chi2)));      // df=1
  }

  function pValue(a, b, c, d, opts) {
    opts = opts || {};
    if (opts.test === 'chisq') return chiSquareP(a, b, c, d, opts.yates !== false);
    return fisherTwoSided(a, b, c, d);
  }

  // ---- one single-patient modification within an arm -----------------------
  // dir = +1: non-event -> event (events +1, non-events -1)
  // dir = -1: event -> non-event (events -1, non-events +1)
  function applyMod(t, arm, dir) {
    var n = { a: t.a, b: t.b, c: t.c, d: t.d };
    if (arm === 1) {
      if (dir > 0) { if (n.b <= 0) return null; n.a++; n.b--; }
      else { if (n.a <= 0) return null; n.a--; n.b++; }
    } else {
      if (dir > 0) { if (n.d <= 0) return null; n.c++; n.d--; }
      else { if (n.c <= 0) return null; n.c--; n.d++; }
    }
    return n;
  }

  /* fragility(a,b,c,d, opts) -> {
   *   p0, significant, alpha, test,
   *   FI | reverseFI, FQ, arm, dir, trace:[{step,table,p}], boundaryOK, note
   * }
   * opts: { alpha=0.05, test='fisher'|'chisq', yates=true }
   */
  function fragility(a, b, c, d, opts) {
    opts = opts || {};
    var alpha = opts.alpha == null ? 0.05 : opts.alpha;
    var N = a + b + c + d;
    var p0 = pValue(a, b, c, d, opts);
    var significant = p0 < alpha;
    var t0 = { a: a, b: b, c: c, d: d };

    // Goal: significant -> raise p to >= alpha (toward null).
    //       non-sig    -> lower p below alpha (away from null), "reverse FI".
    var wantRaise = significant;

    // Choose the single arm to modify: try the one-step move in each arm that
    // pushes p in the desired direction the most; commit to that arm.
    function bestFirst() {
      var cands = [];
      [1, 2].forEach(function (arm) {
        [1, -1].forEach(function (dir) {
          var nt = applyMod(t0, arm, dir); if (!nt) return;
          var p = pValue(nt.a, nt.b, nt.c, nt.d, opts);
          cands.push({ arm: arm, dir: dir, p: p });
        });
      });
      cands = cands.filter(function (x) { return wantRaise ? x.p > p0 : x.p < p0; });
      if (!cands.length) return null;
      cands.sort(function (x, y) { return wantRaise ? (y.p - x.p) : (x.p - y.p); });
      return cands[0];
    }

    var first = bestFirst();
    if (!first) {
      return { p0: p0, significant: significant, alpha: alpha, test: opts.test || 'fisher',
        FI: null, FQ: null, arm: null, dir: null, trace: [], boundaryOK: false,
        note: 'No single-arm modification moves the p-value in the required direction.' };
    }

    var arm = first.arm, dir = first.dir;
    var cur = t0, count = 0, trace = [], crossed = false, pPrev = p0;
    while (true) {
      var nt = applyMod(cur, arm, dir);
      if (!nt) break;                         // arm exhausted
      count++;
      var p = pValue(nt.a, nt.b, nt.c, nt.d, opts);
      trace.push({ step: count, table: [nt.a, nt.b, nt.c, nt.d], p: p });
      cur = nt; pPrev = p;
      if (wantRaise ? (p >= alpha) : (p < alpha)) { crossed = true; break; }
      if (count > N + 1) break;               // safety
    }

    var out = { p0: p0, significant: significant, alpha: alpha,
      test: opts.test || 'fisher', arm: arm, dir: dir, trace: trace, boundaryOK: crossed };
    if (significant) {
      out.FI = crossed ? count : null;
      out.FQ = crossed ? count / N : null;
      out.note = crossed ? '' : 'Significance could not be reversed within this arm.';
    } else {
      out.reverseFI = crossed ? count : null;
      out.FQ = crossed ? count / N : null;
      out.note = crossed ? '' : 'Significance could not be reached within this arm.';
    }
    return out;
  }

  var api = {
    logChoose: logChoose, pnorm: pnorm,
    fisherTwoSided: fisherTwoSided, chiSquareP: chiSquareP, pValue: pValue,
    fragility: fragility, applyMod: applyMod
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FragilityEngine = api;
})(typeof window !== 'undefined' ? window : this);
