# Draft review record

*Historical report for the separate-steals-and-blocks model. See the [current stocks model](stocks-model.md) for updated features, weights and results.*

Ten independent AI reviewers participated. The technical panel inspected the model, design and evidence. The separate fan panel began with fresh contexts and evaluated the site from the perspective of regular basketball viewers. All five fans inspected rendered screens; two additionally exercised the player picker and comparison flow. Scores are subjective agent assessments, not human-user research or model accuracy. Panels used equal weights across their categories. The same reviewers returned after revisions.

## Technical panel

| Reviewer | First overall | Final complexity fit | Method | UI/UX | Final overall |
|---|---:|---:|---:|---:|---:|
| 1 | 87.3 | 97 | 94 | 95 | 95.3 |
| 2 | 83.0 | 97 | 93 | 94 | 94.7 |
| 3 | 87.7 | 96 | 95 | 94 | 95.0 |
| 4 | 90.0 | 97 | 95 | 95 | 95.7 |
| 5 | 91.0 | 98 | 95 | 95 | 96.0 |

Mean from component scores: **87.8 → 95.3/100**. The panel questioned whether retrieving a player's own identity validated other-player comparisons, and asked whether the model added information beyond position. The revised methodology includes two-stat and same-position benchmarks, independent shot coordinates, and 200 game-resampling trials for every shown pair. The site now surfaces stability, plots actual scores on the court, keeps near-tied scores rounded consistently and shows the metric with the largest score deduction. The remaining research gap is independent human assessment of film-level playstyle.

## Fan panel

| Reviewer | First overall | Understanding | Ease of use | Visual UX | Simplicity | Final overall |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 84.5 | 96 | 98 | 93 | 97 | 96.0 |
| 2 | 88.0 | 96 | 95 | 90 | 95 | 94.0 |
| 3 | 87.0 | 96 | 95 | 92 | 93 | 94.0 |
| 4 | 88.5 | 98 | 98 | 94 | 98 | 97.0 |
| 5 | 90.0 | 97 | 98 | 95 | 95 | 96.3 |

Mean from component scores: **87.6 → 95.45/100**. Fans could identify Curry's top match but wanted a basketball reason before opening the comparison. The first result now gives a concrete shared stat. The ranked names invite a tap, the map explains its scale, and the head-to-head identifies each player beside their number. Fans can step to the next match or return to all five. Following the scored round, units were moved to mobile row headings to address the panel's final complaint about wrapping; no additional score is claimed for that change.
