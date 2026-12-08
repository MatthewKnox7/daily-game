import { EPOCH, PUZZLES } from './puzzles.js';
import {
  LEVELS, MAX_MISTAKES, dayNumber, dateForDay, msUntilMidnight, formatCountdown,
  newGame, isValidGame, applyGuess, shuffle, emptyStats, normaliseStats,
  recordResult, shareText, epochShift, shiftSaved, progressOf, applyHint, hintsAllowed, costPhrase,
} from './logic.js';
import {
  animated, reduceMotion, initMotion, pauseScroll, reveal, intro, press, hop, shake, positions, flip, union,
  morph, rise, odometer, growBars, toastIn, toastOut, dialogIn, dialogOut, resultIn, spotlight, swap, toTop,
} from './motion.js';

/* ---------- Storage (tolerates private mode / disabled storage) ---------- */

const KEYS = {
  games: 'borderlines.games.v1',  // every game started, keyed by puzzle number
  stats: 'borderlines.stats.v1',
  help: 'borderlines.seenHelp',
  epoch: 'borderlines.epoch',     // the start date the saved puzzle numbers count from
  legacyGame: 'borderlines.game.v1', // before the archive: today's game only
};
// Puzzle No. 1 was 7 December until the archive moved it back to 1 December.
const LEGACY_EPOCH = '2026-12-07';
const memory = {};
const store = {
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? null : JSON.parse(raw);
    } catch {
      return memory[key] ?? null;
    }
  },
  set(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  },
  remove(key) {
    delete memory[key];
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

/**
 * Bring saved data up to date: fold the old single saved game into the
 * per-day store, and renumber everything if the start date has moved, so
 * a game played on 8 December is still the 8 December game.
 */
function migrateStorage() {
  const raw = store.get(KEYS.games);
  let saved = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  let stats = store.get(KEYS.stats);
  const legacy = store.get(KEYS.legacyGame);
  if (legacy && Number.isInteger(legacy.day)) saved = { ...saved, [legacy.day]: legacy };
  const hasData = Boolean(legacy || stats || Object.keys(saved).length);
  const from = store.get(KEYS.epoch) || (hasData ? LEGACY_EPOCH : EPOCH);
  const shift = epochShift(from, EPOCH);
  if (shift) ({ games: saved, stats } = shiftSaved(saved, stats, shift));
  if (shift || legacy) {
    store.set(KEYS.games, saved);
    if (stats) store.set(KEYS.stats, stats);
    store.remove(KEYS.legacyGame);
  }
  if (from !== EPOCH || !store.get(KEYS.epoch)) store.set(KEYS.epoch, EPOCH);
  return saved;
}

/* ---------- Helpers ---------- */

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion() ? 0 : ms));
// A four-step difficulty meter: shape, not just colour, says how hard a group is.
const pips = (level) => `<span class="pips" data-level="${level}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
const escapeHTML = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const listJoin = (items) => items.join(', ');

function puzzleForDay(day) {
  const raw = PUZZLES[(day - 1) % PUZZLES.length];
  return {
    groups: raw.map(([title, level, tiles, hint, note]) => ({ title, level, tiles, hint, note })),
  };
}

/* ---------- State ---------- */

const games = migrateStorage();
let today = dayNumber(EPOCH);
let viewing = dayFromURL() ?? today; // the puzzle on the board: today's, or one from the archive
if (viewing >= today || viewing < 1) viewing = today;
let puzzle = puzzleForDay(viewing);
let game = loadGame(viewing, puzzle);
let stats = normaliseStats(store.get(KEYS.stats) || emptyStats(), today);
let busy = false;
let toastTimer = 0;

/** True while an earlier day is on the board. Archive games never touch the stats. */
const isArchive = () => viewing < today;

function loadGame(day, puz) {
  const saved = games[day];
  return isValidGame(saved, puz, day) ? saved : newGame(puz, day);
}
function saveGame() {
  games[game.day] = game;
  store.set(KEYS.games, games);
}

/** A puzzle number in the address (#12), or null. Other anchors, like #board, are not days. */
function dayFromURL() {
  const m = window.location.hash.match(/^#(\d{1,6})$/);
  return m ? Number(m[1]) : null;
}

/* ---------- Rendering ---------- */

const els = {
  edition: $('edition'),
  grid: $('grid'),
  solved: $('solved'),
  legend: $('legend'),
  scalebar: $('scalebar'),
  triesSr: $('tries-sr'),
  tries: $('tries'),
  controls: $('controls'),
  shuffle: $('shuffle-btn'),
  clear: $('clear-btn'),
  submit: $('submit-btn'),
  result: $('result'),
  resultTitle: $('result-title'),
  resultSub: $('result-sub'),
  toast: $('toast'),
  lede: $('lede'),
  editionBtn: $('edition-btn'),
  archiveBar: $('archive-bar'),
  archiveLabel: $('archive-label'),
  hintBtn: $('hint-btn'),
  hintNotes: $('hint-notes'),
};

const longDate = (day) => dateForDay(EPOCH, day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

function renderEdition() {
  const date = dateForDay(EPOCH, viewing);
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const dayMonth = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  // The weekday is dropped on narrow screens (CSS) so the line never cuts off.
  els.edition.innerHTML = `No. ${viewing} · <span class="weekday">${weekday} </span>${dayMonth}`;
  els.editionBtn.setAttribute('aria-label', `No. ${viewing}, ${longDate(viewing)}. Open the archive`);
  els.archiveBar.hidden = !isArchive();
  // "From the" drops on the narrowest screens (CSS); screen readers also hear the day.
  els.archiveLabel.innerHTML = isArchive()
    ? `<span class="archive-from">From the </span>archive<span class="visually-hidden">: No. ${viewing}, ${longDate(viewing)}</span>`
    : '';
}

function bandHTML(group, { missed = false, reveal = false, gi = -1 } = {}) {
  const lv = LEVELS[group.level - 1];
  const note = group.note ? `<span class="band-note">${escapeHTML(group.note)}</span>` : '';
  // Once the puzzle is over, a band opens "About these places" (never during play: it would give groups away).
  const learn = game.status !== 'playing' && gi >= 0
    ? `<button type="button" class="band-learn" data-learn="${gi}" aria-haspopup="dialog">About these places<span class="visually-hidden">: ${escapeHTML(group.title)}</span></button>`
    : '';
  const missedTag = missed ? '<span class="band-missed"> · not found</span>' : '';
  return `<div class="band band-${group.level}${missed ? ' missed' : ''}${reveal ? ' reveal' : ''}" role="group" aria-label="${lv.name}: ${escapeHTML(group.title)}${missed ? ', not found' : ''}">
    <span class="band-level">${pips(group.level)}${lv.name}${missedTag}</span>
    <span class="band-title">${escapeHTML(group.title)}</span>
    <span class="band-tiles">${escapeHTML(listJoin(group.tiles))}</span>
    ${note}
    ${learn}
  </div>`;
}

/** Groups to show as bands: solved ones, then (after a loss) the rest. */
function shownGroups() {
  const shown = game.solved.map((i) => ({ i, missed: false }));
  if (game.status === 'lost') {
    [0, 1, 2, 3]
      .filter((i) => !game.solved.includes(i))
      .sort((a, b) => puzzle.groups[a].level - puzzle.groups[b].level)
      .forEach((i) => shown.push({ i, missed: true }));
  }
  return shown;
}

function renderKey(revealIndex = -1) {
  const shown = shownGroups();

  // Mobile: bands stacked above the grid, in the order found.
  els.solved.innerHTML = shown
    .map(({ i, missed }) => bandHTML(puzzle.groups[i], { missed, reveal: i === revealIndex, gi: i }))
    .join('');

  // Desktop: a map key with one slot per level.
  const byLevel = [1, 2, 3, 4].map((lvl) => {
    const gi = puzzle.groups.findIndex((g) => g.level === lvl);
    const s = shown.find((x) => x.i === gi);
    if (s) return bandHTML(puzzle.groups[gi], { missed: s.missed, reveal: gi === revealIndex, gi });
    const lv = LEVELS[lvl - 1];
    const hint = hintedText(gi);
    const sub = hint
      ? `<span class="slot-hint hint-text"><span class="visually-hidden">Hint: </span>${escapeHTML(hint)}</span>`
      : '<span class="slot-hint">Not found yet</span>';
    return `<div class="slot band-${lvl}${hint ? ' hinted' : ''}">
      <span class="slot-swatch">${pips(lvl)}</span>
      <span><span class="slot-name">${lv.name}</span>${sub}</span>
    </div>`;
  });
  els.legend.innerHTML = `<h2 class="key-heading">Key</h2>${byLevel.join('')}`;

  // Mobile: hints taken for groups not yet found, in level order.
  const notes = [1, 2, 3, 4]
    .map((lvl) => puzzle.groups.findIndex((g) => g.level === lvl))
    .filter((gi) => hintedText(gi) && !shown.some((x) => x.i === gi))
    .map((gi) => {
      const lv = LEVELS[puzzle.groups[gi].level - 1];
      return `<li class="band-${puzzle.groups[gi].level}"><span class="hint-level">${pips(puzzle.groups[gi].level)}${lv.name}</span>
        <span class="hint-text"><span class="visually-hidden">hint: </span>${escapeHTML(hintedText(gi))}</span></li>`;
    });
  els.hintNotes.innerHTML = notes.join('');
  els.hintNotes.hidden = !notes.length || game.status !== 'playing';
}

/** The hint for a group, if one has been taken and the group is still unsolved. */
function hintedText(gi) {
  if (game.status !== 'playing' || game.solved.includes(gi)) return '';
  return (game.hints || []).some((h) => h.group === gi) ? puzzle.groups[gi].hint : '';
}

function renderGrid() {
  const focusedTile = document.activeElement?.dataset?.tile;
  els.grid.innerHTML = '';
  const frag = document.createDocumentFragment();
  game.order.forEach((tile, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile';
    b.dataset.tile = tile;
    b.setAttribute('aria-pressed', String(game.selected.includes(tile)));
    b.tabIndex = -1;
    const span = document.createElement('span');
    span.className = 'tile-label';
    span.lang = 'en';
    span.textContent = tile;
    b.append(span);
    frag.append(b);
    if (idx === 0) b.tabIndex = 0;
  });
  els.grid.append(frag);
  const tiles = [...els.grid.children];
  const keep = tiles.find((t) => t.dataset.tile === focusedTile);
  if (keep) {
    tiles.forEach((t) => { t.tabIndex = -1; });
    keep.tabIndex = 0;
    keep.focus({ preventScroll: true });
  }
  fitTiles();
}

/** Shrink long names until they fit inside their tile. */
function fitTiles() {
  const tiles = [...els.grid.children];
  if (!tiles.length) return;
  const base = parseFloat(getComputedStyle(tiles[0]).fontSize) || 16;
  const max = Math.min(base * 1.06, window.innerWidth < 420 ? 15.5 : 18);
  for (const tile of tiles) {
    const label = tile.firstChild;
    let size = max;
    label.style.setProperty('--fs', `${size}px`);
    const room = () => ({ w: tile.clientWidth - 8, h: tile.clientHeight - 6 });
    let guard = 0;
    while (guard++ < 30 && size > 9.5) {
      const { w, h } = room();
      if (label.scrollWidth <= w && label.scrollHeight <= h) break;
      size -= 0.5;
      label.style.setProperty('--fs', `${size}px`);
    }
  }
}

function renderTries() {
  const left = MAX_MISTAKES - game.mistakes;
  [...els.scalebar.children].forEach((seg, i) => seg.classList.toggle('used', i >= left));
  els.triesSr.textContent = `${left} of ${MAX_MISTAKES}`;
}

function renderControls() {
  const playing = game.status === 'playing';
  els.controls.hidden = !playing;
  els.tries.hidden = !playing;
  els.lede.hidden = !playing;
  els.shuffle.disabled = busy;
  els.clear.disabled = busy || game.selected.length === 0;
  els.submit.disabled = busy || game.selected.length !== 4;
  els.hintBtn.disabled = busy;
}

function renderResult() {
  const done = game.status !== 'playing';
  els.result.hidden = !done;
  if (!done) return;
  const archive = isArchive();
  $('result-stats-btn').hidden = archive;
  $('result-archive-btn').hidden = !archive;
  $('result-countdown').hidden = archive;
  $('result-more').hidden = archive;
  if (game.status === 'won') {
    // A hint counts as a mistake, so a game with hints is never flawless.
    els.resultTitle.textContent = game.mistakes === 0 ? 'Flawless' : 'Solved';
    els.resultSub.textContent = game.mistakes === 0 ? 'All four groups, no mistakes.' : `All four groups, with ${costPhrase(game)}.`;
  } else {
    els.resultTitle.textContent = 'Out of tries';
    els.resultSub.textContent = `You found ${game.solved.length} of 4 groups. The ones you missed are marked “not found”.`;
  }
}

function render(opts = {}) {
  renderEdition();
  renderKey(opts.revealIndex);
  renderGrid();
  renderTries();
  renderControls();
  renderResult();
}

/* ---------- Feedback ---------- */

function toast(message, ms = 1800) {
  clearTimeout(toastTimer);
  const wasHidden = els.toast.hidden;
  els.toast.hidden = false;
  els.toast.textContent = message;
  if (wasHidden) toastIn(els.toast);
  toastTimer = setTimeout(async () => {
    await toastOut(els.toast);
    els.toast.hidden = true;
    els.toast.textContent = '';
  }, ms);
}

/* ---------- Actions ---------- */

function toggleTile(tile) {
  if (game.status !== 'playing' || busy) return;
  const i = game.selected.indexOf(tile);
  if (i >= 0) {
    game.selected.splice(i, 1);
  } else if (game.selected.length < 4) {
    game.selected.push(tile);
  } else {
    toast('Four at a time');
    return;
  }
  saveGame();
  const btn = els.grid.querySelector(`[data-tile="${CSS.escape(tile)}"]`);
  if (btn) {
    btn.setAttribute('aria-pressed', String(game.selected.includes(tile)));
    press(btn);
  }
  renderControls();
}

function doShuffle() {
  if (game.status !== 'playing' || busy) return;
  const before = positions(tileEls());
  game.order = shuffle(game.order);
  saveGame();
  renderGrid();
  flip(tileEls(), before, { duration: 0.6, stagger: 0.012 });
  toast('Shuffled', 900);
}

const tileEls = () => [...els.grid.querySelectorAll('.tile')];
const visibleBand = (groupIndex) => {
  const title = puzzle.groups[groupIndex].title;
  return [...document.querySelectorAll('#solved .band, #legend .band')]
    .find((b) => b.offsetParent !== null && b.querySelector('.band-title')?.textContent === title);
};

function doClear() {
  if (busy) return;
  game.selected = [];
  saveGame();
  renderGrid();
  renderControls();
}

async function doSubmit() {
  if (game.status !== 'playing' || busy || game.selected.length !== 4) return;
  const tiles = game.selected.slice();
  const { game: next, result } = applyGuess(puzzle, game, tiles);

  if (result.kind === 'duplicate') {
    toast('Already tried that one');
    return;
  }

  busy = true;
  renderControls();
  const buttons = tiles.map((t) => els.grid.querySelector(`[data-tile="${CSS.escape(t)}"]`)).filter(Boolean);

  if (result.kind === 'correct') {
    const g = puzzle.groups[result.group];
    if (animated()) {
      try {
        await hop(buttons);
        // The four tiles glide into the top row...
        const before = positions(tileEls());
        game.order = [...tiles, ...game.order.filter((t) => !tiles.includes(t))];
        game.order.forEach((t) => els.grid.append(els.grid.querySelector(`[data-tile="${CSS.escape(t)}"]`)));
        await flip(tileEls(), before, { duration: 0.5 });
        // ...then that row becomes the group's band, and the rest close up.
        const row = union(buttons.map((b) => b.getBoundingClientRect()));
        // The controls below the grid move up with the tiles rather than jumping ahead of them.
        const below = [els.tries, els.controls];
        const rest = positions([...tileEls().filter((b) => !tiles.includes(b.dataset.tile)), ...below]);
        game = next;
        saveGame();
        render();
        focusAfterChange();
        await Promise.all([morph(visibleBand(result.group), row), flip([...tileEls(), ...below], rest, { duration: 0.5 })]);
      } finally {
        game = next;
        busy = false;
      }
      renderControls();
    } else {
      game = next;
      saveGame();
      busy = false;
      render({ revealIndex: result.group });
      focusAfterChange();
    }
    toast(`${LEVELS[g.level - 1].name}: ${g.title}`, 1600);
    if (game.status === 'won') await finish();
  } else {
    if (animated()) await shake(buttons);
    else {
      buttons.forEach((b) => b.classList.add('shake'));
      await wait(380);
      buttons.forEach((b) => b.classList.remove('shake'));
    }
    game = next;
    saveGame();
    const left = MAX_MISTAKES - game.mistakes;
    busy = false;
    if (game.status === 'lost') {
      toast('Out of tries', 1600);
      await revealRemaining();
      await finish();
    } else {
      const lead = result.oneAway ? 'One away' : 'Not a group';
      toast(`${lead}. ${left} ${left === 1 ? 'mistake' : 'mistakes'} left`, 2000);
      render();
    }
  }
}

async function revealRemaining() {
  busy = true;
  render();
  const missed = [...document.querySelectorAll('#solved .band, #legend .band')]
    .filter((b) => b.offsetParent !== null && b.classList.contains('missed'));
  await (animated() ? rise(missed) : wait(300));
  busy = false;
}

// Re-rendering removes the solved tiles and disables Submit, which can strand
// keyboard focus on <body> or a disabled button. Move it to the first tile then.
function focusAfterChange() {
  const active = document.activeElement;
  const stranded = !active || active === document.body || (active === els.submit && els.submit.disabled);
  const first = els.grid.querySelector('.tile');
  if (stranded && first) first.focus({ preventScroll: true });
}

async function finish() {
  const day = game.day;
  loadFacts().catch(() => {});
  const daily = !isArchive();
  if (daily) {
    stats = recordResult(stats, game);
    store.set(KEYS.stats, stats);
  }
  render();
  resultIn(els.result);
  await wait(250);
  els.resultTitle.focus({ preventScroll: true });
  reveal(els.result);
  if (!daily) return;
  await wait(1100);
  if (viewing === day) openStats();
}

/* ---------- Hints ---------- */

const hintDialog = $('hint-dialog');

function renderHints(revealed = -1) {
  const left = MAX_MISTAKES - game.mistakes;
  $('hint-left').textContent = `${left} ${left === 1 ? 'mistake' : 'mistakes'} left`;
  const allowed = hintsAllowed(game);
  $('hint-list').innerHTML = [1, 2, 3, 4].map((lvl) => {
    const gi = puzzle.groups.findIndex((g) => g.level === lvl);
    const g = puzzle.groups[gi];
    const lv = LEVELS[lvl - 1];
    let body;
    if (game.solved.includes(gi)) {
      body = `<span class="hint-found">Found: ${escapeHTML(g.title)}</span>`;
    } else if ((game.hints || []).some((h) => h.group === gi)) {
      body = `<p class="hint-text${gi === revealed ? ' reveal' : ''}" tabindex="-1" data-hint="${gi}">${escapeHTML(g.hint)}</p>`;
    } else {
      body = `<button type="button" class="btn hint-take" data-group="${gi}"${allowed ? '' : ' disabled'}
        aria-label="Show the ${lv.name} hint. Costs a mistake">Show hint</button>`;
    }
    return `<li class="hint-row band-${lvl}">
      <span class="slot-swatch">${pips(lvl)}</span>
      <span class="hint-body"><span class="slot-name">${lv.name}</span>${body}</span>
    </li>`;
  }).join('');
  const offer = [0, 1, 2, 3].some((gi) => !game.solved.includes(gi) && !(game.hints || []).some((h) => h.group === gi));
  $('hint-last').hidden = allowed || !offer;
}

function openHints() {
  if (game.status !== 'playing' || busy) return;
  renderHints();
  openDialog(hintDialog);
}

function takeHint(group) {
  const next = applyHint(game, group);
  if (!next) return;
  game = next;
  saveGame();
  renderHints(group);
  renderKey();
  renderTries();
  hintDialog.querySelector(`[data-hint="${group}"]`)?.focus();
}

/* ---------- About these places ---------- */

const learnDialog = $('learn-dialog');
let factsPromise = null;
/** One line per tile, loaded only once a puzzle is over. */
function loadFacts() {
  factsPromise ||= import('./facts.js').then((m) => m.FACTS).catch((err) => { factsPromise = null; throw err; });
  return factsPromise;
}

function renderLearn(facts, gi, animate = false) {
  $('learn-tabs').innerHTML = puzzle.groups.map((g, i) => {
    const lv = LEVELS[g.level - 1];
    return `<button type="button" class="learn-tab band-${g.level}" data-learn-tab="${i}" aria-pressed="${i === gi}">
      <span class="slot-swatch">${pips(g.level)}</span><span class="learn-tab-name">${lv.name}</span></button>`;
  }).join('');
  const g = puzzle.groups[gi];
  const lines = facts[gi] || [];
  $('learn-group').innerHTML = `<div class="learn-card band-${g.level}${animate ? ' reveal' : ''}">
      <h3 class="learn-title">${escapeHTML(g.title)}</h3>
      ${g.note ? `<p class="learn-note">${escapeHTML(g.note)}</p>` : ''}
      <dl class="learn-list">${g.tiles.map((t, i) => `<div class="learn-row"><dt>${escapeHTML(t)}</dt><dd>${escapeHTML(lines[i] || '')}</dd></div>`).join('')}</dl>
    </div>`;
}

async function openLearn(gi = 0) {
  if (game.status === 'playing' || busy) return;
  let all;
  try {
    all = await loadFacts();
  } catch {
    toast('Couldn’t load the place notes. Check your connection and try again.', 2600);
    return;
  }
  if (game.status === 'playing') return; // the day changed while loading
  const facts = all[(viewing - 1) % all.length];
  learnDialog.dataset.group = String(gi);
  renderLearn(facts, gi);
  openDialog(learnDialog);
  learnDialog.facts = facts;
}

learnDialog.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-learn-tab]');
  if (!tab || !learnDialog.facts) return;
  const gi = Number(tab.dataset.learnTab);
  renderLearn(learnDialog.facts, gi, true);
  learnDialog.querySelector(`[data-learn-tab="${gi}"]`)?.focus();
});
document.addEventListener('click', (e) => {
  const band = e.target.closest('[data-learn]');
  if (band) openLearn(Number(band.dataset.learn));
  else if (e.target.closest('[data-learn-open]')) openLearn(0);
});

/* ---------- Sharing ---------- */

function shareURL() {
  const { origin, pathname } = window.location;
  if (!origin.startsWith('http')) return '';
  // An archive result links to that puzzle; today's links to the game.
  return origin + pathname.replace(/index\.html$/, '') + (isArchive() ? `#${game.day}` : '');
}

