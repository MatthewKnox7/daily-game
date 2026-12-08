// Borderlines puzzle checker and scheduler.
//
//   node tools/check.mjs            check every puzzle, then write site/js/puzzles.js
//   node tools/check.mjs --check    check only (used in CI); exits 1 on any problem
//   node tools/check.mjs --report   also print every puzzle with its traps
//
// For each puzzle it builds a 16 x 4 membership table: does tile t fit
// category c? Each answer is yes, no or "arguable". Then it requires:
//   1. every tile fits its own group (a clear yes);
//   2. no tile is arguable for any group in the puzzle;
//   3. exactly ONE way exists to split the 16 tiles into the four categories;
//   4. every tile/category pair the data can't settle has been decided by hand;
//   5. a category used again repeats at most one tile from each earlier group;
//   6. every group has a hint that gives away neither its title nor any tile;
//   7. at most two specialist tiles (see tiles.mjs), one per group, only in Hard and Hardest;
//   8. every tile has a line in facts.mjs (or a country or capital line made from the data);
//   9. from No. 9 on, the Easy group comes from EASY in categories.mjs, using only its famous members;
//  10. from No. 9 on, at most two tiles that truly fit a second group (one on Mondays).
// It also counts red herrings: tiles that genuinely fit another group too,
// and decoys that look like they might (e.g. a river that isn't African).

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import CATEGORIES, { EASY } from './content/categories.mjs';
import READINGS, { SPECIALIST } from './content/tiles.mjs';
import PUZZLES from './content/puzzles.mjs';
import DECISIONS from './content/decisions.mjs';
import HINTS from './content/hints.mjs';
import CALENDAR from './content/calendar.mjs';
import FACTS from './content/facts.mjs';

const ROOT = new URL('../', import.meta.url);
const COUNTRIES = JSON.parse(readFileSync(new URL('tools/data/countries.json', ROOT), 'utf8'));
const EPOCH = '2026-12-01'; // puzzle No. 1: Borderlines opened on 8 December with an archive back to here

const args = new Set(process.argv.slice(2));

export const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/* ---------- Indexes ---------- */

const countryByName = new Map();
const capitalByName = new Map();
const push = (map, key, val) => { const k = norm(key); if (!map.has(k)) map.set(k, []); map.get(k).push(val); };
for (const c of Object.values(COUNTRIES)) {
  push(countryByName, c.name, c.iso);
  for (const a of c.aliases) push(countryByName, a, c.iso);
  if (c.capital) push(capitalByName, c.capital, { iso: c.iso, alt: c.capitalDisputed });
  for (const a of c.capitalAliases) push(capitalByName, a, { iso: c.iso, alt: c.capitalDisputed });
  for (const a of c.capitalAlt) push(capitalByName, a, { iso: c.iso, alt: true });
}

// A repeated key in decisions.mjs would silently drop the earlier entry.
{
  const src = readFileSync(new URL('tools/content/decisions.mjs', ROOT), 'utf8');
  const keys = [...src.matchAll(/^  '([a-z0-9-]+)':/gm)].map((m) => m[1]);
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  if (dup.length) throw new Error(`decisions.mjs: repeated keys ${dup.join(', ')}`);
}

// Hand decisions recorded in decisions.mjs: tiles reviewed and found not to fit (no)
// or to fit only arguably (maybe).
for (const c of CATEGORIES) {
  const d = DECISIONS[c.id];
  if (!d) continue;
  const no = Array.isArray(c.no) ? Object.fromEntries(c.no.map((t) => [t, ''])) : { ...(c.no || {}) };
  for (const t of d.no || []) no[t] = no[t] ?? '';
  c.no = no;
  c.maybe = [...(c.maybe || []), ...(d.maybe || [])];
  c.members = [...(c.members || []), ...(d.members || [])];
}
for (const id of Object.keys(DECISIONS)) if (!CATEGORIES.some((c) => c.id === id)) throw new Error(`decisions.mjs: unknown category ${id}`);

const CAT = new Map();
for (const c of CATEGORIES) {
  if (CAT.has(c.id)) throw new Error(`Duplicate category id ${c.id}`);
  if (!['country', 'capital', 'set', 'fn'].includes(c.kind)) throw new Error(`${c.id}: unknown kind ${c.kind}`);
  CAT.set(c.id, c);
}

