// node --test truth-recovery/test-truth-recovery.mjs
// Measured invariants for the Fragility Index truth-recovery yardstick. Seeded;
// no hand-entered numbers.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createRequire } from 'module';
import { generate, makeRng } from './dgp-fi.mjs';
import { runCell } from './harness.mjs';
const require = createRequire(import.meta.url);
const FE = require('../engine.js');

describe('FI engine + DGP', () => {
  it('engine reproduces a textbook fragility example (boundary property)', () => {
    // a clearly significant 2x2 should have FI >= 1 and FI flips significance.
    const r = FE.fragility(20, 80, 5, 95, { alpha: 0.05, test: 'fisher' });
    assert.ok(r.significant && r.FI >= 1 && r.boundaryOK, `FI result ${JSON.stringify(r)}`);
  });
  it('DGP is reproducible for a fixed seed', () => {
    const rng1 = makeRng(7), rng2 = makeRng(7);
    const a = generate(rng1, { n: 100 }), b = generate(rng2, { n: 100 });
    assert.deepEqual(a, b);
  });
});

describe('Truth-recovery (measured)', () => {
  it('at the single-trial level the FI IS informative about truth (AUROC well above chance)', () => {
    const r = runCell(20000, { n: 100, pc: 0.30, lift: 0.5 }, makeRng(20260613));
    assert.ok(r.auroc > 0.68, `FI AUROC ${r.auroc} not above chance`);
    // monotone: low FI carries higher false-positive risk than high FI
    assert.ok(r.pTrue['FI=1'] < r.pTrue['FI>=4'] - 0.05,
      `P(true|FI=1)=${r.pTrue['FI=1']} not below P(true|FI>=4)=${r.pTrue['FI>=4']}`);
    assert.ok(r.pTrue['FI=1'] < 0.9, `even fragile significants are often true: P=${r.pTrue['FI=1']}`);
  });

  it('but the FI scales with sample size (the confound): true-effect mean FI grows with n', () => {
    const small = runCell(15000, { n: 50, pc: 0.30, lift: 0.6 }, makeRng(1));
    const large = runCell(15000, { n: 500, pc: 0.30, lift: 0.2 }, makeRng(2));
    assert.ok(large.meanFItrue > small.meanFItrue + 2,
      `mean FI did not grow with n (n=50 ${small.meanFItrue} vs n=500 ${large.meanFItrue})`);
  });
});
