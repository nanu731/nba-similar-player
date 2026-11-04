# NBA statistical twins

For a selected player, compare eight regular-season rates against every other qualified player and return the five closest profiles. The question is who produced a similar statistical profile under their own team's conditions. A visually similar move, a defensive assignment or a projected career requires different evidence.

## Three precedents

| Method | What the authors compare | Decision for this project |
|---|---|---|
| Basketball Reference similarity scores | Aligns seasons by value and compares Win Shares across a career. [Original methodology](https://www.basketball-reference.com/about/similar.html) | Career production is a different target. Keep the idea of a bounded comparison score but compare same-season traits. |
| Scott Bruce's player-tracking comparisons | Reduces tracking data to four principal components and measures similarity in that space. [Author's paper](https://arxiv.org/abs/1511.04351) | Compare multivariate profiles. Keep eight named dimensions directly visible so a fan can explain each match. |
| Hu, Yang and Xue's Bayesian shot-selection comparisons | Estimates shot-location intensity surfaces and a player similarity matrix from spatial shot patterns. [Authors' paper](https://arxiv.org/abs/2006.07513) | Include shot preference independently of efficiency. Three-point share is a coarse observable proxy when full shot coordinates are unavailable. |

These works establish different comparison targets. None identifies a universally optimal set of eight statistics or publishes weights that solve our target. Our choices and empirical checks follow.

## Cohort and source

The [pinned box-score snapshot](https://github.com/NocturneBear/NBA-Data-2010-2024/tree/a5f108b5b1f08074d78b9e8e901926a9ce4c06c5) contains 1,230 distinct regular-season games per season used here. We combine all appearances by NBA person ID, including team changes. Team denotes the last team represented in a played game that season. We exclude DNPs, playoff and exhibition game IDs, and player seasons below 750 minutes. That threshold is a transparent sample-size choice. It leaves **308 players in 2023–24**. Prior seasons are used only for calibration and validation. Season rates use summed numerators and denominators, avoiding equal weighting of unequal appearances.

## Eight dimensions and learned weights

With M minutes played, FGA field-goal attempts, and FTA free-throw attempts, estimated shooting attempts S = FGA + 0.44 × FTA. True shooting uses this conventional approximation. Free-throw pressure is reported per 100 field-goal attempts. Definitions follow the [NBA statistics glossary](https://www.nba.com/stats/help/glossary).

| Dimension | Rate | Basketball interpretation | Split-half correlation | Distance weight |
|---|---|---|---:|---:|
| Shot workload | 36 × S / M | Offensive shooting responsibility | .969 | 14.42% |
| Playmaking | 36 × AST / M | Passing that directly produces baskets | .948 | 14.11% |
| Three-point tendency | 100 × 3PA / FGA | Perimeter shot preference | .975 | 14.51% |
| Free-throw pressure | 100 × FTA / FGA | Frequency of reaching the line relative to shot attempts | .837 | 12.46% |
| Scoring efficiency | 100 × PTS / (2 × S) | Points generated per estimated shooting attempt | .537 | 7.99% |
| Rebounding | 36 × REB / M | Work on the glass | .947 | 14.09% |
| Ball disruption | 36 × STL / M | Recorded takeaways | .662 | 9.85% |
| Shot blocking | 36 × BLK / M | Recorded shot rejections | .845 | 12.57% |

Split each player's 2022–23 appearances chronologically into odd and even games. Require 375 minutes in each half, rank each statistic separately in each half, and calculate the Pearson correlation between those ranks (Spearman correlation). For each feature use its positive correlation divided by the sum of all positive correlations. The training cohort has **312 players**. This makes weights reproducible and discounts noisier features without fitting many parameters. Repeatability and basketball importance are different properties. Shooting workload omits possessions used by turnovers and should not be read as official usage percentage.

## Neighbors and score

Map each season rate to a 0–100 percentile among qualified players. For ascending ranks starting at zero, percentile = 100 × average tied rank / (N − 1). Higher means more of that statistic. Compare directly by exact nearest-neighbor search. For each feature multiply the absolute percentile gap by its weight, sum the eight terms, then subtract the result from 100. A ten-point weighted gap gives 90. Identical profiles receive 100, including a player compared with himself. Exclude the selected player from the returned list. Resolve exact distance ties by NBA ID. Score all players at full precision before formatting for display.

K-means answers which broad group a profile belongs to. Restricting search to one cluster can hide a closer player across its boundary. Exact search across 307 alternatives needs neither preassigned clusters nor an approximate index. A weighted mean absolute gap has an additive explanation and limits the influence of a single noisy dimension compared with a squared-gap distance. An archetype here is an interpretation of an observed profile or neighborhood. No supervised role labels were used.

## Checks and limitations

We use the known identity of each player as a stability check. Build two independently ranked cohorts from alternating appearances and ask whether the player's second-half profile appears in the first half's top five candidate matches. This identity retrieval task differs from the website, which excludes self and seeks **other** players.

| Season and purpose | Eligible | Weighted absolute gaps, top 1 / top 5 | Equal absolute gaps, top 1 / top 5 | Weighted RMS gaps, top 1 / top 5 |
|---|---:|---:|---:|---:|
| 2023–24, development comparison | 306 | 180 / 264 | 155 / 245 | 141 / 231 |
| 2021–22, separate replication after metric selection | 319 | 172 / 264 | 158 / 234 | 149 / 235 |

Replication recovered 82.8% of identities in the top five. Random top-five retrieval would average 5/319 (1.6%). Comparing the two 2023–24 lists of **other** players directly, only **1.25 of five neighbors** recur on average. Small differences between nearby scores deserve caution. The replicated result concerns another season with overlapping players, and it supplies no independent scouting labels for twin quality.

Per-36 rates adjust playing time but retain pace, role and lineup effects. Rebounds and blocks partly overlap. The two defensive measures miss positioning, switches, deterrence and many possessions without a box-score event. Three-point share misses where twos were taken and who created the shot. Percentiles compress extremes and depend on the cohort. A high score is a descriptive index, not a calibrated probability, talent grade or scouting projection.

## Reproduction

Run `python3 scripts/build_model.py /tmp/nba-twin-cache` with Python 3.8 or newer to download the three pinned source CSVs, fit weights, run the checks and regenerate the offline browser snapshot. The builder and model use standard-library code. The source snapshot is distributed under the license below.

MIT License

Copyright (c) 2024 Vitalii Korolyk

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Independent basketball checks

Starting position was never a ranking input. For each player with ten or more starts and a unique most frequent starting position (guard, forward, center), compare the eligible members of their actual five with other players whose position is known. Average the proportions by anchor so that stars with five labeled neighbors have the same influence as players with fewer. Across 248 anchors and 1,022 labeled neighbor pairs, the same-position rate was 70.3%, versus 37.0% across the corresponding pools. This measures broad lineup roles and underrepresents reserves.

For a separate shooting-style check we used original shot coordinates from the portfolio’s [pinned 2023–24 spatial export](https://github.com/nanu731/portfolio/tree/fd4b6d6ebdd291722f5a8ba0cba211a9bb45e924/public/data/spatial-shot-selection/v4/seasons/2023-24/players). Among attempts within 16 feet, what share came from within four feet of the basket? Neither shot coordinates nor this distribution within short two-pointers was used to select the matches. Require at least 100 charted attempts inside 16 feet for both players. We evaluated the original five, without replacing any uncovered matches. Across 261 anchors and 1,200 measured neighbor pairs, that share differed by **12.1 percentage points**, versus **16.2** when compared with all covered opponents. Both means weight each anchor equally. Shot geography is one observable aspect of playstyle. This check does not establish agreement on off-ball movement, play calls, or defensive assignments. To reproduce, run `node scripts/check-shot-style.cjs PATH_TO_EXPORT/2023-24/players`.

The [weight sensitivity audit](../tests/audit-model.cjs) recomputes the full rankings after dropping each input. Depending on which stat is removed, 3.03 to 3.66 of the original five remain on average. Removing assists changes the nearest match for 53.9% of anchors. For 306 players who logged 375 minutes in each alternating sample, the page also gives the number of other-player matches repeated across the two samples. Two players did not meet both minimums.

## Basketball position check

Each qualifying player's most common listed starting position supplies a coarse role label, with at least ten starts and a unique leading position required. Starting position is withheld from the model. We preselected an equal-weight two-stat baseline (assists and rebounds per 36) for its natural distinction between guards and bigs. For both rules, rank the full pool first, discard unlabeled neighbors only when measuring agreement, then average the same-position fraction equally across anchors. The pool comparator uses all labeled opponents of each anchor. The 248 labeled anchors cover 80.5% of the 308-player cohort. Coverage favors starters. Position agreement cannot validate two players' actual film-level similarity.

| Starting role | Anchors | Eight traits | Assists and rebounds | Entire labeled pool | Labeled pairs, eight traits / two traits |
|---|---:|---:|---:|---:|---:|
| Guard | 97 | 76.2% | 72.1% | 38.9% | 411 / 414 |
| Forward | 108 | 66.4% | 62.9% | 43.3% | 445 / 419 |
| Center | 43 | 66.7% | 67.7% | 17.0% | 166 / 167 |
| All | 248 | 70.3% | 67.3% | 37.0% | 1,022 / 1,000 |

The eight-trait model gains about three percentage points overall on this coarse measure. The simple two-trait baseline does slightly better for centers. Of 1,240 possible directed neighbor pairs, labels were available for 82.4% under the full model and 80.6% under the baseline. The comparison is descriptive, with different neighbors and some shared players.

## Uncertainty for each pair

For each of 200 resampled seasons (seed 202324), independently draw each qualified player's original number of appearances with replacement. Keep the eight statistics from each game together. Recompute rates, league percentile ranks and each player's top five with the original 2022–23 weights. The number beside a pairing counts how many resampled lists still contained that player. The eligible cohort stays fixed, so this measures sensitivity to the mix of games within that season, conditional on qualification. It does not capture new teams, new roles, shared game-level shocks or whether a scout would endorse the comparison. A result near 100 of 200 has about 3.5 percentage points of Monte Carlo standard error. The separate alternating-game check counts overlap between two half-season lists, a different statistic.

To separate broad positions from finer shot-location tendencies, repeat the shot test only for matches sharing the anchor’s known starting position and compare with other covered members of that same position. Across 210 anchors and 617 measured neighbor pairs, the average gap in rim share was **11.36 percentage points for twins versus 14.22 for same-position peers**. The model was held fixed. The coverage, weighting, distance cutoffs and original shortlist rules are identical to the pooled check. This is an observational comparison on covered players, not a human scouting assessment.

## Second research panel: model selection and uncertainty

We kept the eight-stat ranking. The [matched shot comparison](geo-validation.md) tests the same players under three rules. Eight traits beat the assists-and-rebounds rule on average for same-position finishing style, but equal and reliability weights gave very similar results. We retain reliability weighting for its distinct, replicated identity-repeatability result. The claim does not extend to optimal weighting for visual playstyle.

The [chronological workload experiment](workload-challenger.md) tested a turnover-inclusive alternative, starter/reserve slices and missing-peer sensitivity in two earlier seasons. The gain was small and inconsistent. A turnover and a shooting attempt remain distinct actions in the published interpretation.

The original top-five bootstrap now also counts outright first places. For the median anchor the original first choice won 57 of 200 resamples; 251 of 308 original first choices won fewer than half. The displayed full-season order remains deterministic. The head-to-head panel gives both counts and the ranking shows the margin between the two highest scores. Resampling describes uncertainty conditional on this roster, season and game-sampling procedure.

The [next-season shot-location check](future-shot-check.md) follows the frozen shortlists into 2024–25 and gives guard, forward and center results. The [independent research-panel record](RESEARCH-REVIEW.md) includes the graders’ original concerns, revisions, and approval scope.
