// Pure game logic: dates, seeded shuffling, guess evaluation, stats and share text.
// No DOM access here, so it can be tested in Node.

// Difficulty levels. The colour only says how hard a group is; it is never a clue to the theme.
export const LEVELS = [
  { key: 'easy', name: 'Easy', hint: 'The most straightforward link', square: '\u{1F7E6}' },
  { key: 'medium', name: 'Medium', hint: 'A little harder', square: '\u{1F7E9}' },
  { key: 'hard', name: 'Hard', hint: 'Takes some thought', square: '\u{1F7E8}' },
  { key: 'hardest', name: 'Hardest', hint: 'The trickiest link', square: '\u{1F7EB}' },
];

export const MAX_MISTAKES = 4;
const DAY_MS = 86400000;

/** Whole days between two calendar dates, ignoring time zones and DST. */
function dayStamp(y, m, d) {
  return Date.UTC(y, m, d) / DAY_MS;
}

/** Puzzle number for a local date (1 = epoch day). Never below 1. */
export function dayNumber(epochISO, now = new Date()) {
  const [ey, em, ed] = epochISO.split('-').map(Number);
  const n = dayStamp(now.getFullYear(), now.getMonth(), now.getDate()) - dayStamp(ey, em - 1, ed) + 1;
  return Math.max(1, Math.round(n));
}

/** Local calendar date for a puzzle number. */
export function dateForDay(epochISO, day) {
  const [ey, em, ed] = epochISO.split('-').map(Number);
  return new Date(ey, em - 1, ed + day - 1);
}

/**
 * How many puzzle numbers saved data moves by when the epoch changes from
 * `fromEpoch` to `toEpoch`: positive when the new epoch is earlier.
 */
export function epochShift(fromEpoch, toEpoch) {
  const stamp = (iso) => { const [y, m, d] = iso.split('-').map(Number); return dayStamp(y, m - 1, d); };
  return Math.round(stamp(fromEpoch) - stamp(toEpoch));
}

/** Renumber saved games (keyed by day) and stats by `shift` days. */
export function shiftSaved(games, stats, shift) {
  const moved = {};
  for (const g of Object.values(games || {})) {
    if (g && Number.isInteger(g.day) && g.day + shift >= 1) moved[g.day + shift] = { ...g, day: g.day + shift };
  }
  const s = stats ? { ...stats } : stats;
  if (s) for (const k of ['lastDay', 'lastWinDay']) if (s[k] > 0) s[k] += shift;
  return { games: moved, stats: s };
}

export function msUntilMidnight(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next - now;
}

export function formatCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (v) => String(v).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/** Small, fast deterministic PRNG. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * The day's starting layout: the same for everyone, and never with three
 * tiles of one group sitting together in a row.
 */
export function initialOrder(puzzle, day) {
  const tiles = puzzle.groups.flatMap((g) => g.tiles);
  const groupOf = groupLookup(puzzle);
  const rand = mulberry32(day * 2654435761);
  let order = shuffle(tiles, rand);
  for (let attempt = 0; attempt < 200; attempt++) {
    let ok = true;
    for (let r = 0; r < 4 && ok; r++) {
      const counts = {};
      for (const t of order.slice(r * 4, r * 4 + 4)) {
        const g = groupOf[t];
        counts[g] = (counts[g] || 0) + 1;
        if (counts[g] >= 3) ok = false;
      }
    }
    if (ok) break;
    order = shuffle(tiles, rand);
  }
  return order;
}

export function groupLookup(puzzle) {
  const map = {};
  puzzle.groups.forEach((g, i) => g.tiles.forEach((t) => { map[t] = i; }));
  return map;
}

export function newGame(puzzle, day) {
  return {
    v: 1,
    day,
    order: initialOrder(puzzle, day),
    selected: [],
    solved: [],      // group indices, in the order they were found
    guesses: [],     // arrays of four tiles, in the order submitted
    mistakes: 0,     // wrong guesses plus hints taken
    hints: [],       // { group, at }: the group hinted, and how many guesses had been made then
    status: 'playing', // 'playing' | 'won' | 'lost'
  };
}

/** True if a saved game is structurally valid for this puzzle. */
export function isValidGame(game, puzzle, day) {
  if (!game || game.v !== 1 || game.day !== day) return false;
  const all = new Set(puzzle.groups.flatMap((g) => g.tiles));
  const arraysOk = ['order', 'selected', 'solved', 'guesses'].every((k) => Array.isArray(game[k]));
  if (!arraysOk) return false;
  if (!game.order.every((t) => all.has(t))) return false;
  if (!game.selected.every((t) => game.order.includes(t))) return false;
  if (!game.solved.every((i) => Number.isInteger(i) && i >= 0 && i < 4)) return false;
  // Games saved before hints existed have none.
  if (game.hints !== undefined && !(Array.isArray(game.hints)
    && game.hints.every((h) => h && Number.isInteger(h.group) && h.group >= 0 && h.group < 4 && Number.isInteger(h.at) && h.at >= 0))) return false;
  const placed = game.order.length + game.solved.length * 4;
  if (game.status === 'playing' && placed !== 16) return false;
  return ['playing', 'won', 'lost'].includes(game.status);
}

