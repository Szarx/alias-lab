# Alias Lab · Can one more measurement identify the tone?

Undergraduate signals lab · Suggested time 20 minutes · This activity has not yet been classroom-tested.

Work in pairs. Predict on paper, then check in [Alias Lab](docs/index.html). Submit your calculations and one sentence explaining which frequency claim the data support.

Assume one real cosine with fixed frequency *f* in [0, 25] Hz and uniform sampling at *s* samples/s. The ideal folded peak is the distance from *f* to the nearest integer multiple of *s*. The reported peak can differ from it by at most *e* Hz, including equality.

## 1. Which tones fit both runs?

Enter peaks of 3 Hz at 10 samples/s and 5 Hz at 12 samples/s. Set both errors to zero. List every possible frequency for each run, then find the intersection. Why would collecting more samples at 10 samples/s still leave ambiguity?

*Hint.* Try each multiple of *s* plus or minus the peak. Include the first multiple above the ceiling.

<details>
<summary>Check the candidates and the sample sequence</summary>

The first run allows 3, 7, 13, 17 and 23 Hz. The second allows 5, 7, 17 and 19 Hz. Both **7 and 17 Hz** survive.

With equal starting phases, their angles at sample *n* differ by 2π × (17 − 7) × *n* / 10 = 2π*n*. Every sample agrees.

</details>

## 2. Does the faster rate win?

Compare trial rates of 24 and 13 samples/s with zero error. Which distinguishes the candidates? Add a 4 Hz reading at 13 samples/s. Record the result, then raise only the source ceiling to 43 Hz. Does your conclusion survive?

*Hint.* Try reflecting a candidate about 30 Hz. Both original rates divide 60.

<details>
<summary>Check the rate choice and the counterexample</summary>

At 24 samples/s both tones fold to 7 Hz. At 13 samples/s they fold to 6 and 4 Hz respectively. The 4 Hz reading selects **17 Hz** under the original ceiling.

With the higher ceiling, **43 Hz** also fits. Its distances to 40, 48 and 39 Hz are 3, 5 and 4 Hz respectively. A claim of uniqueness depends on independent evidence for the ceiling.

</details>

## 3. Can both bands produce the same reading?

Return to the first two runs and a 25 Hz ceiling. Set both past errors to 0.4 Hz and the next error to 0.6 Hz. Compare 13 and 16 samples/s. Which guarantees a choice between the surviving source bands? Test your reasoning by adding a 5 Hz reading at 13 samples/s.

*Hint.* First fold each source band. Then widen each prediction by the next error and clip it to [0, *s*/2]. Keep shared endpoints.

<details>
<summary>Check the predicted readings and the boundary case</summary>

The source bands are [6.6, 7.4] and [16.6, 17.4] Hz.

| Rate (samples/s) | Ideal peaks (Hz) | Possible readings (Hz) |
| --- | --- | --- |
| 13 | [5.6, 6.4] and [3.6, 4.4] | [5, 6.5] and [3, 5] |
| 16 | [6.6, 7.4] and [0.6, 1.4] | [6, 8] and [0, 2] |

At 13 samples/s the reading 5 Hz leaves **7.4 and 17.4 Hz**. Their ideal peaks of 5.6 and 4.4 Hz are each exactly 0.6 Hz from the reading. At **16 samples/s** a 4 Hz gap separates the reading intervals. A reading of 1 Hz still allows the entire upper source band.

</details>

## Instructor check

Award one point per item, two per question.

1. Complete intersection and a sample-by-sample argument.
2. Correct rate comparison and a numerical counterexample under the higher ceiling.
3. Correct prediction intervals and both surviving endpoints.

Ask what could invalidate the analysis. Drift or peaks from different tones break the shared-frequency assumption. Students using real traces must justify their peak error bounds separately.