async function doShare(event) {
  if (game.status === 'playing') return;
  const btn = event && event.currentTarget;
  const text = shareText(puzzle, game, shareURL());
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (navigator.share && coarse) {
    try {
      await navigator.share({ text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  if (await copyText(text)) {
    toast('Result copied to clipboard');
    confirmCopied(btn);
  } else toast('Could not copy. Try again?');
}

/** The button says "Copied" for a moment too: the toast can sit behind an open dialog. */
function confirmCopied(btn) {
  const label = btn && btn.querySelector('span');
  if (!label) return;
  clearTimeout(btn.copiedTimer);
  if (!btn.dataset.label) btn.dataset.label = label.textContent;
  btn.style.minWidth = `${btn.offsetWidth}px`; // keep the button's width, so nothing beside it shifts
  label.textContent = 'Copied';
  btn.classList.add('copied');
  btn.copiedTimer = setTimeout(() => {
    label.textContent = btn.dataset.label;
    btn.classList.remove('copied');
    btn.style.minWidth = '';
  }, 1800);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

/* ---------- Dialogs ---------- */

const helpDialog = $('help-dialog');
const statsDialog = $('stats-dialog');
const archiveDialog = $('archive-dialog');

function openDialog(dlg) {
  if (dlg.open) return;
  if (typeof dlg.showModal === 'function') dlg.showModal();
  else dlg.setAttribute('open', '');
  pauseScroll(true);
  dialogIn(dlg);
}
async function closeDialog(dlg) {
  if (!dlg.open || dlg.classList.contains('closing')) return;
  await dialogOut(dlg);
  if (typeof dlg.close === 'function') dlg.close();
  else dlg.removeAttribute('open');
}

function renderLevelsList() {
  $('levels-list').innerHTML = LEVELS.map((lv, i) => `<li class="band-${i + 1}">
    <span class="slot-swatch">${pips(i + 1)}</span>
    <span><span class="slot-name">${lv.name}</span><span class="slot-hint">${lv.hint}</span></span>
  </li>`).join('');
}

function renderStats() {
  const s = normaliseStats(stats, today);
  const winPct = s.played ? Math.round((s.wins / s.played) * 100) : 0;
  const figures = [
    ['Played', s.played],
    ['Win %', winPct],
    ['Current streak', s.currentStreak],
    ['Best streak', s.maxStreak],
  ];
  $('figures').innerHTML = figures.map(([k]) => `<div><dt>${k}</dt><dd></dd></div>`).join('');
  $('figures').querySelectorAll('dd').forEach((dd, i) => odometer(dd, figures[i][1], 0.1 + i * 0.06));

  // Highlight today's result, never an archive game's.
  const g = isArchive() ? null : game;
  const rows = [
    ['None', s.byMistakes[0], g?.status === 'won' && g.mistakes === 0],
    ['One', s.byMistakes[1], g?.status === 'won' && g.mistakes === 1],
    ['Two', s.byMistakes[2], g?.status === 'won' && g.mistakes === 2],
    ['Three', s.byMistakes[3], g?.status === 'won' && g.mistakes === 3],
    ['Unsolved', s.losses, g?.status === 'lost'],
  ];
  const top = Math.max(1, ...rows.map((r) => r[1]));
  $('dist').innerHTML = rows.map(([label, n, isToday]) => {
    const w = Math.max(8, Math.round((n / top) * 100));
    const sr = isToday ? ' (today)' : '';
    return `<li class="${isToday ? 'today' : ''}"><span class="dist-label">${label}</span><span class="dist-bar" style="--w:${w}%">${n}<span class="visually-hidden"> ${n === 1 ? 'puzzle' : 'puzzles'}${sr}</span></span></li>`;
  }).join('');

  growBars([...$('dist').querySelectorAll('.dist-bar')]);

  $('share-btn-2').hidden = !g || g.status === 'playing';
}

function openStats() {
  renderStats();
  openDialog(statsDialog);
}

/* ---------- Countdown & day rollover ---------- */

function tick() {
  const text = formatCountdown(msUntilMidnight());
  $('countdown').textContent = text;
  $('countdown-2').textContent = text;
  const now = dayNumber(EPOCH);
  if (now === today) return;
  if (isArchive()) {
    // Midnight passed while playing an old puzzle: leave it on the board.
    today = now;
    stats = normaliseStats(store.get(KEYS.stats) || emptyStats(), today);
  } else if (game.status !== 'playing') {
    startDay(now);
  }
}

function startDay(day) {
  today = day;
  viewing = day;
  puzzle = puzzleForDay(viewing);
  game = loadGame(viewing, puzzle);
  stats = normaliseStats(store.get(KEYS.stats) || emptyStats(), today);
  render();
}

/* ---------- Archive ---------- */

/** Put another day's puzzle on the board. Days from today on mean today's puzzle. */
function openDay(day, { push = true } = {}) {
  if (busy) return false;
  today = dayNumber(EPOCH);
  const target = Number.isInteger(day) && day >= 1 && day < today ? day : today;
  // Keep the address in step: #12 for an archive puzzle, nothing for today's.
  const hash = target < today ? `#${target}` : '';
  if (window.location.hash !== hash) {
    const url = hash || window.location.pathname + window.location.search;
    if (push) history.pushState(null, '', url);
    else history.replaceState(null, '', url); // e.g. a link to a day still to come
  }
  if (target === viewing) return false;
  viewing = target;
  puzzle = puzzleForDay(viewing);
  game = loadGame(viewing, puzzle);
  stats = normaliseStats(store.get(KEYS.stats) || emptyStats(), today);
  render();
  toTop();
  swap([els.archiveBar, ...document.querySelectorAll('#solved .band, #legend > *'), ...tileEls(), els.result]
    .filter((el) => el && el.getClientRects().length));
  // Move focus to the new puzzle, saying where it is from.
  const where = isArchive() ? els.archiveLabel : els.grid.querySelector('.tile') || els.resultTitle;
  where?.focus({ preventScroll: true });
  return true;
}

const STATUS_WORDS = { won: 'solved', lost: 'not solved', started: 'started', new: 'not played yet' };

function renderArchive() {
  const latest = dayNumber(EPOCH); // may be ahead of `today` if a game was left running over midnight
  const days = Array.from({ length: latest }, (_, i) => i + 1);
  const progress = (d) => progressOf(games[d] && isValidGame(games[d], puzzleForDay(d), d) ? games[d] : null);
  const solved = days.filter((d) => progress(d) === 'won').length;
  $('archive-tally').textContent = `${solved} of ${latest} solved`;

  // One calendar per month, newest first, with weeks running Monday to Sunday.
  const months = new Map();
  for (const d of days) {
    const date = dateForDay(EPOCH, d);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    if (!months.has(key)) months.set(key, { date, days: [] });
    months.get(key).days.push(d);
  }
  const heads = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l) => `<span>${l}</span>`).join('');
  $('months').innerHTML = [...months.values()].reverse().map(({ date, days: list }) => {
    const title = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const first = dateForDay(EPOCH, list[0]);
    const offset = (first.getDay() + 6) % 7; // Monday = 0
    const lastOfMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells = list.map((d, i) => {
      const p = progress(d);
      const isToday = d === latest;
      const classes = ['day', p, isToday ? 'is-today' : '', d === viewing ? 'is-current' : ''].filter(Boolean).join(' ');
      const label = `No. ${d}, ${longDate(d)}: ${isToday ? `today’s puzzle, ${STATUS_WORDS[p]}` : STATUS_WORDS[p]}`;
      const start = i === 0 && offset ? ` style="grid-column-start:${offset + 1}"` : '';
      return `<li${start}><button type="button" class="${classes}" data-day="${d}" aria-label="${label}"${d === viewing ? ' aria-current="date"' : ''}>${dateForDay(EPOCH, d).getDate()}</button></li>`;
    });
    // The rest of this month, still to come.
    const lastDate = dateForDay(EPOCH, list[list.length - 1]).getDate();
    for (let n = lastDate + 1; n <= lastOfMonth; n++) cells.push(`<li aria-hidden="true"><span class="day future">${n}</span></li>`);
    return `<section class="month" aria-label="${title}">
      <h3 class="month-title">${title}</h3>
      <div class="cal-head" aria-hidden="true">${heads}</div>
      <ol class="cal">${cells.join('')}</ol>
    </section>`;
  }).join('');
}

function openArchive() {
  if (busy) return;
  renderArchive();
  openDialog(archiveDialog);
}

/* ---------- Keyboard navigation in the grid ---------- */

function onGridKey(e) {
  const tiles = [...els.grid.querySelectorAll('.tile')];
  const i = tiles.indexOf(document.activeElement);
  if (i < 0) return;
  let j = i;
  switch (e.key) {
    case 'ArrowRight': j = Math.min(tiles.length - 1, i + 1); break;
    case 'ArrowLeft': j = Math.max(0, i - 1); break;
    case 'ArrowDown': j = i + 4 < tiles.length ? i + 4 : i; break;
    case 'ArrowUp': j = i - 4 >= 0 ? i - 4 : i; break;
    case 'Home': j = 0; break;
    case 'End': j = tiles.length - 1; break;
    default: return;
  }
  e.preventDefault();
  tiles[i].tabIndex = -1;
  tiles[j].tabIndex = 0;
  tiles[j].focus();
}

/* ---------- Wire up ---------- */

els.grid.addEventListener('click', (e) => {
  const btn = e.target.closest('.tile');
  if (!btn) return;
  [...els.grid.children].forEach((t) => { t.tabIndex = -1; });
  btn.tabIndex = 0;
  toggleTile(btn.dataset.tile);
});
els.grid.addEventListener('keydown', onGridKey);
els.shuffle.addEventListener('click', doShuffle);
els.clear.addEventListener('click', doClear);
els.submit.addEventListener('click', doSubmit);
els.hintBtn.addEventListener('click', openHints);
$('hint-list').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-group]');
  if (btn && !btn.disabled) takeHint(Number(btn.dataset.group));
});
$('share-btn').addEventListener('click', doShare);
$('share-btn-2').addEventListener('click', doShare);
$('result-stats-btn').addEventListener('click', openStats);
$('help-btn').addEventListener('click', () => openDialog(helpDialog));
$('stats-btn').addEventListener('click', openStats);
els.editionBtn.addEventListener('click', openArchive);
$('today-btn').addEventListener('click', () => openDay(today));
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-open-archive]')) openArchive();
});
$('months').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-day]');
  if (!btn) return;
  await closeDialog(archiveDialog);
  openDay(Number(btn.dataset.day));
});
// Back and forward move between days opened from the archive.
window.addEventListener('popstate', () => {
  const day = dayFromURL();
  if (day === null && window.location.hash) return; // an in-page anchor such as #board
  openDay(day ?? today, { push: false });
});

