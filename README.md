# Alias Lab

**[Launch the interactive lab ↗](https://szarx.github.io/alias-lab/)** · [Classroom exercises](LESSON.md) · [Verified retrieval log](evidence/replay.txt)

**Which measurement should an agent ask for next?** A peak at 3 Hz from a 10 Hz clock and another at 5 Hz from a 12 Hz clock leave two possible source tones below 25 Hz. A reviewer can explore the ambiguity in a browser, retrieve the reasoning from a pinned Knolo pack and independently recompute the answer.

**Try it offline** · [Download the project](https://github.com/Szarx/alias-lab/archive/refs/heads/main.zip), unzip and open `docs/index.html`. No server, packages or data uploads. English and 中文.

## A one-minute experiment

1. Switch the plot from 10 to 12 to 13 Hz. The 7 and 17 Hz cosines coincide at every sample for the first two rates. At 13 Hz their peaks split to 6 and 4 Hz.
2. Choose **With error**. At ±0.5 Hz the admissible sources are [6.5, 7.5] and [16.5, 17.5] Hz. A new 5 Hz reading at 13 Hz can still come from either.
3. Choose **Try 16 Hz**. The possible readings are now [6, 8] and [0, 2] Hz. Enter 1 Hz. Only the upper source band remains.

## A local answer with evidence

Use Node.js 22.13+ and npm. After installation these commands use local files and a temporary stdio MCP process.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node replay.mjs answer
npm test
npm run replay
```

- **Answer** reads [case.json](case.json). Pass a different JSON file as the last argument for your own observations. JSON on stdout contains each intersection, the trial, a recommendation when separation is possible, and five method citations. Each citation links the exact MCP object to its bundle and the CLI's verified answer fragment. MCP diagnostics go to stderr. Verification failure stops the report.
- **Test** runs the [numerical tests](test/math.test.mjs), mounts the saved image, searches and fetches each card over MCP, compares content to source and checks the saved receipts, citations and transcript with CLI 6.2.11. For math only, run `node --test test/math.test.mjs` without installing anything.
- **Replay** uses Box 0.1.2 to rebuild the files-only image, checks both pins, mounts it with MCP 0.2.4, runs fresh searches and uses `knolo receipt export`, `verify` and `cite` on each. Receipt IDs, times and bundle hashes can change. The saved evidence stays intact. Only maintainers changing the cards need `npm run record`, which replaces the evidence.

### Pinned [V5 image](evidence/files.v5)

```text
sha256     e7432a8d978e9c6f42d91a9acd0e29dd679293a577a06cda387c4ad186b4493b
stateRoot  sha256-dd2b5f9fc14ab0d10ee48fc26719ee30591b8eb120b5a21381d0122199d8dc3d
```

With the pinned mount, use these quoted searches. Each should return exactly one card. See the [upstream mount guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) and [receipt workflow](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md).

| Query | Reason to retrieve it | Receipt |
|---|---|---|
| `"mirror frequency"` | [Predict the observed peak](cards/folding.md) | [bundle](evidence/folding.bundle.json) |
| `"joint candidates"` | [Enumerate all feasible sources](cards/candidates.md) | [bundle](evidence/candidates.bundle.json) |
| `"error bands"` | [Keep shared endpoints](cards/intervals.md) | [bundle](evidence/intervals.bundle.json) |
| `"probe cadence"` | [Design a follow-up measurement](cards/cadence.md) | [bundle](evidence/cadence.bundle.json) |
| `"scope limits"` | [Recognize an unsupported inference](cards/limits.md) | [bundle](evidence/limits.bundle.json) |

## What the result means

Receipts verify retrieval integrity. The [solver](docs/alias.js) computes the conclusions separately. It assumes a single stationary real tone, exact uniform sample rates and bounded absolute peak errors. It accepts up to eight observations, rates from 1 to 500 Hz, a positive ceiling up to 500 Hz and inputs with at most two decimals. Closed interval endpoints use 1/200 Hz units so half-rate boundaries remain exact. A separate nearest-multiple oracle checks 407,840 memberships across 160 observation sets.

The recommendation maximizes the worst pairwise gap after both error allowances, over integer rates 8–24 Hz. Ideal DC and Nyquist contact are excluded because a tone can vanish at some phases. A recommendation distinguishes regions only. Raw time-series estimation, multiple tones and clock drift need a different model.

## Provenance

[Apache-2.0](LICENSE) · Original synthetic examples, text and implementation produced by OpenAI Codex (AI) for Szarx for [Knolo Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). Only the five cards enter the image. External references are links. No private documents, chat logs or measured user data are included.
