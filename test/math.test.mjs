import assert from 'node:assert/strict';
import test from 'node:test';
import '../docs/alias.js';
import { answer } from '../answer.mjs';

const { ticks, hz, fmt, solve, project, probe, recommend } = globalThis.AliasLab;
const observations = [{ rate: 10, peak: 3 }, { rate: 12, peak: 5 }];
const points = (...freqs) => freqs.map(f => [200 * f, 200 * f]);
const uncertain = error => solve(observations.map(row => ({ ...row, error }))).bands;

test('agent answer withholds a recommendation on overlap, conflict or a single region', () => {
  const run = (rows, nextError=0) =>
    answer({observations:rows, ceiling:25, trialRate:13, nextError}, {}).calculation;
  const exact = run(observations);
  assert.equal(exact.recommended.rate, 16);
  assert.deepEqual(exact.recommended.predictedReadings, [[7,7],[1,1]]);
  assert.equal(run(observations, 3).recommended, null);
  const conflict = run([...observations, { rate:13, peak:2 }]);
  assert.equal(conflict.outcome, 'inconsistent');
  assert.equal(conflict.trial, null);
  assert.equal(conflict.recommended, null);
  const one = run([...observations, { rate:13, peak:4 }]);
  assert.equal(one.outcome, 'single-frequency');
  assert.equal(one.recommended, null);
  assert.equal(run([{rate:50,peak:3,error:1}]).outcome, 'one-band');
});

test('decimal inputs retain half-centihertz Nyquist boundaries', () => {
  assert.equal(ticks(' .05 '), 10);
  assert.equal(ticks('1.01'), 202);
  assert.equal(fmt(101), '0.505');
  assert.equal(hz(ticks(499.99)), 499.99);
  assert.equal(ticks(500), 100000);
  const row = { rate: 1.01, peak: 0.5 };
  assert.deepEqual(solve([row], 1).bands, [[100, 100], [102, 102]]);
  assert.deepEqual(solve([{ ...row, error: 0.01 }], 1).bands, [[98, 104]]);
});

test('invalid readings fail before enumeration', () => {
  for (const value of ['', ' ', '1e2', '0.001', -1, 500.01, Infinity, NaN]) {
    assert.throws(() => ticks(value), RangeError);
  }
  for (const rows of [[], Array(9).fill(observations[0]), [{ rate: 0, peak: 0 }],
    [{ rate: 1, peak: 0, error: -1 }], [{ rate: 10 }]]) {
    assert.throws(() => solve(rows), RangeError);
  }
  assert.throws(() => solve(observations, 0), RangeError);
  assert.throws(() => solve([...observations, { rate: 1.01, peak: 0.51 }]), /Row 3.*Nyquist/);
  assert.throws(() => probe(points(7, 17), 0.99), RangeError);
  assert.throws(() => probe(points(7, 17), 13, -0.01), RangeError);
});

test('a third observation disambiguates the two exact candidates', () => {
  const { bands, steps } = solve(observations);
  assert.deepEqual(steps[0].possible, points(3, 7, 13, 17, 23));
  assert.deepEqual(steps[1].possible, points(5, 7, 17, 19));
  assert.deepEqual(bands, points(7, 17));
  assert.deepEqual(solve([...observations].reverse()).bands, bands);
  assert.deepEqual(probe(bands, 13).ideal, points(6, 4));
  for (const [peak, expected] of [[6, [7]], [4, [17]], [5, []]]) {
    assert.deepEqual(solve([...observations, { rate: 13, peak }]).bands, points(...expected));
  }
});

test('DC, Nyquist and the upper bound are inclusive and never duplicated', () => {
  assert.deepEqual(solve([{ rate: 10, peak: 0 }], 20).bands, points(0, 10, 20));
  assert.deepEqual(solve([{ rate: 10, peak: 5 }]).bands, points(5, 15, 25));
  assert.deepEqual(solve([{ rate: 10, peak: 4, error: 5 }]).bands, [[0, 5000]]);
  assert.deepEqual(solve([{ rate: 10, peak: 3 }], 2.99).bands, []);
  assert.deepEqual(uncertain(1), [[800, 800], [1200, 1600], [3200, 3600]]);
});

test('project includes internal turns, even across many Nyquist zones', () => {
  const s = 13 * 200;
  assert.deepEqual(project([1200, 1600], s), [1000, 1300]); // 6–8 Hz
  assert.deepEqual(project([2400, 2800], s), [0, 200]); // 12–14 Hz
  assert.deepEqual(project([800, 99000], s), [0, 1300]);
  assert.deepEqual(project([100, 102], 202), [100, 101]);
  assert.deepEqual(probe(points(0, 6.5), 13, 1).predictions, [[0, 200], [1100, 1300]]);
});

