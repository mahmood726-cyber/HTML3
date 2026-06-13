// ============================================================
// harness.mjs -- Truth-recovery yardstick for HTML3 (Fragility Index).
//
// Uses the app's OWN engine.js (FragilityEngine, Node-exported) to ask the honest
// question the FI is usually assumed to answer: among SIGNIFICANT trials, does a
// higher Fragility Index mean the significant result is more likely TRUE?
//
// Truth-first: every number printed comes from seeded simulation here.
// Run:  node truth-recovery/harness.mjs --reps 40000
// ============================================================

import { createRequire } from 'module';
import { generate, makeRng } from './dgp-fi.mjs';
const require = createRequire(import.meta.url);
const FE = require('../engine.js');

const BASE_SEED = 20260613;

// Collect significant trials with their FI and ground-truth label.
function collect(reps, cfg, rng) {
  const sig = [];
  for (let r = 0; r < reps; r++) {
    const t = generate(rng, cfg);
    const res = FE.fragility(t.a, t.b, t.c, t.d, { alpha: 0.05, test: 'fisher' });
    if (res.significant && res.FI != null) sig.push({ fi: res.FI, true: t.trueEffect, n: t.n2 });
  }
  return sig;
}

// AUROC of FI for separating true-effect (positive) from null (negative).
function auroc(items) {
  const pos = items.filter(x => x.true).map(x => x.fi);
  const neg = items.filter(x => !x.true).map(x => x.fi);
  if (!pos.length || !neg.length) return null;
  let wins = 0;
  for (const p of pos) for (const q of neg) wins += p > q ? 1 : (p === q ? 0.5 : 0);
  return wins / (pos.length * neg.length);
}

export function runCell(reps, cfg, rng) {
  const sig = collect(reps, cfg, rng);
  const nSig = sig.length;
  const tdr = sig.filter(x => x.true).length / Math.max(1, nSig);   // true-discovery rate among sig
  // P(true | FI bucket)
  const buckets = { 'FI=1': [], 'FI=2-3': [], 'FI>=4': [] };
  for (const x of sig) {
    if (x.fi === 1) buckets['FI=1'].push(x);
    else if (x.fi <= 3) buckets['FI=2-3'].push(x);
    else buckets['FI>=4'].push(x);
  }
  const pTrue = {};
  for (const [k, arr] of Object.entries(buckets))
    pTrue[k] = arr.length ? +(arr.filter(x => x.true).length / arr.length).toFixed(3) : null;
  const fis = sig.map(x => x.fi);
  return { nSig, tdr: +tdr.toFixed(3), auroc: +auroc(sig).toFixed(3), pTrue,
           meanFItrue: +(fis.filter((_, i) => sig[i].true).reduce((a, b) => a + b, 0) / Math.max(1, sig.filter(x => x.true).length)).toFixed(2),
           meanFIfalse: +(fis.filter((_, i) => !sig[i].true).reduce((a, b) => a + b, 0) / Math.max(1, sig.filter(x => !x.true).length)).toFixed(2) };
}

const isMain = process.argv[1]?.endsWith('harness.mjs');
if (isMain) {
  const i = process.argv.indexOf('--reps');
  const reps = i >= 0 ? Number(process.argv[i + 1]) : 40000;
  const t0 = Date.now();
  const rng = makeRng(BASE_SEED);
  console.log(`\n# Truth-recovery yardstick -- HTML3 (Fragility Index)`);
  console.log(`reps=${reps}/cell  50% null / 50% real effect  alpha=0.05 Fisher  seed=${BASE_SEED}\n`);
  console.log('Among SIGNIFICANT trials: does a higher FI mean the result is more likely TRUE?\n');
  console.log('scenario                 nSig   TDR    AUROC  P(true|FI=1) P(true|FI2-3) P(true|FI>=4)   meanFI T/F');
  const cells = [
    ['n=50,  moderate effect', { n: 50, pc: 0.30, lift: 0.6 }],
    ['n=100, moderate effect', { n: 100, pc: 0.30, lift: 0.5 }],
    ['n=200, small effect',    { n: 200, pc: 0.30, lift: 0.35 }],
    ['n=500, tiny effect',     { n: 500, pc: 0.30, lift: 0.2 }],
  ];
  for (const [label, cfg] of cells) {
    const r = runCell(reps, cfg, rng);
    console.log(label.padEnd(24),
      String(r.nSig).padStart(5), String(r.tdr).padStart(6), String(r.auroc).padStart(6),
      String(r.pTrue['FI=1']).padStart(12), String(r.pTrue['FI=2-3']).padStart(13),
      String(r.pTrue['FI>=4']).padStart(13),
      `   ${r.meanFItrue}/${r.meanFIfalse} (grows with n)`);
  }
  console.log(`\n(TDR = true-discovery rate among significant trials; AUROC = FI separating true vs false positives.)`);
  console.log(`(${(Date.now() - t0) / 1000}s)`);
}
