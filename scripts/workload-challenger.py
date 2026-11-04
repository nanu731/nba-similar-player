"""Fixed historical backtest. Run python3 scripts/workload-challenger.py /tmp after caching the pinned logs."""

import csv
import hashlib
import statistics
import sys
from collections import defaultdict
from pathlib import Path

sys.dont_write_bytecode = True
from build_model import CSV_HASHES, normalize, distance

SEASONS = ("2017-18", "2018-19")
CACHE = Path(sys.argv[1])
# Frozen inputs for the original separate-steals-and-blocks experiment.
FIELDS = [
    "fieldGoalsAttempted",
    "freeThrowsAttempted",
    "assists",
    "threePointersAttempted",
    "points",
    "reboundsTotal",
    "steals",
    "blocks",
]
weights = [
    0.1441516024123101,
    0.1411417742748156,
    0.1450704409097941,
    0.1246465503775186,
    0.07988608792913378,
    0.14087678754951619,
    0.09849537760970455,
    0.12573137893720704,
]
games = {season: [] for season in SEASONS}
for part, digest in enumerate(CSV_HASHES, 1):
    path = CACHE / f"twin-games-{part}.csv"
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unrecognized input: {path}")
    with path.open() as stream:
        for row in csv.DictReader(stream):
            season = row["season_year"]
            if (
                season not in games
                or not row["gameId"].zfill(10).startswith("002")
                or not row["minutes"]
            ):
                continue
            minute, second = map(float, row["minutes"].split(":"))
            minutes = minute + second / 60
            if minutes:
                games[season].append(
                    (
                        row["game_date"],
                        row["gameId"],
                        row["personId"],
                        minutes,
                        int(row["position"] in ("G", "F", "C")),
                        [
                            int(row[k])
                            for k in FIELDS + ["turnovers", "reboundsOffensive"]
                        ],
                    )
                )


def make_profiles(rows):
    totals = defaultdict(lambda: [0] * 13)
    for _, _, pid, mins, start, stats in rows:
        totals[pid] = [a + b for a, b in zip(totals[pid], [mins, start, 1] + stats)]
    raw, reserve = {}, {}
    for pid, (
        mins,
        starts,
        gp,
        fga,
        fta,
        ast,
        three,
        pts,
        reb,
        stl,
        blk,
        tov,
        orb,
    ) in totals.items():
        if mins < 375 or fga == 0 or reb == 0:
            continue
        shots = fga + 0.44 * fta
        raw[pid] = [
            36 * shots / mins,
            36 * ast / mins,
            100 * three / fga,
            100 * fta / fga,
            50 * pts / shots,
            36 * reb / mins,
            36 * stl / mins,
            36 * blk / mins,
            36 * (shots + tov) / mins,
            36 * tov / mins,
            100 * orb / reb,
        ]
        reserve[pid] = starts < gp / 2
    return dict(zip(raw, normalize(list(raw.values())))), reserve


def test(season, rows):
    # The median regular-season game fixes one league-wide calendar cutoff. Do not split a date.
    scheduled = sorted(set((date, gid) for date, gid, *_ in rows))
    cutoff = scheduled[len(scheduled) // 2][0]
    before, reserve = make_profiles([row for row in rows if row[0] < cutoff])
    later, _ = make_profiles([row for row in rows if row[0] >= cutoff])

    def candidate(pid, opponent, rule):
        a, b = before[pid], before[opponent]
        if rule == "two":
            return (abs(a[1] - b[1]) + abs(a[5] - b[5])) / 2
        first = 8 if rule == "turnovers" else 0
        return distance([a[first], *a[1:8]], [b[first], *b[1:8]], weights)

    groups = defaultdict(list)
    repeated = []
    pair_counts = defaultdict(int)
    for pid in sorted(before.keys() & later.keys()):
        early = {
            rule: sorted(
                (q for q in before if q != pid),
                key=lambda q: (candidate(pid, q, rule), q),
            )[:5]
            for rule in ("shipped", "turnovers", "two")
        }
        late_five = sorted(
            (q for q in later if q != pid),
            key=lambda q: (distance(later[pid][:8], later[q][:8], weights), q),
        )[:5]
        repeated.append(len(set(early["shipped"]) & set(late_five)))
        complete = all(q in later for peers in early.values() for q in peers)
        early = {
            rule: [q for q in peers if q in later] for rule, peers in early.items()
        }
        if not all(early.values()):
            continue
        for rule, peers in early.items():
            pair_counts[rule] += len(peers)
        results = {}
        for rule, peers in early.items():

            def gap(indices):
                return statistics.mean(
                    abs(later[pid][i] - later[q][i]) for i in indices for q in peers
                )

            results[rule] = [gap(range(1, 8)), gap([9]), gap([10])]
        if complete:
            groups["all-five-observed"].append(results)
        groups["all"].append(results)
        groups["reserve" if reserve[pid] else "starter"].append(results)
    print(
        f"{season} cutoff {cutoff}: {len(before)} early, {len(later)} late, {len(before.keys() & later.keys())} both."
    )
    print(
        "Shipped neighbor overlap across calendar halves:",
        round(statistics.mean(repeated), 3),
        "out of 5",
    )
    print("Observed directed neighbor pairs:", dict(pair_counts))
    for group, anchors in groups.items():
        values = {
            rule: [
                round(statistics.mean(r[rule][i] for r in anchors), 3) for i in range(3)
            ]
            for rule in ("shipped", "turnovers", "two")
        }
        print(group, len(anchors), values)
        if group == "all":
            differences = [r["turnovers"][0] - r["shipped"][0] for r in anchors]
            print(
                "Primary per-anchor wins / ties / losses for challenger:",
                sum(d < -1e-9 for d in differences),
                sum(abs(d) <= 1e-9 for d in differences),
                sum(d > 1e-9 for d in differences),
            )


for season in SEASONS:
    test(season, games[season])
