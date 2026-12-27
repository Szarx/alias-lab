import './docs/alias.js';
const { solve, probe, recommend, hz } = globalThis.AliasLab;
const ranges = bands => bands.map(pair => pair.map(hz));

function prediction(p) {
  if (!p) return null;
  return {
    rate: hz(p.rate), error: hz(p.error), predictedReadings: ranges(p.predictions),
    margin: p.margin === null ? null : hz(p.margin),
    touchesDCOrNyquist: p.edge, separatesRegions: p.separates,
  };
}

// The numeric result is an independent calculation. Only the method cites sources.
export function answer(input, citations) {
  const { observations, ceiling, trialRate, nextError } = input;
  if ([ceiling, trialRate, nextError].some(x => x == null))
    throw new TypeError('Provide ceiling, trialRate and nextError in Hz');
  const { steps, bands, limit } = solve(observations, ceiling);
  const trial = probe(bands, trialRate, nextError);
  const best = recommend(bands, nextError);
  const outcome = !bands.length ? 'inconsistent' :
    bands.length > 1 ? 'multiple-regions' :
    bands[0][0] === bands[0][1] ? 'single-frequency' : 'one-band';
  return {
    unit: 'Hz',
    scope: 'One stable real tone, known uniform clocks, absolute peak errors.',
    evidenceScope: 'Receipts cover method retrieval only. Inputs and calculations are separate.',
    ceiling: hz(limit),
    calculation: {
      outcome,
      observations: steps.map(s => ({
        rate: hz(s.rate), peak: hz(s.peak), error: hz(s.error), surviving: ranges(s.bands),
      })),
      trial: bands.length ? prediction(trial) : null,
      search: 'Integer rates 8 through 24, excluding ideal DC or Nyquist contact.',
      recommended: best?.separates ? prediction(best) : null,
    },
    method: {
      fold: citations.folding,
      intersect: citations.candidates,
      projectClosedIntervals: citations.intervals,
      chooseRate: citations.cadence,
      limitations: citations.limits,
    },
  };
}