// A tile listed as a member of any 'set' category picks up that category's types,
// so a river named in one river list is treated as a river everywhere.
// `gazetteerTypes` narrows that when a category asks about more types than its members have.
const gazetteer = new Map();
for (const c of CATEGORIES) {
  if (c.kind !== 'set') continue;
  for (const m of c.members || []) {
    if (!gazetteer.has(m)) gazetteer.set(m, new Set());
    for (const t of c.gazetteerTypes || c.types || []) if (t !== '*') gazetteer.get(m).add(t);
  }
}

const readingCache = new Map();
function readings(tile) {
  if (readingCache.has(tile)) return readingCache.get(tile);
  const manual = READINGS[tile];
  const types = new Set(manual || []);
  for (const t of gazetteer.get(tile) || []) types.add(t);
  const countries = countryByName.get(norm(tile)) || [];
  const capitals = capitalByName.get(norm(tile)) || [];
  if (countries.length) types.add('country');
  if (capitals.length) { types.add('capital'); types.add('city'); }
  const r = { tile, types, countries, capitals, known: manual !== undefined };
  readingCache.set(tile, r);
  return r;
}

const intersects = (set, list) => (list || []).some((x) => x === '*' || set.has(x));
const toVal = (v) => (v === true ? 1 : v === 'maybe' ? 0.5 : v === false || v == null ? 0 : v);

/* ---------- Membership: 1 yes, 0 no, 0.5 arguable, null undecided ---------- */

function member(cat, tile) {
  const R = readings(tile);
  if (cat.members?.includes(tile)) return 1;
  if (cat.maybe?.includes(tile)) return 0.5;
  if (cat.no && (Array.isArray(cat.no) ? cat.no.includes(tile) : Object.hasOwn(cat.no, tile))) return 0;
  // A closed list names every member, so another tile of the right type is a clear no.
  const unlisted = cat.closed ? 0 : null;

  switch (cat.kind) {
    case 'country': {
      if (R.countries.length) {
        let best = 0;
        for (const iso of R.countries) {
          const c = COUNTRIES[iso];
          let v = toVal(cat.test(c, tile));
          if (cat.maybeIso?.includes(iso)) v = 0.5;
          // Partly recognised states (Kosovo, Taiwan, Palestine) are never a clear yes.
          if (c.partiallyRecognised && v > 0) v = 0.5;
          best = Math.max(best, v);
        }
        return best;
      }
      return intersects(R.types, cat.types) ? unlisted : 0;
    }
    case 'capital': {
      if (R.capitals.length) {
        let best = 0;
        for (const { iso, alt } of R.capitals) {
          let v = toVal(cat.test(COUNTRIES[iso], tile));
          if (alt && v > 0) v = 0.5;
          if (cat.maybeIso?.includes(iso)) v = 0.5;
          if (COUNTRIES[iso].partiallyRecognised && v > 0) v = 0.5;
          best = Math.max(best, v);
        }
        return best;
      }
      return intersects(R.types, cat.types) ? unlisted : 0;
    }
    case 'set':
      return intersects(R.types, cat.types) ? unlisted : 0;
    case 'fn': {
      if (cat.types && !intersects(R.types, cat.types)) return 0;
      const v = cat.test(tile, R);
      return v === null || v === undefined ? null : toVal(v);
    }
  }
  return null;
}

/* ---------- Checking a puzzle ---------- */

function countSolutions(tiles, matrix) {
  // Backtracking: assign each tile to a group it clearly fits, four per group.
  const cap = [4, 4, 4, 4];
  let count = 0;
  const solutions = [];
  const assign = new Array(tiles.length);
  (function go(i) {
    if (count > 5) return;
    if (i === tiles.length) {
      count++;
      if (solutions.length < 3) solutions.push(assign.slice());
      return;
    }
    for (let g = 0; g < 4; g++) {
      if (cap[g] && matrix[i][g] === 1) {
        cap[g]--; assign[i] = g;
        go(i + 1);
        cap[g]++;
      }
    }
  })(0);
  return { count, solutions };
}