test('touching predictions still admit a common reading', () => {
  const bands = uncertain(0.5);
  assert.deepEqual(bands, [[1300, 1500], [3300, 3500]]);
  const p = probe(bands, 13, 0.5);
  assert.deepEqual(p.ideal, [[1100, 1300], [700, 900]]);
  assert.deepEqual(p.predictions, [[1000, 1300], [600, 1000]]);
  assert.equal(p.margin, 0);
  assert.equal(p.separates, false);
  assert.equal(probe(bands, 13, 0.49).margin, 4);
  assert.equal(probe(bands, 13, 0.49).separates, true);
});

test('nested projections have the same signed margin in either order', () => {
  // The disjoint bands 1–3 and 6–7 Hz project to 1–3 and 1–2 Hz.
  const bands = [[200, 600], [1200, 1400]];
  for (const order of [bands, [...bands].reverse()]) {
    const p = probe(order, 8, 0.25);
    assert.equal(p.margin, -300); // shortest separating shift is 1 + 2 × 0.25 Hz
    assert.equal(p.separates, false);
  }
});

test('recommendation excludes both edges and breaks a tie by lower rate', () => {
  const bands = points(7, 17);
  assert.equal(probe(bands, 14).edge, true);
  assert.equal(probe(bands, 17).edge, true);
  const best = recommend(bands);
  assert.equal(hz(best.rate), 16);
  assert.equal(hz(best.margin), 6);
  assert.equal(probe(bands, 18).margin, best.margin);
  assert.equal(recommend([...bands].reverse()).rate, best.rate);
  assert.equal(recommend(bands, 3).separates, false);
  assert.equal(recommend(points(0, 7)), null);
  for (const single of [[], points(7), [[100, 150]]]) {
    assert.equal(recommend(single), null);
    assert.equal(probe(single, 13).margin, null);
  }
});

test('all 17 candidate rates agree with a direct pairwise margin check', () => {
  const bands = [[246, 480], [660, 950], [1690, 1797], [3457, 3482]];
  const error = 0.03;
  for (let rate = 8; rate <= 24; ++rate) {
    const period = 200 * rate;
    const ideal = bands.map(([lo, hi]) => {
      const image = [];
      for (let f = lo; f <= hi; ++f) {
        image.push(Math.abs(f - period * Math.round(f / period)));
      }
      return [Math.min(...image), Math.max(...image)];
    });
    let gap = Infinity;
    for (const [i, [a, b]] of ideal.entries()) {
      for (const [c, d] of ideal.slice(i + 1)) {
        gap = Math.min(gap, Math.max(c - b, a - d) - 2 * error * 200);
      }
    }
    const p = probe(bands, rate, error);
    assert.deepEqual(p.ideal, ideal);
    assert.equal(p.margin, gap);
    assert.equal(p.separates, gap > 0);
  }
});

test('independent nearest-multiple check at every endpoint and midpoint', t => {
  // Inputs below are integer hundredths of a hertz. The oracle operates in
  // 1/400 Hz, testing every possible endpoint and the gap between neighbors.
  const limit = 637;
  const rows = [];
  for (const s of [100, 101, 197, 250, 317]) {
    for (const y of [0, 1, 23, Math.floor(s / 2)]) {
      for (const e of [0, 1, 9, 57]) rows.push([s, y, e]);
    }
  }
  let count = 0;
  function check(caseRows) {
    const inputs = caseRows.map(([s, y, e]) => ({ rate: s / 100, peak: y / 100, error: e / 100 }));
    const { bands } = solve(inputs, limit / 100);
    let i = 0;
    for (let q = 0; q <= 4 * limit; ++q) {
      const expected = caseRows.every(([s, y, e]) => {
        const nearest = Math.round(q / (4 * s)) * (4 * s);
        return Math.abs(Math.abs(q - nearest) - 4 * y) <= 4 * e;
      });
      while (i < bands.length && 2 * bands[i][1] < q) ++i;
      const found = i < bands.length && 2 * bands[i][0] <= q;
      if (found !== expected) {
        assert.fail(JSON.stringify({ inputs, bands, frequencyHz: q / 400, expected }));
      }
      ++count;
    }
  }
  for (const [i, row] of rows.entries()) {
    check([row]);
    check([row, rows[(i * 17 + 29) % rows.length]]);
  }
  t.diagnostic(`${count} frequency-membership checks across ${rows.length * 2} observation sets`);
});
