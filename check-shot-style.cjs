// Run with the path to the portfolio export's 2023-24/players folder.
const fs = require('node:fs');
const path = require('node:path');
global.window = global;
require('./data.js');
const mean = xs => xs.reduce((a,b) => a+b,0)/xs.length;
const rim = new Map();
for (const filename of fs.readdirSync(process.argv[2])) {
  const row = JSON.parse(fs.readFileSync(path.join(process.argv[2],filename)));
  const inside = row.shots.map(s => Math.hypot(s.x_ft,s.y_ft)).filter(d => d < 16);
  if (inside.length >= 100) rim.set(row.player_id, 100*inside.filter(d=>d<4).length/inside.length);
}
const results = [];
for (const p of NBA_DATA.players.filter(p => rim.has(p.id))) {
  const ranked = NBA_MODEL.rank(p).map(r => r.player);
  const measured = ranked.filter(q => rim.has(q.id));
  const matches = ranked.slice(0,5).filter(q => rim.has(q.id));
  if (!matches.length) continue;
  const gap = group => mean(group.map(q => Math.abs(rim.get(p.id)-rim.get(q.id))));
  results.push({n:matches.length,near:gap(matches),pool:gap(measured)});
}
console.log({anchors:results.length, eligiblePairs:results.reduce((s,r)=>s+r.n,0),
  nearestMeanAbsoluteGap:mean(results.map(r=>r.near)),poolMeanAbsoluteGap:mean(results.map(r=>r.pool))});
