/* Alias Lab. Closed intervals use 1/200 Hz ticks. All user inputs are in Hz. */
(function (root) {
  'use strict';
  const scale = 200;
  const hz = t => t / scale;
  const fmt = t => String(hz(t));
  function ticks(value, min = 0, max = 500) {
    const str = String(value).trim();
    if (!/^(?:\d{1,4}(?:\.\d{1,2})?|\.\d{1,2})$/.test(str) ||
        Number(str) < min || Number(str) > max) {
      throw new RangeError('Use ' + min + '–' + max + ' Hz, at most two decimal places.');
    }
    const [a, b = ''] = str.split('.');
    return 2 * (Number(a) * 100 + Number(b.padEnd(2, '0')));
  }
  function fold(f, rate) {
    const r = f % rate;
    return Math.min(r, rate - r);
  }
  function merge(sorted) {
    const out = [];
    for (const [l, r] of sorted) {
      if (l > r) continue;
      const last = out[out.length - 1];
      if (last && l <= last[1]) last[1] = Math.max(r, last[1]);
      else out.push([l, r]);
    }
    return out;
  }
  function inverse(rate, peak, err, limit) {
    const low = Math.max(0, peak - err);
    const high = Math.min(rate / 2, peak + err);
    const bands = [];
    for (let x = 0; x - high <= limit; x += rate) {
      bands.push([Math.max(0, x - high), Math.min(limit, x - low)]);
      bands.push([x + low, Math.min(limit, x + high)]);
    }
    return merge(bands);
  }
  function intersect(a, b) {
    const out = [];
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      const lo = Math.max(a[i][0], b[j][0]);
      const hi = Math.min(a[i][1], b[j][1]);
      if (lo <= hi) out.push([lo, hi]);
      if (a[i][1] < b[j][1]) ++i;
      else ++j;
    }
    return out;
  }
  function solve(rows, maxHz = 25) {
    if (!Array.isArray(rows) || !rows.length || rows.length > 8)
      throw new RangeError('Enter 1–8 observations.');
    const limit = ticks(maxHz, 0.01);
    let bands = [[0, limit]];
    const steps = rows.map(({rate, peak, error = 0}, i) => {
      const s = ticks(rate, 1), y = ticks(peak), e = ticks(error);
      if (y > s / 2) throw new RangeError('Row ' + (i + 1) + ' exceeds ' + fmt(s / 2) + ' Hz (Nyquist).');
      const possible = inverse(s, y, e, limit);
      bands = intersect(bands, possible);
      return {rate:s, peak:y, error:e, possible, bands};
    });
    return {bands, steps, limit};
  }
  function project([a,b], s) {
    // The triangle wave can turn inside the band, even at a single boundary.
    const x = fold(a,s), y = fold(b,s);
    const dc = Math.ceil(a/s)*s <= b;
    const nyquist = Math.ceil((a-s/2)/s)*s + s/2 <= b;
    return [dc ? 0 : Math.min(x,y), nyquist ? s/2 : Math.max(x,y)];
  }
  function probe(bands, rateHz, errorHz = 0) {
    const s = ticks(rateHz,1), e = ticks(errorHz);
    const ideal = bands.map(b => project(b, s));
    const edge = ideal.some(([l,r]) => l === 0 || r === s/2);
    const predictions = ideal.map(([l,r]) => [Math.max(0,l-e), Math.min(s/2,r+e)]);
    // In midpoint order, max(lo2-hi1, lo1-hi2) is always lo2-hi1.
    const ordered = ideal.slice().sort(([a,b],[c,d]) => (a+b) - (c+d));
    let right = -Infinity, gap = Infinity;
    for (const [l,r] of ordered) {
      gap = Math.min(gap, l - right - 2*e);
      right = Math.max(right, r);
    }
    return {rate:s, error:e, ideal, predictions, edge, margin:ordered.length > 1 ? gap : null,
            separates:ordered.length > 1 && gap > 0};
  }
  function recommend(bands, errorHz = 0) {
    if (bands.length < 2) return null;
    let best = null;
    for (let s = 8; s <= 24; ++s) {
      const p = probe(bands, s, errorHz);
      if (p.edge) continue;
      if (!best || p.margin > best.margin) best = p;
    }
    return best;
  }
  root.AliasLab = Object.freeze({ticks, hz, fmt, solve, probe, recommend, fold, project});
})(globalThis);