function checkPuzzle(p, index) {
  const errors = [];
  const warnings = [];
  const groups = p.groups.map(([id, ...tiles]) => {
    const cat = CAT.get(id);
    if (!cat) errors.push(`unknown category "${id}"`);
    return { id, cat, tiles };
  });
  if (groups.length !== 4) errors.push(`needs 4 groups, has ${groups.length}`);
  const tiles = groups.flatMap((g) => g.tiles);
  if (tiles.length !== 16) errors.push(`needs 16 tiles, has ${tiles.length}`);
  const dupes = tiles.filter((t, i) => tiles.indexOf(t) !== i);
  if (dupes.length) errors.push(`duplicate tiles: ${dupes.join(', ')}`);
  const normDupes = tiles.filter((t, i) => tiles.findIndex((u) => norm(u) === norm(t)) !== i);
  if (normDupes.length && !dupes.length) errors.push(`tiles that look identical: ${normDupes.join(', ')}`);
  if (errors.length) return { errors, warnings };

  const levels = p.levels || [1, 2, 3, 4]; // groups are written in level order
  if ([...levels].sort().join() !== '1,2,3,4') errors.push(`levels must be 1-4 once each, got ${levels.join(',')}`);

  for (const t of tiles) {
    if (!readings(t).known) errors.push(`no readings entry for tile "${t}" (add it to tools/content/tiles.mjs)`);
    if (t.length > 16) warnings.push(`long tile "${t}"`);
  }

  const matrix = tiles.map((t) => groups.map((g) => member(g.cat, t)));
  const herrings = [];
  const decoys = [];
  tiles.forEach((t, i) => {
    groups.forEach((g, gi) => {
      const v = matrix[i][gi];
      const own = g.tiles.includes(t);
      if (v === null) errors.push(`undecided: does "${t}" fit "${g.cat.title}" (${g.id})? Add it to members, maybe or no.`);
      else if (v === 0.5) errors.push(`arguable: "${t}" vs "${g.cat.title}" (${g.id}). Avoid this pairing.`);
      else if (own && v !== 1) errors.push(`"${t}" does not fit its own group "${g.cat.title}" (${g.id})`);
      else if (!own && v === 1) herrings.push(`${t} also fits ${g.cat.title}`);
      else if (!own && v === 0 && g.cat.kind === 'set' && intersects(readings(t).types, (g.cat.types || []).filter((x) => x !== '*'))) {
        decoys.push(`${t} looks like ${g.cat.title}`);
      }
    });
  });
  if (errors.length) return { errors, warnings, herrings, decoys };

  const { count, solutions } = countSolutions(tiles, matrix);
  if (count !== 1) {
    errors.push(`${count > 5 ? 'more than 5' : count} valid solutions (must be exactly 1)`);
    for (const s of solutions.slice(0, 2)) {
      const desc = groups.map((g, gi) => `${g.id}: ${tiles.filter((_, i) => s[i] === gi).join(', ')}`).join(' | ');
      errors.push(`  e.g. ${desc}`);
    }
  }
  return { errors, warnings, herrings, decoys, groups, levels };
}

/* ---------- Run ---------- */

export { CAT, COUNTRIES, member, readings, countSolutions, checkPuzzle };
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {

if (args.has('--questions')) {
  // Every undecided pair across all puzzles, grouped by category, ready to review.
  const q = new Map();
  for (const p of PUZZLES) {
    const groups = p.groups.map(([id, ...tiles]) => ({ cat: CAT.get(id), tiles }));
    if (groups.some((g) => !g.cat)) continue;
    for (const t of groups.flatMap((g) => g.tiles)) for (const g of groups) {
      if (member(g.cat, t) === null) { if (!q.has(g.cat.id)) q.set(g.cat.id, new Set()); q.get(g.cat.id).add(t); }
    }
  }
  for (const [id, ts] of q) console.log(`${id}: ${[...ts].map((t) => JSON.stringify(t)).join(', ')}`);
  process.exit(0);
}

let failed = 0;
const results = PUZZLES.map((p, i) => {
  const r = checkPuzzle(p, i);
  if (r.errors.length) {
    failed++;
    console.log(`\n✗ Puzzle ${i + 1} (${p.groups.map((g) => g[0]).join(', ')})`);
    for (const e of r.errors) console.log(`   - ${e}`);
  }
  return r;
});

// Usage across the whole set.
const catUse = new Map();
const tileUse = new Map();
PUZZLES.forEach((p) => p.groups.forEach(([id, ...tiles]) => {
  catUse.set(id, (catUse.get(id) || 0) + 1);
  tiles.forEach((t) => tileUse.set(t, (tileUse.get(t) || 0) + 1));
}));
// Freshness: when a category comes back, it may repeat at most one tile from
// each earlier group of that category, so a returning theme is a new puzzle.
const seenGroups = new Map();
PUZZLES.forEach((p, i) => p.groups.forEach(([id, ...tiles]) => {
  for (const [j, earlier] of seenGroups.get(id) || []) {
    const shared = tiles.filter((t) => earlier.includes(t));
    if (shared.length > 1) {
      failed++;
      console.log(`\n✗ Puzzle ${i + 1}: "${id}" repeats ${shared.join(', ')} from puzzle ${j + 1} (at most one tile may repeat)`);
    }
  }
  if (!seenGroups.has(id)) seenGroups.set(id, []);
  seenGroups.get(id).push([i, tiles]);
}));

// Hints: present for every category in use, and never a giveaway.
const HINT_STOP = new Set(['countries', 'country', 'capital', 'capitals', 'city', 'cities', 'their', 'they', 'them',
  'that', 'with', 'share', 'named', 'after', 'also', 'more', 'than', 'through', 'along', 'made', 'which', 'what',
  'place', 'places', 'every', 'each', 'there', 'from', 'into', 'once', 'part']);
const stem = (w) => w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '');
const words = (s) => (s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().match(/[a-z]+/g) || [])
  .filter((w) => w.length >= 4 && !HINT_STOP.has(w)).map(stem);
