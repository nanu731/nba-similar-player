"""Build the browser snapshot from the pinned NBA box scores, using only standard Python."""

import argparse
import bisect
import csv
import hashlib
import json
import math
import random
import statistics
import urllib.request
from collections import defaultdict
from pathlib import Path

REV = "a5f108b5b1f08074d78b9e8e901926a9ce4c06c5"
CSV_HASHES = [
    "ca9636d08c577e3d752f69e32f90b173f4c3374c15f4dc8494b655049fdfc557",
    "5643af8a9f15ce3540dced759375ca79e77c71644e23270136f23b7a57fc182d",
    "65a01fee3df865a272e578cf4b365dce7dbc62eef2ce6f15f0844cf6694ef375",
]
SOURCE = "https://github.com/NocturneBear/NBA-Data-2010-2024"
FEATURES = [
    (
        "load",
        "Estimated shooting attempts per 36 minutes",
        "Field-goal attempts plus 0.44 times free-throw attempts, scaled to 36 minutes played.",
        "/36",
    ),
    (
        "ast",
        "Assists per 36 minutes",
        "Assists per 36 minutes measure how often a pass directly leads to a basket.",
        "/36",
    ),
    (
        "three",
        "Three-point attempt share",
        "Percentage of all field-goal attempts taken from beyond the arc.",
        "%",
    ),
    (
        "ftr",
        "Free throws per 100 field-goal attempts",
        "Free throws attempted for every 100 shots taken from the floor. A rate of 30 means 30 free-throw attempts for every 100 two- or three-point attempts.",
        "/100 FGA",
    ),
    (
        "ts",
        "True shooting percentage",
        "How efficiently a player scores from twos, threes and free throws together. A three earns more credit than a two. Higher means more points for the shooting chances used.",
        "%",
    ),
    ("reb", "Rebounds per 36 minutes", "Total rebounds per 36 minutes.", "/36"),
    (
        "stocks",
        "Stocks per 36 minutes",
        "Add the player’s steals and blocks, then scale the total to 36 minutes played. One steal and one block count equally.",
        "/36",
    ),
    (
        "pf",
        "Personal fouls per 36 minutes",
        "Personal fouls committed for every 36 minutes played. This counts fouls committed, not fouls drawn.",
        "/36",
    ),
]
FIELDS = [
    "fieldGoalsAttempted",
    "freeThrowsAttempted",
    "assists",
    "threePointersAttempted",
    "points",
    "reboundsTotal",
    "steals",
    "blocks",
    "foulsPersonal",
]


def percentiles(values):
    ordered = sorted(values)
    return [
        50
        * (bisect.bisect_left(ordered, v) + bisect.bisect_right(ordered, v) - 1)
        / (len(ordered) - 1)
        for v in values
    ]


def profile(games, threshold):
    minutes = sum(g[3] for g in games)
    if minutes < threshold:
        return None
    fga, fta, ast, three, pts, reb, stl, blk, pf = map(sum, zip(*(g[4] for g in games)))
    if fga <= 0:
        return None
    shots = fga + 0.44 * fta
    return [
        36 * shots / minutes,
        36 * ast / minutes,
        100 * three / fga,
        100 * fta / fga,
        50 * pts / shots,
        36 * reb / minutes,
        36 * (stl + blk) / minutes,
        36 * pf / minutes,
    ]


def normalize(rows):
    return list(zip(*(percentiles(col) for col in zip(*rows))))


def split_profiles(players):
    halves = [(profile(g[::2], 375), profile(g[1::2], 375)) for g in players.values()]
    a, b = zip(*[(a, b) for a, b in halves if a and b])
    return normalize(a), normalize(b)


def distance(a, b, w):
    return sum(x * abs(y - z) for x, y, z in zip(w, a, b))


def retrieval(a, b, w, metric=distance):
    ranks = []
    for i, row in enumerate(a):
        order = sorted(range(len(b)), key=lambda j: metric(row, b[j], w))
        ranks.append(order.index(i) + 1)
    return dict(
        n=len(ranks),
        top1=sum(r == 1 for r in ranks),
        top5=sum(r <= 5 for r in ranks),
        median=statistics.median(ranks),
    )


