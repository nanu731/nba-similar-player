# Do eight statistics improve shot-style comparisons?

*Historical report for the separate-steals-and-blocks model. See the [current stocks model](stocks-model.md) for updated features, weights and results.*

We checked three ways to select the five closest players. All three used the same 308 eligible players, percentile scaling, absolute differences and NBA ID tiebreak. One used the eight published reliability weights, one gave all eight statistics equal weight, and one gave assists and rebounds per 36 minutes half the weight each. All weights were fixed before this comparison. The outcome was the difference in the share of shots from inside 16 feet that came from inside four feet. Smaller differences mean more similar short-range shot selection. This outcome was already used for evaluation in an earlier draft; it was never used as an input to the rankings.

| Comparison pool | Common anchors | Reliability-weighted eight | Equal-weight eight | Assists and rebounds | All covered opponents |
|---|---:|---:|---:|---:|---:|
| All positions | 261 | 12.124 | 12.243 | 13.335 | 16.182 |
| Same starting position | 182 | 11.728 | 11.700 | 14.024 | 14.229 |

Each cell is the mean absolute rim-share gap in percentage points. Fix each method’s original five before checking shot coverage or position. Require 100 charted attempts inside 16 feet for both players and, in the second row, the same known starting position. Use only anchors with at least one covered match under **each** rule. Average the available gaps within each shortlist, then give each retained anchor equal influence. The pool reference uses every covered opponent for the same anchor and position rule. The matched sample aligns anchors; each method can return different opponents and different numbers of observed pairs.

| Pool | Covered directed pairs, weighted / equal / two-stat | Weighted minus equal gap | Weighted wins / ties / losses | Weighted minus two-stat gap | Weighted wins / ties / losses |
|---|---|---:|---|---:|---|
| All positions | 1,200 / 1,197 / 1,118 | −0.119 | 83 / 94 / 84 | −1.211 | 142 / 0 / 119 |
| Same position | 562 / 544 / 531 | +0.028 | 50 / 83 / 49 | −2.296 | 110 / 0 / 72 |

A win means the reliability-weighted rule produced the smaller mean gap for one anchor. These are descriptive paired counts. Players recur in multiple lists, so the counts do not supply independent trials for a significance test. Before intersecting the method-specific samples, position and shot coverage supported 210 anchors under the weighted model, 207 under equal weighting and 194 under the two-stat method. The earlier weighted-only result used all 210. Reserves with few starts, players outside the charted sample, and players without a covered same-position neighbor are underrepresented here.

Both eight-trait rules found more similar finishing locations on average than assists and rebounds alone. The weighted and unweighted eight-trait results were close, and their ordering reversed within position. This check supports the breadth of the profile on one shooting tendency. It gives no clear reason to prefer reliability weighting specifically for that tendency. Identity recovery, pair stability, and broader playstyle judgments are separate outcomes.

To reproduce, run `node scripts/check-shot-style.cjs PATH_TO_EXPORT/2023-24/players` with the [pinned shot-coordinate export](https://github.com/nanu731/portfolio/tree/fd4b6d6ebdd291722f5a8ba0cba211a9bb45e924/public/data/spatial-shot-selection/v4/seasons/2023-24/players). The distance from the basket in feet is computed with `Math.hypot(x_ft, y_ft)` from observed coordinates. Games resampled for other project checks do not enter this evaluation.