const dialogs = [helpDialog, statsDialog, archiveDialog, hintDialog, learnDialog];
for (const dlg of dialogs) {
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeDialog(dlg);
    else if (e.target === dlg) closeDialog(dlg); // click on the backdrop
  });
}
for (const dlg of dialogs) {
  // Escape closes with the same animation as the close button.
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(dlg); }
  });
  dlg.addEventListener('close', () => pauseScroll(false));
}
helpDialog.addEventListener('close', () => store.set(KEYS.help, true));

let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(fitTiles, 100);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
if (document.fonts?.ready) document.fonts.ready.then(fitTiles);

// A link to today's (or a future) puzzle number just opens today's puzzle.
if (dayFromURL() !== null && !isArchive()) history.replaceState(null, '', window.location.pathname + window.location.search);

initMotion();
renderLevelsList();
render();
if (game.status !== 'playing') loadFacts().catch(() => {});
intro({ boundary: document.querySelector('.boundary'), brand: document.querySelector('.brand'), tiles: tileEls() });
spotlight(els.grid);
tick();
setInterval(tick, 1000);

if (!store.get(KEYS.help) && game.guesses.length === 0) openDialog(helpDialog);

if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

// Exposed for automated tests only.
window.__borderlines = {
  get game() { return game; }, get puzzle() { return puzzle; }, get stats() { return stats; }, get busy() { return busy; },
  get today() { return today; }, get viewing() { return viewing; },
};
