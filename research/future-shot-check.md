# Do 2023–24 twins still take similar shots in 2024–25?

*Historical report for the separate-steals-and-blocks model. See the [current stocks model](stocks-model.md) for updated features, weights and results.*

Freeze the 2023–24 player profiles, weights, position labels and five matches per player. Compare next season’s shot locations using the [pinned 2024–25 export](https://github.com/nanu731/portfolio/tree/7754925f060bc6f810e9f947a6f4c2835c7e9943/public/data/spatial-shot-selection/v4/seasons/2024-25/players). There is no game overlap between the ranking inputs and the outcomes. No 2024–25 box scores are needed for this prospective comparison. This tests persistence of the old pairings through real changes in team, minutes and role. It does not retrain the system on the new season.

The outcome is the percentage of shots from inside 16 feet taken within four feet of the basket. Require 100 charted attempts inside 16 feet for both members, use original shot coordinates, and take the absolute percentage-point gap. For each rule, evaluate its original five across the entire cohort. Discard an uncovered player rather than promoting sixth place. Compute each anchor’s mean among eligible neighbors, then average equally across anchors for which every rule returned a measured opponent. For position-controlled rows, retain only opponents who shared the anchor’s 2023–24 position. Position was not a model input.

| Comparison | Common anchors | Weighted eight | Equal eight | Assists + rebounds | Covered peer pool |
|---|---:|---:|---:|---:|---:|
| All positions | 225 | 13.230 | 13.138 | 14.034 | 16.479 |
| Same position | 157 | 13.450 | 13.183 | 14.786 | 14.974 |
| Guards, same position | 65 | 13.093 | 12.716 | 13.209 | 13.731 |
| Forwards, same position | 66 | 13.569 | 13.478 | 15.794 | 15.731 |
| Centers, same position | 26 | 14.041 | 13.602 | 16.174 | 16.160 |

Smaller gaps indicate more similar shooting locations. Within position, learned weights beat the two-stat rule by 1.336 points on average (84 anchors smaller, one tied, 72 larger). The effect was small for guards. Equal weights had a 0.267-point advantage over learned weights (weighted smaller on 42 anchors, tied on 71 and larger on 44). The eight-feature profile carried some information across seasons about where short shots came from, even among players at the same position. This criterion provides no advantage for the learned weights, which were chosen for repeatability.

Of 308 original players, 226 had the required future shooting sample. The same-position evaluation retained 451, 439 and 413 pairs for the weighted, equal and two-stat rules respectively across its 157 common anchors. The remaining sample favors players who stayed in the league and took enough shots. Anchors share opponents, and differences between methods are descriptive. One shooting tendency cannot measure defensive or overall playstyle resemblance.

To reproduce, run `node scripts/check-shot-style.cjs PATH_TO_EXPORT/2024-25/players`. Supply a final argument of `G`, `F` or `C` for the role-specific rows. The reference portfolio directory has Git tree ID `f20ef903d3fbeddecb42aaf618e114bd7b8c238d`.
