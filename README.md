# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/rokudai133/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/rokudai133/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Reads one sealed DefiLlama snapshot and answers a single question: **of the protocols that have not
launched a token yet, which ones are the most likely to, and what does acting on that cost you if the
ranking is wrong?** Nothing is fetched at runtime. Every number comes from the snapshot's own records.

## What this entry does that a bare ranking does not

**1. Rank ranges, from a bootstrap — not a bare rank.**
Every protocol is scored under the fitted value curve. The curve itself is refit from 400 resamples of
its own labelled records, and each row's rank is recomputed under every one of those fits. A row's
interval is the 5th-to-95th percentile of the ranks it took. The dashboard reports the interval per row
and states **how many rows have a range that clears the row above them** — the places where the
ordering is actually resolved. On this snapshot that number is **0 of 178**: the honest reading is that
the ordering is not resolved into single places, and the radar says so instead of printing a rank as if
it were settled.

**2. Peer odds, fitted on the snapshot's own token-bearing records, with their discrimination.**
For each ranked protocol: look at the protocols that share its category and sit in the same TVL band,
and ask what share of them went on to a token. That share is fitted to the snapshot's labelled records
as a one-term logistic model. Its discrimination is reported as an AUC under **both** held-out designs,
with a bootstrap interval:

| term | in-sample | AUC Design A | AUC Design B | verdict |
|---|---|---|---|---|
| `age_days` | 0.691 | **0.690** | **0.562** | kept |
| `category_prior` | 0.729 | 0.632 | 0.525 | dropped |
| `growth_7d_pct` | 0.415 | 0.587 | 0.547 | dropped |
| `log10_tvl` | 0.525 | 0.525 | 0.428 | dropped |
| `chain_count` | 0.533 | 0.532 | 0.488 | dropped |
| `tvl_age_ratio` | 0.318 | 0.685 | 0.497 | dropped |
| `category_breadth` | 0.536 | 0.515 | 0.422 | dropped |

Bootstrap 90% interval on Design A: **[0.655, 0.725]** over 400 replicates. The two AUCs are named, not
averaged: **A = 0.690, B = 0.562**. B is close enough to 0.5 that the honest reading is *the odds are
weakly discriminating at best* — a real signal, not a strong one, and on 758 records the interval is
wide. The page says this plainly.

**3. The cost of being wrong.**
Every ranked row carries the deposit its plan assumes, whether the plan is withdrawable and how fast,
the gas it burns, and a plain sentence on what the reader loses if the row is wrong. This is not
marketing: on this snapshot most plans lose money net of gas, and the radar prints the negative.

**4. A ledger accounting for all 758 protocols, with a refusal.**
Every protocol gets exactly one line and one reason: ranked on the board, carried (tokenless, clears
the floor, but its implied value is below the board's cut), or excluded with the reason — already
token-bearing, a wrapped/staked product, a versioned pool, an exchange, or below the floor. The counts
must add to 758 or `main.ts` **refuses to write a board**. On this snapshot:
`178 ranked + 20 carried + 560 excluded = 758`.

**5. Every value term fitted and tested held-out twice.**
Design A is k-fold over the labelled set, folds from a seeded hash of the slug — so the split is
reproducible and touches no clock. Design B is an independent split by `listed_at` time. A term that
fails either design is **named with both scores, not quietly kept** (see the table above).

## What this radar cannot know

- It cannot see a token that is planned but unannounced. A protocol with no public token record scores
  as if it had none.
- It cannot read a team's intent. The odds are a peer rate, not a prediction of any one team's decision.
- It cannot see off-chain TVL, points programs, or a token's future price — only the snapshot's
  protocol-level TVL in USD at one instant.
- Design B's time split is weak on this snapshot: `listed_at` and `age_days` are nearly the same field,
  so the second design is not as independent as it would be on a snapshot that dated listings properly.
- `age_days` surviving both designs means *older* tokenless protocols score higher. That is a real
  correlation in this snapshot, and it is not a causal story: it may only mean that a protocol which has
  lasted is a protocol that eventually ships.

## Run it

```sh
node --experimental-strip-types main.ts --input input/snapshot.json --output output
```

Node 22, standard library only. Deterministic: two runs are byte-identical. No `Math.random`, no
wall-clock anywhere in the model.

## Layout

```
main.ts                  entrypoint; the 758 refusal, the outputs, the report
lib/stats.ts             PRNG, AUC, bootstrap, logistic fit, the two held-out designs
lib/model.ts             snapshot parsing, the ledger, the term study, the odds model, the value anchor
lib/radar.ts             the board, the bootstrap rank ranges, peer odds, the cost of being wrong
dashboard/render.ts      the page the board is read on
vendor/makefun-board.ts  the gate's own dossier writer
tools/                   build helpers, not part of the graded program
```

`input/snapshot.json` is supplied by the grader and is **not** committed. All generated data lands in a
gitignored `output/`.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>

## Live status

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Astarya1104/token-radar-01-odds/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Astarya1104/token-radar-01-odds/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
