// Independent checks on the actual browser snapshot. Run with node audit-model.cjs.
const assert = require("node:assert/strict");
global.window = global;
require("../data/data.js");
require("../assets/model.js");
const { players, features } = NBA_DATA;
const mean = (xs) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
assert.equal(new Set(players.map((p) => p.id)).size, players.length);
assert.equal(features.length, 8);
assert.ok(Math.abs(features.reduce((s, f) => s + f.weight, 0) - 1) < 1e-10);
const kept = features.map(() => []);
const sameFirst = features.map(() => []);
for (const player of players) {
  assert.ok(
    player.minutes >= 750 &&
      player.values.length === 8 &&
      player.values.every(Number.isFinite),
  );
  assert.ok(player.p.length === 8 && player.p.every((x) => x >= 0 && x <= 100));
  assert.equal(NBA_MODEL.compare(player, player).score, 100);
  const ranked = NBA_MODEL.rank(player);
  assert.equal(ranked.length, players.length - 1);
  assert.equal(
    new Set(ranked.map((match) => match.player.id)).size,
    ranked.length,
  );
  const top = ranked.slice(0, 5).map((match) => match.player.id);
  for (const id of top) {
    const first = player.firstRepeats[id],
      five = player.pairRepeats[id];
    assert.ok(Number.isInteger(first) && Number.isInteger(five));
    assert.ok(
      0 <= first && first <= five && five <= NBA_DATA.validation.bootstrapDraws,
    );
  }
  assert.ok(
    Object.values(player.firstRepeats).reduce((a, b) => a + b, 0) <=
      NBA_DATA.validation.bootstrapDraws,
  );
  const pairs = ranked.map(({ player: other, score, distance }, index) => {
    const terms = features.map(
      (f, i) => f.weight * Math.abs(player.p[i] - other.p[i]),
    );
    const totalGap = terms.reduce((s, x) => s + x, 0);
    assert.ok(Math.abs(score - (100 - totalGap)) < 1e-9);
    assert.ok(score >= 0 && score <= 100 && other.id !== player.id);
    assert.equal(score, NBA_MODEL.compare(other, player).score);
    if (index) assert.ok(distance >= ranked[index - 1].distance);
    return { id: other.id, terms, totalGap };
  });
  for (const [i] of features.entries()) {
    // All pairs share the same remaining weight sum, so normalization cannot affect ranks.
    const alt = pairs
      .toSorted(
        (a, b) =>
          a.totalGap - a.terms[i] - (b.totalGap - b.terms[i]) ||
          a.id.localeCompare(b.id),
      )
      .slice(0, 5);
    kept[i].push(alt.filter((x) => top.includes(x.id)).length);
    sameFirst[i].push(Number(alt[0].id === top[0]));
  }
}
console.log(
  "All " +
    players.length +
    " player rankings passed. Remove one factor at a time:",
);
console.table(
  features.map((f, i) => ({
    omitted: f.label,
    "mean retained out of 5": +mean(kept[i]).toFixed(2),
    "same #1 (%)": +(mean(sameFirst[i]) * 100).toFixed(1),
  })),
);
