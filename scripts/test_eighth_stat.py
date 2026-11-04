"""Compare candidate eighth factors using the pinned logs and the model's split-half test."""

import csv
import hashlib
import sys
from collections import defaultdict
from pathlib import Path

from build_model import CSV_HASHES, normalize, corr, retrieval

fields = "fieldGoalsAttempted freeThrowsAttempted assists threePointersAttempted points reboundsTotal steals blocks reboundsOffensive turnovers foulsPersonal".split()


def rates(games):
    minutes, fg, ft, ast, three, pts, reb, stl, blk, orb, tov, pf = map(
        sum, zip(*(g[1] for g in games))
    )
    if minutes < 375 or not fg or not reb:
        return None
    shots = fg + 0.44 * ft
    return [
        36 * shots / minutes,
        36 * ast / minutes,
        100 * three / fg,
        100 * ft / fg,
        50 * pts / shots,
        36 * reb / minutes,
        36 * (stl + blk) / minutes,
        100 * orb / reb,
        100 * tov / (shots + tov),
        36 * pf / minutes,
    ]


def main(cache):
    seasons = {s: defaultdict(list) for s in ("2022-23", "2021-22")}
    for n, h in enumerate(CSV_HASHES, 1):
        path = cache / f"twin-games-{n}.csv"
        if hashlib.sha256(path.read_bytes()).hexdigest() != h:
            raise ValueError(path)
        with path.open() as file:
            for r in csv.DictReader(file):
                if (
                    r["season_year"] not in seasons
                    or not r["minutes"]
                    or not r["gameId"].zfill(10).startswith("002")
                ):
                    continue
                m, s = map(float, r["minutes"].split(":"))
                if m + s / 60 > 0:
                    seasons[r["season_year"]][r["personId"]].append(
                        (r["game_date"], [m + s / 60] + [int(r[k]) for k in fields])
                    )
    for season, roster in seasons.items():
        halves = [
            (rates(g[::2]), rates(g[1::2]))
            for games in roster.values()
            if len(g := sorted(games)) >= 2
        ]
        left, right = zip(*[(a, b) for a, b in halves if a and b])
        a, b = normalize(left), normalize(right)
        if season == "2022-23":
            reliability = [max(0, corr(x, y)) for x, y in zip(zip(*a), zip(*b))]
        for key, extra in [
            ("Seven stats", []),
            ("Offensive share of rebounds", [7]),
            ("Turnover percentage", [8]),
            ("Personal fouls per 36", [9]),
        ]:
            ids = list(range(7)) + extra
            weights = [reliability[i] / sum(reliability[j] for j in ids) for i in ids]
            result = retrieval(
                [[p[i] for i in ids] for p in a],
                [[p[i] for i in ids] for p in b],
                weights,
            )
            print(season, key, result)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
