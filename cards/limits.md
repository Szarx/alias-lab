# When to withhold a frequency claim

Check the scope limits before drawing a conclusion. Confirm that the source stayed stable, the sampling clocks were uniform at known rates and the tracked peak came from the same single real tone in every run.

This method takes the folded peak location as input. A short FFT, leakage, noise and clock drift can move an estimated peak. Supply a defensible error bound. Rate uncertainty, multiple tones, frequency sweeps, filtering that removes the tone and peaks matched by guesswork require a different model. The lab has no raw signal estimator.

At DC and half the sampling rate, a cosine with a quarter-turn phase can give only zeros. A missing peak is missing evidence. Do not enter an invented zero. Repeated measurements at a single rate may reduce uncertainty without resolving a mirror ambiguity.

For ordinary baseband acquisition with known upper frequency B, sample above 2B and use appropriate analog filtering. The small acquisition rates in the lab deliberately demonstrate ambiguity. The receipt lets a reviewer replay retrieval of these notes. Physical assumptions and observed readings require separate evidence.

Background: [Analog Devices on aliasing](https://www.analog.com/en/resources/glossary/aliasing.html) and [analog input filtering](https://www.analog.com/en/resources/faqs/faq_antialiasing_filter.html).
