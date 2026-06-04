/* Node tests for the fragility engine.  Run: node tests.js */
var F = require('./engine.js');
var pass = 0, fail = 0;
function approx(name, got, want, tol) {
  tol = tol == null ? 1e-4 : tol;
  if (got == null || !isFinite(got)) { console.log('FAIL ' + name + ': got ' + got); fail++; return; }
  if (Math.abs(got - want) <= tol) pass++;
  else { console.log('FAIL ' + name + ': got ' + got + ' want ' + want + ' (tol ' + tol + ')'); fail++; }
}
function ok(name, c) { if (c) pass++; else { console.log('FAIL ' + name); fail++; } }

// --- Fisher exact two-sided: known reference values -----------------------
// Classic tea-tasting [[3,1],[1,3]] -> p = 0.485714...
approx('Fisher [[3,1],[1,3]]', F.fisherTwoSided(3, 1, 1, 3), 0.4857143, 1e-6);
// Perfect separation [[10,0],[0,10]] -> 2/C(20,10) = 1.08252e-5
approx('Fisher [[10,0],[0,10]]', F.fisherTwoSided(10, 0, 0, 10), 2 / 184756, 1e-10);
// Symmetric null [[5,5],[5,5]] -> p = 1
approx('Fisher [[5,5],[5,5]]', F.fisherTwoSided(5, 5, 5, 5), 1, 1e-9);
// R fisher.test reference: [[8,2],[1,9]] -> p = 0.005477...
approx('Fisher [[8,2],[1,9]]', F.fisherTwoSided(8, 2, 1, 9), 0.005477, 5e-5);

// --- chi-square (df=1) sanity vs known ------------------------------------
// [[10,10],[10,10]] -> chi2=0 -> p=1 (erf approx -> ~1e-9 numerical floor)
approx('chisq null table', F.chiSquareP(10, 10, 10, 10, false), 1, 1e-6);
// uncorrected [[20,80],[10,90]]: chi2 = 200*(20*90-80*10)^2/(100*100*30*170)
(function () {
  var a = 20, b = 80, c = 10, d = 90, N = 200;
  var chi2 = N * Math.pow(a * d - b * c, 2) / ((a + b) * (c + d) * (a + c) * (b + d));
  var pExpected = 2 * (1 - F.pnorm(Math.sqrt(chi2)));
  approx('chisq [[20,80],[10,90]] uncorrected', F.chiSquareP(20, 80, 10, 90, false), pExpected, 1e-9);
})();

// --- Fragility Index: boundary property (the core correctness check) ------
// A significant table: control 20/100 events, treatment 6/100 events.
var fr = F.fragility(20, 80, 6, 94, { alpha: 0.05, test: 'fisher' });
ok('FI table is significant', fr.significant === true && fr.p0 < 0.05);
ok('FI is a positive integer', Number.isInteger(fr.FI) && fr.FI >= 1);
ok('FI uses one arm (arm recorded)', fr.arm === 1 || fr.arm === 2);
// boundary: after FI mods p>=alpha; after FI-1 mods p<alpha
(function () {
  var tr = fr.trace;
  ok('after FI mods p >= alpha', tr[tr.length - 1].p >= fr.alpha);
  if (fr.FI > 1) ok('after FI-1 mods p < alpha', tr[fr.FI - 2].p < fr.alpha);
  else ok('FI-1 trivially below (FI=1)', true);
})();
approx('FQ = FI / N', fr.FQ, fr.FI / 200, 1e-9);

// stronger separation => larger (more robust) FI than a borderline table
var strong = F.fragility(40, 60, 5, 95, { alpha: 0.05, test: 'fisher' });   // FI=21
var border = F.fragility(20, 80, 9, 91, { alpha: 0.05, test: 'fisher' });   // borderline-sig, FI=1
ok('both compared tables are significant', strong.significant && border.significant);
ok('stronger result is less fragile (larger FI)', strong.FI > border.FI);

// --- Reverse Fragility Index for a non-significant table ------------------
var rev = F.fragility(12, 88, 8, 92, { alpha: 0.05, test: 'fisher' });
ok('non-sig table flagged non-significant', rev.significant === false);
ok('reverseFI is positive integer or null', rev.reverseFI === null || (Number.isInteger(rev.reverseFI) && rev.reverseFI >= 1));
if (rev.reverseFI) {
  var t = rev.trace;
  ok('reverse: after reverseFI mods p < alpha', t[t.length - 1].p < rev.alpha);
}

// --- one-arm invariance: all trace tables differ from baseline in one arm --
(function () {
  var allOneArm = fr.trace.every(function (s) {
    var changedArm1 = (s.table[0] !== 20 || s.table[1] !== 80);
    var changedArm2 = (s.table[2] !== 6 || s.table[3] !== 94);
    return changedArm1 !== changedArm2;   // exactly one arm changed
  });
  ok('every modification touches exactly one arm', allOneArm);
})();

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail === 0 ? 0 : 1);
