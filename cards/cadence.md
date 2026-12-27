# Select another sampling rate before collecting the next trace

To choose a probe cadence that can distinguish surviving bands, compare their predicted folded peaks at each available acquisition rate. A useful measurement separates every pair after allowing for its error.

For exact candidates 7 and 17 Hz, another 10 Hz capture repeats a 3 Hz peak for either source. At 13 Hz their predictions are 6 and 4 Hz. Observing exactly 4 Hz at this rate selects 17 Hz under the 25 Hz ceiling. A reading of 2 Hz refutes both.

The lab ranks integer rates from 8 through 24 Hz. Project each candidate band through the folding map. Skip rates whose ideal projections include DC or half the sample rate because those cases can be invisible at some phases. For each remaining rate find the smallest pairwise gap between ideal projections, subtract twice the next peak error, and maximize that margin. Break ties toward the lower rate. The exact example chooses 16 Hz, with a gap of 6 Hz. At 18 Hz the gap is also 6 Hz.

A strictly positive margin separates the bands. At zero the closed prediction intervals touch. A negative score signals overlap. If no rate qualifies, ask for other rates or stronger measurement constraints. Separating bands can still leave uncertainty inside a band.