def corr(x, y):
    a, b = statistics.mean(x), statistics.mean(y)
    return sum((i - a) * (j - b) for i, j in zip(x, y)) / math.sqrt(
        sum((i - a) ** 2 for i in x) * sum((j - b) ** 2 for j in y)
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    seasons = {y: defaultdict(list) for y in ["2021-22", "2022-23", "2023-24"]}
    starts = defaultdict(list)
    seen = set()
    for n in range(1, 4):
        path = cache / f"twin-games-{n}.csv"
        if not path.exists():
            urllib.request.urlretrieve(
                f"https://raw.githubusercontent.com/NocturneBear/NBA-Data-2010-2024/{REV}/regular_season_box_scores_2010_2024_part_{n}.csv",
                path,
            )
        if hashlib.sha256(path.read_bytes()).hexdigest() != CSV_HASHES[n - 1]:
            raise ValueError(
                f"{path} differs from the pinned source. Use an empty cache directory."
            )
        with path.open() as f:
            for r in csv.DictReader(f):
                if (
                    r["season_year"] not in seasons
                    or not r["minutes"]
                    or not r["gameId"].zfill(10).startswith("002")
                ):
                    continue
                key = (r["personId"], r["gameId"])
                assert key not in seen, key
                seen.add(key)
                m, s = r["minutes"].split(":")
                minutes = int(m) + float(s) / 60
                if minutes > 0:
                    if r["season_year"] == "2023-24" and r["position"] in (
                        "G",
                        "F",
                        "C",
                    ):
                        starts[key[0]].append(r["position"])
                    seasons[r["season_year"]][key[0]].append(
                        (
                            r["game_date"],
                            r["personName"],
                            r["teamTricode"],
                            minutes,
                            [int(r[k]) for k in FIELDS],
                        )
                    )
    for season in seasons.values():
        for games in season.values():
            games.sort()
    a, b = split_profiles(seasons["2022-23"])
    reliability = [corr(x, y) for x, y in zip(zip(*a), zip(*b))]
    weights = [max(r, 0) / sum(max(k, 0) for k in reliability) for r in reliability]
    train_n = len(a)
    players = []
    for id, g in seasons["2023-24"].items():
        v = profile(g, 750)
        if v:
            players.append(
                dict(
                    id=id,
                    name=g[-1][1],
                    team=g[-1][2],
                    minutes=round(sum(i[3] for i in g)),
                    values=v,
                )
            )
    players.sort(key=lambda p: p["name"])
    for p, vec in zip(players, normalize([p["values"] for p in players])):
        p["p"] = list(vec)
        p["values"] = [round(v, 4) for v in p["values"]]

    def rms(x, y, w):
        return math.sqrt(sum(k * (i - j) ** 2 for k, i, j in zip(w, x, y)))

    validation_train = dict(
        weighted=retrieval(a, b, weights), rms=retrieval(a, b, weights, rms)
    )
    a, b = split_profiles(seasons["2023-24"])
    validation = dict(
        weighted=retrieval(a, b, weights),
        equal=retrieval(a, b, [1 / 8] * 8),
        trainN=train_n,
    )
    validation["rms"] = retrieval(a, b, weights, rms)
    validation["training"] = validation_train

    def neighbors(matrix, i):
        return sorted(
            (j for j in range(len(matrix)) if i != j),
            key=lambda j: distance(matrix[i], matrix[j], weights),
        )[:5]

    split_ids = [
        pid
        for pid, g in seasons["2023-24"].items()
        if profile(g[::2], 375) and profile(g[1::2], 375)
    ]
    repeated = {
        pid: len(set(neighbors(a, i)) & set(neighbors(b, i)))
        for i, pid in enumerate(split_ids)
    }
    validation["meanRepeatedNeighbors"] = statistics.mean(repeated.values())
    for player in players:
        player["repeatCount"] = repeated.get(player["id"])
    # Coarse external criterion: starting position was withheld from the eight inputs.
    # Require ten starts and a unique most frequent position to avoid arbitrary labels.
    positions = {}
    for pid, roles in starts.items():
        counts = {role: roles.count(role) for role in set(roles)}
        leaders = [role for role, n in counts.items() if n == max(counts.values())]
        if len(roles) >= 10 and len(leaders) == 1:
            positions[pid] = leaders[0]
    for player in players:
        player["validationPosition"] = positions.get(player["id"])
    # Compare three retrieval rules under the same label availability policy.
    position_results = []
    role_weights = [0, 0.5, 0, 0, 0, 0.5, 0, 0]
    for anchor in players:
        if anchor["id"] not in positions:
            continue
        candidates = [q for q in players if q["id"] != anchor["id"]]

        def labeled(pool):
            return [
                positions[q["id"]] == positions[anchor["id"]]
                for q in pool
                if q["id"] in positions
            ]

        def closest(w):
            return sorted(
                candidates, key=lambda q: (distance(anchor["p"], q["p"], w), q["id"])
            )[:5]

        full, simple = labeled(closest(weights)), labeled(closest(role_weights))
        position_results.append(
            (positions[anchor["id"]], full, simple, labeled(candidates))
        )

    def summarize(rows):
        common = [r for r in rows if r[1] and r[2]]
        return dict(
            eligible=len(rows),
            anchors=len(common),
            pairs=sum(len(r[1]) for r in common),
            baselinePairs=sum(len(r[2]) for r in common),
            nearest=statistics.mean(statistics.mean(r[1]) for r in common),
            simple=statistics.mean(statistics.mean(r[2]) for r in common),
            pool=statistics.mean(statistics.mean(r[3]) for r in common),
        )

    validation["positionCheck"] = summarize(position_results)
    validation["positionCheck"]["byRole"] = {
        role: summarize([r for r in position_results if r[0] == role])
        for role in ["G", "F", "C"]
    }
    # Condition on the original qualified cohort; sample each player's games jointly across all eight stats.
    draws = 200
    rng = random.Random(202324)
    roster = [p["id"] for p in players]
    profiles = [p["p"] for p in players]
    original = [neighbors(profiles, i) for i in range(len(players))]
    hits = [[0] * 5 for _ in players]
    first_hits = [[0] * 5 for _ in players]
    for _ in range(draws):
        trial = []
        for pid in roster:
            games = seasons["2023-24"][pid]
            trial.append(profile(rng.choices(games, k=len(games)), 0))
        trial = normalize(trial)
        for i, targets in enumerate(original):
            ordered = neighbors(trial, i)
            found = set(ordered)
            for j, k in enumerate(targets):
                hits[i][j] += k in found
                first_hits[i][j] += k == ordered[0]
    for i, p in enumerate(players):
        p["firstRepeats"] = {roster[j]: v for j, v in zip(original[i], first_hits[i])}
        p["pairRepeats"] = {roster[j]: v for j, v in zip(original[i], hits[i])}
    validation["bootstrapDraws"] = draws
    # This season was reserved until after the choice of distance metric.
    a, b = split_profiles(seasons["2021-22"])
    validation["replication"] = dict(
        weighted=retrieval(a, b, weights),
        equal=retrieval(a, b, [1 / 8] * 8),
        rms=retrieval(a, b, weights, rms),
    )
    features = [
        dict(zip(["key", "label", "definition", "unit"], f), weight=w, reliability=r)
        for f, w, r in zip(FEATURES, weights, reliability)
    ]
    result = dict(
        season="2023–24",
        source=f"{SOURCE}/tree/{REV}",
        features=features,
        players=players,
        validation=validation,
    )
    root = Path(__file__).resolve().parents[1]
    (root / "data" / "data.js").write_text(
        "window.NBA_DATA = "
        + json.dumps(result, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    print(len(players), validation)
    print([(f["label"], round(f["weight"] * 100, 2)) for f in features])


if __name__ == "__main__":
    main()
