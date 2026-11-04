// Supply the outcome season’s players folder and optionally the anchor's 2023–24 position (G, F, C).
const fs = require("node:fs");
const path = require("node:path");
global.window = global;
require("../data/data.js");
require("../assets/model.js");

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const rounded = (n) => Number(n.toFixed(3));
const rim = new Map();
for (const filename of fs
  .readdirSync(process.argv[2])
  .filter((f) => f.endsWith(".json"))) {
  const row = JSON.parse(fs.readFileSync(path.join(process.argv[2], filename)));
  const inside = row.shots
    .map((s) => Math.hypot(s.x_ft, s.y_ft))
    .filter((d) => d < 16);
  if (inside.length >= 100)
    rim.set(
      row.player_id,
      (100 * inside.filter((d) => d < 4).length) / inside.length,
    );
}

const { players, features } = NBA_DATA;
const anchorPosition = process.argv[3];
if (anchorPosition && !["G", "F", "C"].includes(anchorPosition))
  throw Error("Position must be G, F or C");
const methods = ["weighted", "equal", "assistsRebounds"];
const equalWeights = features.map(() => 1 / features.length);
const roleWeights = features.map((f) =>
  ["ast", "reb"].includes(f.key) ? 0.5 : 0,
);

function five(anchor, opponents, weights) {
  return opponents
    .map((player) => ({
      player,
      gap: weights.reduce(
        (s, w, i) => s + w * Math.abs(player.p[i] - anchor.p[i]),
        0,
      ),
    }))
    .sort((a, b) => a.gap - b.gap || a.player.id.localeCompare(b.player.id))
    .slice(0, 5)
    .map((x) => x.player);
}

const evaluations = { all: [], "same position": [] };
for (const p of players.filter((player) => rim.has(player.id))) {
  if (anchorPosition && p.validationPosition !== anchorPosition) continue;
  const opponents = players.filter((q) => q.id !== p.id);
  const lists = {
    weighted: NBA_MODEL.rank(p)
      .slice(0, 5)
      .map((x) => x.player),
    equal: five(p, opponents, equalWeights),
    assistsRebounds: five(p, opponents, roleWeights),
  };
  for (const [scope, rows] of Object.entries(evaluations)) {
    if (scope === "same position" && !p.validationPosition) continue;
    const covered = (q) =>
      rim.has(q.id) &&
      (scope === "all" || p.validationPosition === q.validationPosition);
    const eligible = opponents.filter(covered);
    if (!eligible.length) continue;
    const measure = (group) =>
      group.map((q) => Math.abs(rim.get(p.id) - rim.get(q.id)));
    const row = { pool: mean(measure(eligible)) };
    // Rank the full cohort first; never substitute a sixth player for a missing label.
    for (const method of methods)
      row[method] = measure(lists[method].filter(covered));
    rows.push(row);
  }
}

for (const [scope, rows] of Object.entries(evaluations)) {
  const common = rows.filter((row) => methods.every((m) => row[m].length > 0));
  if (!common.length) throw Error("No common anchors for " + scope);
  const summary = {};
  for (const method of methods) {
    summary[method] = {
      anchorsBeforeIntersection: rows.filter((r) => r[method].length).length,
      coveredPairs: common.reduce((n, r) => n + r[method].length, 0),
      meanGap: rounded(mean(common.map((r) => mean(r[method])))),
    };
  }
  const comparisons = {};
  for (const method of methods.slice(1)) {
    const deltas = common.map((row) => mean(row.weighted) - mean(row[method]));
    comparisons["weightedMinus" + method] = {
      meanPairedDifference: rounded(mean(deltas)),
      wins: deltas.filter((d) => d < -1e-9).length,
      ties: deltas.filter((d) => Math.abs(d) <= 1e-9).length,
      losses: deltas.filter((d) => d > 1e-9).length,
    };
  }
  console.log(
    JSON.stringify(
      {
        scope,
        candidates: rows.length,
        commonAnchors: common.length,
        allCoveredOpponentsGap: rounded(mean(common.map((r) => r.pool))),
        summary,
        comparisons,
      },
      null,
      2,
    ),
  );
}
