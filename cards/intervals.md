# A shared endpoint changes the verdict

Use closed error bands when the observed peak has bounded error. Respect the turning points in every folded projection. Rounding to a grid of guessed frequencies can erase a feasible answer.

For peak y, rate s and absolute error e, form [L, H] = [y − e, y + e] intersected with [0, s/2]. Around each multiple k·s take [k·s − H, k·s − L] and [k·s + L, k·s + H]. Clip to the admissible source range, merge touching pieces and intersect across observations. Retain singleton endpoints.

With a 25 Hz ceiling, readings of 3 Hz at 10 Hz and 5 Hz at 12 Hz, each accurate to ±0.5 Hz, yield [6.5, 7.5] and [16.5, 17.5] Hz. At a new rate of 13 Hz these project to [5.5, 6.5] and [3.5, 4.5] Hz. Another ±0.5 Hz of error admits a reading of 5 Hz from either band. At 16 Hz the allowed readings instead span [6, 8] and [0, 2] Hz.

For projection, test both endpoints and any enclosed multiple of the rate (minimum 0) or odd multiple of its half (maximum s/2). For example [6, 8] Hz at 13 Hz reaches 6.5 Hz inside the interval. An endpoint-only check misses it.
