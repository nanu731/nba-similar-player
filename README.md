# NBA Statistical Twins

Open [the explorer](index.html) in a browser, choose an NBA player, and select any of the five matches to see the eight stats side by side. “Find twins for” makes the comparison player the center of the next search. The page runs offline with no install, API key, or server.

“Surprise me” picks another eligible player. Its pixel basketball and brief sparkle respond to clicks or keyboard activation; reduced-motion settings skip the animation. The sparkle is a recolored sprite sheet from [pixelfx](https://github.com/patch-gg/pixelfx), `pickups/collect-burst` (42 frames, seven columns, 112 × 108 pixels per frame). Attribution is included in LICENSE; no pixelfx runtime is loaded by the site.

The snapshot covers 308 players who logged at least 750 minutes in the 2023–24 regular season. Each player has one profile, including all teams they played for. The exact nearest-neighbor search uses stocks (steals plus blocks) and personal fouls per 36 minutes alongside six other rates. It compares percentile ranks and returns the smallest weighted gaps. A score of 90 means a weighted average gap of 10 percentile points. It is a measure of resemblance, not a probability.

The [research and methods](research/stocks-model.md) explain the eight factors, how the weights were estimated, comparisons with alternative methods, and what the checks can establish. The project uses the typography, colors, and figure conventions of Narayan Lekhi’s sports analytics portfolio.

## File layout

Open `index.html` to use the site. The `assets/` folder holds the interface and ranking code, and `data/` holds the generated player snapshot. The data builder and research experiments live in `scripts/`, verification in `tests/`, and the written methods and reviews in `research/`. Run the commands below from the repository root.

## Reproduce the analysis

The browser snapshot is committed. To regenerate it, run `python3 scripts/build_model.py /tmp/nba-twins-cache` with Python 3 and internet access. The script downloads pinned game logs and caches them. Run `node tests/audit-model.cjs` with Node 22+ to verify every ranked pair and measure how often removing one feature changes the top five. The website itself has no runtime dependencies.

[Independent research and usability review](research/RESEARCH-REVIEW.md) includes the later-season comparison, model alternatives and first-time fan walkthroughs.
