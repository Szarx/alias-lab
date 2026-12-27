# Why a 17 Hz tone leaves a 3 Hz trace

To predict a mirror frequency, measure the distance from the true frequency to the nearest multiple of the sampling rate. Use the same units throughout.

At 10 samples per second, 17 Hz lies three hertz below 20. A 7 Hz tone lies three below 10. Both put a peak at 3 Hz. With unit amplitude and zero phase the two cosines even agree at every sample. Their phases differ by exactly n full turns at sample n.

For a real tone f and a positive sample rate s, take r = f mod s in [0, s). The folded frequency is min(r, s − r). Its range is [0, s/2]. At 12 samples per second the tones lie five hertz on opposite sides of 12. The same zero-phase readings arise by reflection, since cosine is even. With unknown phase the reflected tone can use the opposite phase.

A single trace licenses a statement about the observed peak. Keep the acquisition rate with that number. An agent reporting the original frequency also needs an admissible source range and enough independent constraints.

Reference: [NI, Acquiring an Analog Signal, equation 8](https://download.ni.com/evaluation/pxi/Acquiring_Analog_Signal.pdf#page=9).
