// Authoring aid: given four categories and a pool of candidate tiles for each,
// find the 16-tile selections with exactly one solution and the most red herrings.
//
//   node tools/suggest.mjs spec.json
//
// spec.json: [["category-id", "tile", "tile", ...], x4] in level order.
// Pools of 4-7 tiles per group keep the search fast.
//
// To rework an existing puzzle, set EDIT to its position in puzzles.mjs (from 1) so
// its own tiles don't count against it:  EDIT=12 node tools/suggest.mjs spec.json

import { readFileSync } from 'node:fs';
import { CAT, member, readings, countSolutions } from './check.mjs';
import PUZZLES from './content/puzzles.mjs';

const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const top = Number(process.argv[3] || 5);
const LIMIT = Number(process.env.LIMIT || 4); // most uses a tile may have, counting this one
const cats = spec.map(([id]) => { const c = CAT.get(id); if (!c) throw new Error(`unknown category ${id}`); return c; });

const used = new Map();
const earlier = new Map(); // category id -> tile lists already used with it
const EDIT = Number(process.env.EDIT || 0);
for (const p of PUZZLES.filter((_, i) => i !== EDIT - 1)) for (const [id, ...ts] of p.groups) {
  for (const t of ts) used.set(t, (used.get(t) || 0) + 1);
  if (!earlier.has(id)) earlier.set(id, []);
  earlier.get(id).push(ts);
}
// A group may repeat at most one tile from an earlier group of the same category.
const fresh = (gi, g) => (earlier.get(cats[gi].id) || []).every((ts) => g.filter((t) => ts.includes(t)).length <= 1);

const pool = [...new Set(spec.flatMap(([, ...ts]) => ts))];
const row = new Map();
const problems = [];
const missing = [];
for (const t of pool) {
  const r = cats.map((c) => member(c, t));
  if (!readings(t).known) missing.push(t);
  r.forEach((v, gi) => { if (v === null) problems.push(`${t} vs ${cats[gi].id}: undecided`); if (v === 0.5) problems.push(`${t} vs ${cats[gi].id}: arguable`); });
  row.set(t, r);
}
if (problems.length) console.log('Problems (tiles excluded):\n  ' + problems.join('\n  '));
if (missing.length) console.log(`Needs a tiles.mjs entry: ${missing.join(', ')}`);
const ok = (t) => row.get(t).every((v) => v === 0 || v === 1);
const pools = spec.map(([, ...ts], gi) => ts.filter((t) => ok(t) && row.get(t)[gi] === 1));
pools.forEach((p, gi) => console.log(`${cats[gi].id}: ${p.map((t) => `${t}${row.get(t).filter((v) => v === 1).length > 1 ? '*' : ''}`).join(', ')}`));

const combos = (arr, k) => {
  const out = [];
  (function go(s, acc) { if (acc.length === k) { out.push(acc.slice()); return; } for (let i = s; i < arr.length; i++) { acc.push(arr[i]); go(i + 1, acc); acc.pop(); } })(0, []);
  return out;
};
const C = pools.map((p, gi) => combos(p, 4).filter((g) => fresh(gi, g) && g.every((t) => (used.get(t) || 0) < LIMIT)));
const results = [];
for (const a of C[0]) for (const b of C[1]) for (const c of C[2]) for (const d of C[3]) {
  const groups = [a, b, c, d];
  const tiles = groups.flat();
  if (new Set(tiles).size !== 16) continue;
  const matrix = tiles.map((t) => row.get(t));
  if (countSolutions(tiles, matrix).count !== 1) continue;
  let herr = 0;
  tiles.forEach((t, i) => matrix[i].forEach((v, gi) => { if (v === 1 && !groups[gi].includes(t)) herr++; }));
  const over = tiles.reduce((s, t) => s + Math.max(0, (used.get(t) || 0) - 1), 0);
  results.push({ groups, herr, over, score: herr - 0.5 * over });
}
results.sort((x, y) => y.score - x.score);
console.log(`${results.length} unique selections`);
for (const r of results.slice(0, top)) {
  console.log(`\nherrings ${r.herr}, reuse ${r.over}`);
  r.groups.forEach((g, gi) => console.log(`  ['${cats[gi].id}', ${g.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ')}],`));
}