const hintFor = (id) => HINTS[id] ?? (id.startsWith('border-') ? HINTS['border-*'] : undefined);
const catById = new Map(CATEGORIES.map((c) => [c.id, c]));
const missingHints = [...catUse.keys()].filter((id) => !hintFor(id));
if (missingHints.length) {
  failed++;
  console.log(`
✗ No hint in tools/content/hints.mjs for: ${missingHints.join(', ')}`);
}
PUZZLES.forEach((p, i) => p.groups.forEach(([id]) => {
  const hint = hintFor(id);
  if (!hint) return;
  const title = catById.get(id)?.title || '';
  const leaks = words(hint).filter((w) => words(title).includes(w));
  const allTiles = p.groups.flatMap(([, ...ts]) => ts);
  const said = allTiles.filter((t) => new RegExp(`(^|[^a-z])${norm(t).replace(/[^a-z0-9]/g, '')}([^a-z]|$)`)
    .test(hint.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ')));
  if (leaks.length || said.length) {
    failed++;
    console.log(`
✗ Puzzle ${i + 1}: the hint for "${title}" gives too much away (${[...leaks, ...said].join(', ')})`);
  }
}));

// Fame: every group must be workable from places most players know.
{
  const fame = [];
  PUZZLES.forEach((p, pi) => {
    const r = results[pi];
    if (!r.levels) return; // already failing for another reason
    const found = [];
    p.groups.forEach(([id, ...tiles], gi) => {
      const rare = tiles.filter((t) => SPECIALIST.has(t));
      const level = r.levels[gi];
      if (rare.length && level < 3) fame.push(`✗ Puzzle ${pi + 1}: specialist ${rare.join(', ')} in a ${level === 1 ? 'Easy' : 'Medium'} group (${id})`);
      if (rare.length > 1) fame.push(`✗ Puzzle ${pi + 1}: ${rare.length} specialist tiles in one group (${id}: ${rare.join(', ')})`);
      found.push(...rare);
    });
    if (found.length > 2) fame.push(`✗ Puzzle ${pi + 1}: ${found.length} specialist tiles (${found.join(', ')}); at most two`);
  });
  failed += fame.length;
  for (const f of fame) console.log(`\n${f}`);
}

const overusedCats = [...catUse].filter(([, n]) => n > 3);
const overusedTiles = [...tileUse].filter(([, n]) => n > 3);

const herringTotal = results.reduce((n, r) => n + (r.herrings?.length || 0), 0);
const decoyTotal = results.reduce((n, r) => n + (r.decoys?.length || 0), 0);
// Easier puzzles from No. 9: a plainly easy Easy group, and few traps.
const EASIER_FROM = 9; // earlier days had already been published
{
  const ease = [];
  for (const [id, ts] of Object.entries(EASY)) {
    const c = catById.get(id);
    if (!c) { ease.push(`✗ EASY names an unknown category ${id}`); continue; }
    const wrong = ts.filter((t) => member(c, t) !== 1);
    if (wrong.length) ease.push(`✗ EASY lists ${wrong.join(', ')} under ${id}, which they don't fit`);
  }
  PUZZLES.forEach((p, pi) => {
    const r = results[pi];
    if (!r.levels) return;
    const k = CALENDAR.indexOf(pi);
    const dayNo = k < 0 ? Infinity : k + 1;
    if (dayNo < EASIER_FROM) return;
    const [id, ...tiles] = p.groups[r.levels.indexOf(1)];
    if (!EASY[id]) ease.push(`✗ Puzzle ${pi + 1}: its Easy group "${catById.get(id).title}" isn't in EASY (categories.mjs)`);
    else {
      const odd = tiles.filter((t) => !EASY[id].includes(t));
      if (odd.length) ease.push(`✗ Puzzle ${pi + 1}: ${odd.join(', ')} not famous enough for its Easy group (EASY in categories.mjs)`);
    }
    const monday = (dayNo - 1) % 7 === 6; // No. 1 was a Tuesday
    const cap = monday ? 1 : 2;
    const traps = new Set(r.herrings.map((h) => h.split(' also fits ')[0]));
    if (traps.size > cap) ease.push(`✗ Puzzle ${pi + 1}: ${traps.size} tiles fit two groups (${[...traps].join(', ')}); at most ${cap}${monday ? ' on a Monday' : ''}`);
  });
  failed += ease.length;
  if (ease.length) console.log('\n' + ease.join('\n'));
}

// Facts: one line per tile, for "About these places" once a puzzle is over.
const PLACE = {
  'Southern Asia': 'South Asia', 'Middle Africa': 'Central Africa', 'Southeast Europe': 'south-east Europe',
  'Southern Europe': 'southern Europe', 'Western Asia': 'western Asia', 'South America': 'South America',
  'Caribbean': 'the Caribbean', 'Australia and New Zealand': 'Oceania', 'Central Europe': 'central Europe',
  'Eastern Africa': 'East Africa', 'Western Europe': 'western Europe', 'Western Africa': 'West Africa',
  'Eastern Europe': 'eastern Europe', 'Central America': 'Central America', 'South-Eastern Asia': 'South-East Asia',
  'Southern Africa': 'southern Africa', 'North America': 'North America', 'Eastern Asia': 'East Asia',
  'Northern Europe': 'northern Europe', 'Northern Africa': 'North Africa', 'Central Asia': 'Central Asia',
  'Melanesia': 'Melanesia, in the Pacific', 'Micronesia': 'Micronesia, in the Pacific', 'Polynesia': 'Polynesia, in the Pacific',
};
const where = (c) => PLACE[c.subregion] || c.region;
const THE = new Set(['United Arab Emirates', 'Bahamas', 'Central African Republic', 'Republic of the Congo', 'Comoros',
  'Dominican Republic', 'United Kingdom', 'Gambia', 'Maldives', 'Marshall Islands', 'Netherlands', 'Philippines',
  'Solomon Islands', 'Seychelles', 'United States']);
const named = (c) => (THE.has(c.name) ? `the ${c.name}` : c.name);
function factFor(tile, cat) {
  const f = FACTS[tile];
  if (typeof f === 'string') return f;
  if (f) {
    const k = [cat.id, ...(cat.types || []), cat.kind, 'default'].find((key) => typeof f[key] === 'string');
    if (k) return f[k];
  }
  const R = readings(tile);
  const wantsCountry = cat.kind === 'country' || (cat.types || []).includes('country');
  const wantsCapital = cat.kind === 'capital'; // not 'US state capitals' etc.: Victoria there is in Canada, not the Seychelles
  const isos = [...new Set(R.countries)];
  const caps = [...new Map(R.capitals.map((x) => [x.iso, x])).values()];
  if (wantsCountry && isos.length === 1) {
    const c = COUNTRIES[isos[0]];
    const n = c.neighbours.length;
    const names = c.neighbours.map((iso) => named(COUNTRIES[iso]));
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
    const line = (borders) => `A ${c.landlocked ? 'landlocked ' : ''}country in ${where(c)}${borders}.${c.capital ? ` Capital: ${c.capital}.` : ''}`;
    const full = line(n === 0 ? ' with no land borders'
      : n === 1 ? ` whose only land neighbour is ${list}`
      : n <= 4 ? `, bordering ${list}` : ` with ${n} land neighbours`);
    return full.length <= 110 ? full : line(` with ${n} land neighbours`);
  }
  if (wantsCapital && caps.length === 1 && !caps[0].alt) {
    const c = COUNTRIES[caps[0].iso];
    return `The capital of ${named(c)}, in ${where(c)}.`;
  }
  return undefined;
}
{
  const missing = new Map();
  const bad = [];
  PUZZLES.forEach((p) => p.groups.forEach(([id, ...tiles]) => {
    const cat = catById.get(id);
    for (const t of tiles) {
      const line = factFor(t, cat);
      if (!line) { if (!missing.has(t)) missing.set(t, new Set()); missing.get(t).add(cat.title); continue; }
      if (line.length > 110) bad.push(`${t}: too long (${line.length})`);
      if (new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( is | was |, )`).test(line)) bad.push(`${t}: repeats its own name (it's shown beside the line)`);
    }
  }));
  const spare = Object.keys(FACTS).filter((k) => !PUZZLES.some((p) => p.groups.some(([, ...ts]) => ts.includes(k))));
  if (spare.length) console.log(`Note: facts.mjs has lines for ${spare.length} tiles not in any puzzle (kept for later).`);
  if (missing.size) {
    failed++;
    console.log(`\n✗ No line in tools/content/facts.mjs for ${missing.size} tiles:`);
    for (const [t, c] of missing) console.log(`    ${t} (${[...c].join('; ')})`);
  }
  if (bad.length) { failed++; console.log(`\n✗ facts.mjs: ${[...new Set(bad)].join('; ')}`); }
}

console.log(`\n${PUZZLES.length} puzzles, ${failed} failing. ${CATEGORIES.length} categories, ${catUse.size} used. ${tileUse.size} distinct tiles.`);
console.log(`Red herrings: ${herringTotal} tiles that truly fit a second group, ${decoyTotal} look-alike decoys.`);
if (overusedCats.length) console.log(`Warning: categories used more than 3 times: ${overusedCats.map(([k, n]) => `${k}×${n}`).join(', ')}`);
if (overusedTiles.length) console.log(`Note: tiles used more than 3 times: ${overusedTiles.map(([k, n]) => `${k}×${n}`).join(', ')}`);

if (failed) process.exit(1);

/* ---------- Schedule: a gentle ramp from Monday to Sunday ---------- */

function difficulty(p, r) {
  const catScore = r.groups.reduce((s, g, i) => s + (g.cat.difficulty ?? r.levels[i]), 0);
  return catScore + 0.9 * r.herrings.length + 0.35 * r.decoys.length + (p.bump || 0);
}

const scored = PUZZLES.map((p, i) => ({ i, p, r: results[i], score: difficulty(p, results[i]) }));

// Once a puzzle has a date it keeps it: tools/content/calendar.mjs lists the puzzle
// (by its position in puzzles.mjs) for each day from EPOCH. Editing a puzzle in place
// keeps its date. New puzzles go after the calendar's last day, in the order written;
// `node tools/check.mjs --extend` adds them to the calendar on the weekly ramp.
const pinned = CALENDAR.map((i) => {
  if (!scored[i]) throw new Error(`calendar.mjs: no puzzle at position ${i}`);
  return scored[i];
});
if (new Set(CALENDAR).size !== CALENDAR.length) throw new Error('calendar.mjs: a puzzle is listed twice');
const unpinned = scored.filter((e) => !CALENDAR.includes(e.i));
let schedule = [...pinned, ...rampSchedule(unpinned, pinned.length)];
if (args.has('--extend') && unpinned.length) {
  writeFileSync(new URL('tools/content/calendar.mjs', ROOT), calendarSource(schedule.map((e) => e.i)));
  console.log(`Added ${unpinned.length} puzzles to tools/content/calendar.mjs.`);
} else if (unpinned.length) {
  console.log(`Note: ${unpinned.length} puzzles are not on the calendar yet. Run with --extend to give them dates.`);
}

function calendarSource(list) {
  const rows = [];
  for (let k = 0; k < list.length; k += 14) rows.push('  ' + list.slice(k, k + 14).join(', ') + ',');
  return `// Which puzzle runs on which day, from No. 1 (EPOCH in check.mjs). Each number is a\n`
    + `// puzzle's position in puzzles.mjs, counting from 0. Generated once; dates already\n`
    + `// published must never change, so only add to the end (node tools/check.mjs --extend).\n\n`
    + `export default [\n${rows.join('\n')}\n];\n`;
}

/**
 * Lay puzzles out on a gentle Monday-to-Sunday ramp, starting on day number `from`
 * (0 = EPOCH). Used for puzzles that don't have a date yet.
 */
function rampSchedule(entries, from) {
  if (!entries.length) return [];
  const startWeekday = (new Date(Date.parse(EPOCH) + from * 86400000).getUTCDay() + 6) % 7; // Monday = 0
  const weeks = Math.floor(entries.length / 7);
  const usable = entries.slice().sort((a, b) => a.score - b.score);
  const bands = Array.from({ length: 7 }, (_, d) => usable.slice(d * weeks, (d + 1) * weeks));
  const extra = usable.slice(weeks * 7);
  const out = [];
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) out.push(bands[(d + startWeekday) % 7][w]);
  return [...out, ...extra];
}

// Avoid the same category on consecutive days.
const cats = (e) => new Set(e.p.groups.map((g) => g[0]));
const clash = (a, b) => a && b && [...cats(a)].some((c) => cats(b).has(c));

const clashes = schedule.filter((e, k) => k > 0 && clash(schedule[k - 1], e)).length;
if (clashes) console.log(`Note: ${clashes} days share a category with the day before.`);

// Each group: [title, level, tiles, hint, note?]. Facts go in a file of their own, in the same order,
// as nobody needs them until a puzzle is over.
const levelOrder = (r) => r.groups.map((g, gi) => ({ g, level: r.levels[gi] })).sort((a, b) => a.level - b.level);
const factsOut = schedule.map(({ r }) => levelOrder(r).map(({ g }) => g.tiles.map((t) => factFor(t, g.cat))));
const out = schedule.map(({ p, r }) => r.groups
  .map((g, gi) => ({ g, level: r.levels[gi] }))
  .sort((a, b) => a.level - b.level)
  .map(({ g, level }) => {
    const title = g.cat.title;
    const hint = hintFor(g.cat.id);
    const note = (p.notes && p.notes[g.id]) || (g.cat.note ? g.cat.note(g.tiles) : undefined);
    return note ? [title, level, g.tiles, hint, note] : [title, level, g.tiles, hint];
  }));

const day = (n) => {
  const [y, m, d] = EPOCH.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

if (!args.has('--check')) {
  const js = `// Generated by tools/check.mjs from tools/content/. Do not edit by hand.\n`
    + `// ${out.length} puzzles, No. 1 = ${EPOCH}. After the last one the cycle repeats.\n`
    + `export const EPOCH = '${EPOCH}';\n`
    + `export const PUZZLES = ${JSON.stringify(out)};\n`;
  writeFileSync(new URL('site/js/puzzles.js', ROOT), js);
  writeFileSync(new URL('site/js/facts.js', ROOT), `// Generated by tools/check.mjs from tools/content/facts.mjs. Do not edit by hand.\n`
    + `// One line per tile, in the same order as puzzles.js, for "About these places".\n`
    + `export const FACTS = ${JSON.stringify(factsOut)};\n`);

  const lines = [`# Borderlines schedule and audit`, ``, `Generated by \`node tools/check.mjs\`. Each puzzle below passed the uniqueness check.`, ``];
  schedule.forEach(({ p, r, score }, k) => {
    const date = day(k);
    const wd = new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
    lines.push(`## No. ${k + 1} · ${wd} ${date} · difficulty ${score.toFixed(1)}`);
    out[k].forEach(([title, level, tiles, hint, note]) => lines.push(`- L${level} **${title}**: ${tiles.join(', ')}${note ? ` (${note})` : ''}. Hint: “${hint}”`));
    if (r.herrings.length) lines.push(`- Traps: ${r.herrings.join('; ')}`);
    if (r.decoys.length) lines.push(`- Decoys: ${r.decoys.join('; ')}`);
    lines.push('');
  });
  writeFileSync(new URL('tools/schedule.md', ROOT), lines.join('\n'));
  console.log(`Wrote site/js/puzzles.js, site/js/facts.js and tools/schedule.md (${out.length} days, ${day(0)} to ${day(out.length - 1)}).`);
}

if (args.has('--report')) {
  schedule.forEach(({ r }, k) => {
    console.log(`\nNo. ${k + 1} ${day(k)}`);
    out[k].forEach(([title, level, tiles]) => console.log(`  L${level} ${title}: ${tiles.join(', ')}`));
    console.log(`  traps: ${r.herrings.join('; ') || '-'}`);
    console.log(`  decoys: ${r.decoys.join('; ') || '-'}`);
  });
}
}