/** Where a saved game stands, for the archive: 'won', 'lost', 'started' or 'new'. */
export function progressOf(game) {
  if (!game) return 'new';
  if (game.status === 'won' || game.status === 'lost') return game.status;
  return game.guesses && game.guesses.length ? 'started' : 'new';
}

const keyOf = (tiles) => tiles.slice().sort().join('|');

/**
 * Evaluate a guess of four tiles.
 * Returns { kind: 'duplicate' } | { kind: 'correct', group } |
 *         { kind: 'wrong', oneAway: boolean }
 */
export function evaluateGuess(puzzle, game, tiles) {
  if (game.guesses.some((g) => keyOf(g) === keyOf(tiles))) return { kind: 'duplicate' };
  const groupOf = groupLookup(puzzle);
  const counts = [0, 0, 0, 0];
  tiles.forEach((t) => { counts[groupOf[t]]++; });
  const best = Math.max(...counts);
  if (best === 4) return { kind: 'correct', group: counts.indexOf(4) };
  return { kind: 'wrong', oneAway: best === 3 };
}

/** Apply a guess and return { game, result }. Does not mutate the input. */
export function applyGuess(puzzle, game, tiles) {
  const result = evaluateGuess(puzzle, game, tiles);
  if (result.kind === 'duplicate') return { game, result };
  const next = structuredClone(game);
  next.guesses.push(tiles.slice());
  next.selected = [];
  if (result.kind === 'correct') {
    next.solved.push(result.group);
    const done = new Set(puzzle.groups[result.group].tiles);
    next.order = next.order.filter((t) => !done.has(t));
    if (next.solved.length === 4) next.status = 'won';
  } else {
    next.mistakes += 1;
    if (next.mistakes >= MAX_MISTAKES) {
      next.status = 'lost';
      next.order = [];
    }
  }
  return { game: next, result };
}

/* ---------- Hints ---------- */

/** Hints never cost the last try: one is allowed only while two or more mistakes are left. */
export function hintsAllowed(game) {
  return game.status === 'playing' && MAX_MISTAKES - game.mistakes >= 2;
}

/** Can the hint for this group be taken now? */
export function canHint(game, group) {
  const hints = game.hints || [];
  return hintsAllowed(game) && !game.solved.includes(group) && !hints.some((h) => h.group === group);
}

/** Take a hint for a group. It costs one mistake. Returns the new game, or null if not allowed. */
export function applyHint(game, group) {
  if (!canHint(game, group)) return null;
  const next = structuredClone(game);
  next.hints = [...(game.hints || []), { group, at: game.guesses.length }];
  next.mistakes += 1;
  return next;
}

/** "no mistakes", "2 mistakes", "1 hint", "1 mistake and 2 hints": hints are counted apart from wrong guesses. */
export function costPhrase(game) {
  const h = (game.hints || []).length;
  const m = game.mistakes - h;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (!h) return m ? plural(m, 'mistake') : 'no mistakes';
  return m ? `${plural(m, 'mistake')} and ${plural(h, 'hint')}` : plural(h, 'hint');
}

/* ---------- Stats ---------- */

export function emptyStats() {
  return {
    v: 1,
    played: 0,
    wins: 0,
    currentStreak: 0,
    maxStreak: 0,
    byMistakes: [0, 0, 0, 0], // wins with 0, 1, 2, 3 mistakes
    losses: 0,
    lastDay: 0,      // last puzzle number recorded
    lastWinDay: 0,
  };
}

/** Break a streak that has lapsed (no win yesterday or today). */
export function normaliseStats(stats, today) {
  const s = { ...emptyStats(), ...stats };
  if (s.currentStreak > 0 && s.lastWinDay < today - 1) s.currentStreak = 0;
  return s;
}

export function recordResult(stats, game) {
  const s = { ...emptyStats(), ...stats, byMistakes: [...(stats.byMistakes || [0, 0, 0, 0])] };
  if (s.lastDay >= game.day) return s; // already counted
  s.played += 1;
  s.lastDay = game.day;
  if (game.status === 'won') {
    s.wins += 1;
    s.byMistakes[Math.min(game.mistakes, 3)] += 1;
    s.currentStreak = s.lastWinDay === game.day - 1 ? s.currentStreak + 1 : 1;
    s.lastWinDay = game.day;
    s.maxStreak = Math.max(s.maxStreak, s.currentStreak);
  } else {
    s.losses += 1;
    s.currentStreak = 0;
  }
  return s;
}

/* ---------- Sharing ---------- */

export function shareText(puzzle, game, url) {
  const groupOf = groupLookup(puzzle);
  const square = (gi) => LEVELS[puzzle.groups[gi].level - 1].square;
  const hints = game.hints || [];
  // A hint shows as a bulb beside the colour of the group it was for, where it was taken.
  const hintRows = (at) => hints.filter((h) => h.at === at).map((h) => `\u{1F4A1}${square(h.group)}`);
  const rows = [];
  game.guesses.forEach((g, i) => {
    rows.push(...hintRows(i));
    rows.push(g.map((t) => square(groupOf[t])).join(''));
  });
  rows.push(...hintRows(game.guesses.length));
  const line = game.status === 'won' ? `Solved with ${costPhrase(game)}` : 'Not solved this time';
  return [`Borderlines No. ${game.day}`, line, ...rows, url].filter(Boolean).join('\n');
}
