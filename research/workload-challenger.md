# Should turnovers count toward offensive workload?

*Historical report for the separate-steals-and-blocks model. See the [current stocks model](stocks-model.md) for updated features, weights and results.*

**Keep the shooting-workload factor.** Adding turnovers gives a plausible measure of offensive involvement, but the difference in how well matches retain their other statistical similarities was small and sensitive to which players could be observed later.

We compared three rules on two seasons unused in the original fit, model choice, or replication. The shipped rule uses eight factors. The challenger replaces estimated shooting attempts per 36 minutes with estimated shooting attempts plus turnovers per 36, holding the other seven features and all eight weights fixed. The simple baseline gives equal weight to assists and rebounds. The challenger counts both offensive fouls and lost passes as workload and does not measure touches or official usage.

For each season, split the league calendar on the date of its median regular-season game. Rank players who played at least 375 minutes before the cutoff, with percentiles calculated in that early pool. Freeze each player's original top five. Use only subsequent games to calculate fresh rates and percentiles, requiring another 375 minutes. Compare early-picked peers to the anchor on **the seven unchanged traits**, weighting those traits equally. Lower average absolute percentile gaps mean more similar later production. This criterion measures persistence of descriptive profiles; it partly favors rules using those traits and does not supply independent playstyle labels. We separately inspect later turnover rate (per 36) and offensive share of total rebounds. The latter is a held-out component of an input count.

| Season, later period begins | Common anchors | Shipped gap | Challenger gap | Two-stat gap | Shipped five repeating in later top five |
|---|---:|---:|---:|---:|---:|
| 2017–18, Jan 11 | 271 | 20.324 | 20.251 | 23.213 | 0.90 |
| 2018–19, Jan 9 | 267 | 19.524 | 19.507 | 22.930 | 0.93 |

Each anchor receives equal weight. Keep the original five even when some peers are absent later, measuring only observed peers and never substituting others. All eligible anchors in both periods had an observable peer under all rules. In 2017–18, 1,194/1,355 shipped pairs, 1,197 challenger pairs and 1,168 baseline pairs remained measurable. In 2018–19 the counts were 1,192/1,335, 1,195 and 1,156. Among anchors with all five peers observable under **every** rule, the primary gaps favored the challenger in 2017–18 (20.051 vs 20.224, 66 anchors) but favored the original in 2018–19 (18.691 vs 18.808, 77 anchors).

The challenger reduced the later turnover gap in both samples (23.650 to 23.442 and 22.621 to 21.938). Offensive rebounding-share gaps barely moved (24.262 to 24.221 and 23.452 to 23.451). Among reserves who started under half their early appearances, the main gaps improved by 0.06 and 0.21 points (121 and 120 anchors); among starters, they improved by 0.08 and worsened by 0.14. This is a retrospective diagnostic, with some players present across both years. It does not establish that the original factor is universally optimal or that ranks predict future teammates' play.

Reproduce with `python3 scripts/workload-challenger.py /tmp` where the directory contains the three pinned game logs used by the builder. The experiment checks the source hashes and uses the shipped fixed weights learned from 2022–23.
