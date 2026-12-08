// End-to-end checks for Borderlines in a headless browser.
//
//   npm test            (or: node tests/e2e.mjs)
//
// Serves site/ on a local port, then plays the game at several screen sizes in
// light and dark mode: a full win, a loss, sharing, a reload part-way through,
// keyboard-only play, layout (no sideways scroll, no clipped tiles) and colour
// contrast. Screenshots go to test-results/.

import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// require() so a globally installed Playwright (NODE_PATH) also works.
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const ROOT = fileURLToPath(new URL('../site/', import.meta.url));
const OUT = fileURLToPath(new URL('../test-results/', import.meta.url));
const NOW = new Date('2026-12-09T10:00:00'); // a fixed local time, so every run plays the same puzzle

/* ---------- Static server ---------- */

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/`;

/* ---------- Tiny test harness ---------- */

let failures = 0;
let passes = 0;
function check(cond, label) {
  if (cond) passes++;
  else { failures++; console.log(`    ✗ ${label}`); }
}
async function step(name, fn) {
  try { await fn(); } catch (err) { failures++; console.log(`    ✗ ${name}: ${err.message.split('\n')[0]}`); }
}

/* ---------- Helpers that drive the page ---------- */

const answer = (page) => page.evaluate(() => window.__borderlines.puzzle.groups.map((g) => ({ title: g.title, level: g.level, tiles: g.tiles })));
const state = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__borderlines.game)));
const tile = (page, name) => page.locator(`#grid .tile[data-tile="${name.replace(/"/g, '\\"')}"]`);

async function dismissHelp(page) {
  const help = page.locator('#help-dialog');
  if (await help.evaluate((d) => d.open)) await help.locator('.btn-wide[data-close]').click();
  await closed(page, '#help-dialog');
}

/** Dialogs animate out before they close. */
async function closed(page, selector) {
  await page.waitForFunction((sel) => !document.querySelector(sel).open, selector, { timeout: 3000 });
}

/** Stats figures roll into place, so read the value each one is given rather than its text mid-roll. */
const figuresOf = (page) => page.$$eval('#figures dd', (dds) => dds.map((d) => d.dataset.value));

async function guess(page, tiles) {
  for (const t of tiles) await tile(page, t).click();
  await page.locator('#submit-btn').click();
  // Wait for the animation and re-render to finish (Submit re-enables or the game ends).
  await page.waitForFunction(() => {
    const b = window.__borderlines;
    return !b.busy && (b.game.selected.length === 0 || b.game.status !== 'playing');
  });
  await page.waitForTimeout(50);
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Text colour against the nearest opaque background, for every element matching selector. */
async function contrasts(page, selector) {
  return page.$$eval(selector, (nodes) => nodes.filter((n) => n.offsetParent !== null || n.getClientRects().length).map((n) => {
    const parse = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const fg = parse(getComputedStyle(n).color);
    let el = n;
    let bg = null;
    while (el) {
      const c = parse(getComputedStyle(el).backgroundColor);
      if (c.length && (c.length < 4 || c[3] > 0.99)) { bg = c.slice(0, 3); break; }
      el = el.parentElement;
    }
    return { text: n.textContent.trim().slice(0, 30), fg: fg.slice(0, 3), bg: bg || [255, 255, 255] };
  }));
}

/* ---------- Scenarios ---------- */

async function newPage(browser, { name, viewport, scheme, device, reducedMotion = 'no-preference' }) {
  const context = await browser.newContext({
    ...(device ? devices[device] : { viewport, deviceScaleFactor: 1 }),
    colorScheme: scheme,
    reducedMotion,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Start at a fixed time but let it run: GSAP reads Date.now, so a frozen clock would freeze every animation.
  await page.clock.install({ time: NOW });
  // Record what the Web Share API would have been given, instead of opening a share sheet.
  await page.addInitScript(() => {
    if (navigator.share || window.matchMedia('(pointer: coarse)').matches) {
      Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => { window.__shared = data.text; } });
    }
  });
  await page.goto(URL_);
  await page.waitForFunction(() => window.__borderlines && document.querySelectorAll('#grid .tile').length === 16);
  return { context, page, errors, name };
}

async function layoutChecks(page, label) {
  const { scroll, inner, clipped, small } = await page.evaluate(() => {
    const clippedTiles = [...document.querySelectorAll('#grid .tile')].filter((t) => {
      const l = t.firstChild;
      return l.scrollWidth > t.clientWidth || l.scrollHeight > t.clientHeight;
    }).map((t) => t.dataset.tile);
    const targets = [...document.querySelectorAll('button, a')].filter((b) => b.getClientRects().length && !b.closest('dialog:not([open])') && !b.classList.contains('skip-link'));
    const tooSmall = targets.filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((b) => b.id || b.className || b.textContent.trim());
    return { scroll: document.documentElement.scrollWidth, inner: window.innerWidth, clipped: clippedTiles, small: tooSmall };
  });
  check(scroll <= inner, `${label}: no horizontal scroll (scrollWidth ${scroll} > ${inner})`);
  check(clipped.length === 0, `${label}: tile labels fit (${clipped.join(', ')})`);
  check(small.length === 0, `${label}: touch targets at least 44px (${small.join(', ')})`);
}

async function contrastChecks(page, label) {
  const pairs = await contrasts(page, '#grid .tile-label, .btn, .wordmark, .edition, .lede, .tries-label, .colophon p, .band-title, .band-tiles, .band-level, .slot-name, .slot-hint');
  const bad = pairs.filter((p) => contrast(p.fg, p.bg) < 4.5).map((p) => `${p.text} ${contrast(p.fg, p.bg).toFixed(2)}`);
  check(bad.length === 0, `${label}: text contrast at least 4.5:1 (${bad.slice(0, 5).join('; ')})`);
}

async function scenarioWin(browser, opts) {
  const { context, page, errors, name } = await newPage(browser, opts);
  await step(`${name} win`, async () => {
    check(await page.locator('#help-dialog').evaluate((d) => d.open), `${name}: how-to-play opens on first visit`);
    check(await page.evaluate(() => document.activeElement.id === 'help-title'), `${name}: focus starts at the top of how-to-play`);
    await page.waitForTimeout(800); // let the sheet finish coming in
    await page.screenshot({ path: `${OUT}${name}-help.png` });
    await dismissHelp(page);
    await layoutChecks(page, `${name} start`);
    await contrastChecks(page, `${name} start`);
    await page.screenshot({ path: `${OUT}${name}-start.png`, fullPage: true });

    const groups = await answer(page);
    // Selecting a fifth tile is refused.
    const five = groups[0].tiles.concat(groups[1].tiles[0]);
    for (const t of five) await tile(page, t).click();
    check((await state(page)).selected.length === 4, `${name}: only four tiles can be selected`);
    check(/Four at a time/.test(await page.locator('#toast').textContent()), `${name}: says "Four at a time"`);
    await page.locator('#clear-btn').click();
    check((await state(page)).selected.length === 0, `${name}: Deselect clears the selection`);

    // One away, then the same guess again.
    const oneAway = groups[0].tiles.slice(0, 3).concat(groups[1].tiles[0]);
    await guess(page, oneAway);
    check(/One away/.test(await page.locator('#toast').textContent()), `${name}: "One away" after three of four`);
    for (const t of oneAway) await tile(page, t).click();
    await page.locator('#submit-btn').click();
    check(/Already tried/.test(await page.locator('#toast').textContent()), `${name}: repeated guess is not counted`);
    check((await state(page)).mistakes === 1, `${name}: repeated guess costs nothing`);
    await page.locator('#clear-btn').click();

    // Shuffle keeps the same tiles.
    const before = (await state(page)).order.slice().sort().join();
    await page.locator('#shuffle-btn').click();
    check((await state(page)).order.slice().sort().join() === before, `${name}: shuffle keeps the same tiles`);

    // Solve the groups, hardest first, checking the band appears each time.
    const ordered = groups.slice().sort((a, b) => b.level - a.level);
    for (const [n, g] of ordered.entries()) {
      await guess(page, g.tiles);
      check(await page.locator('#solved .band').count() === n + 1, `${name}: band ${n + 1} revealed`);
      if (n === 0) {
        await layoutChecks(page, `${name} after a solve`);
        await contrastChecks(page, `${name} after a solve`);
      }
    }
    const s = await state(page);
    check(s.status === 'won', `${name}: game is won`);
    check(/Solved/.test(await page.locator('#result-title').textContent()), `${name}: result says Solved`);
    await page.waitForFunction(() => document.getElementById('stats-dialog').open, null, { timeout: 5000 });
    const figures = await figuresOf(page);
    check(figures.join() === '1,100,1,1', `${name}: stats show 1 played, 100%, streak 1 (got ${figures.join()})`);
    await page.waitForTimeout(1600); // let the figures finish rolling
    await page.screenshot({ path: `${OUT}${name}-stats.png` });

    // Share from the stats sheet.
    await page.locator('#share-btn-2').click();
    await page.waitForTimeout(100);
    const shared = await page.evaluate(async () => window.__shared || (await navigator.clipboard.readText().catch(() => '')));
    const day = s.day;
    check(shared.startsWith(`Borderlines No. ${day}\nSolved with 1 mistake\n`), `${name}: share text has the puzzle number and outcome`);
    const rows = shared.split('\n').filter((l) => /^[\u{1F7E6}\u{1F7E9}\u{1F7E8}\u{1F7EB}]{4}$/u.test(l));
    check(rows.length === 5, `${name}: share grid has one row per guess (${rows.length})`);
    check(shared.includes(URL_), `${name}: share text links to the game`);
    if (!(await page.evaluate(() => window.__shared))) {
      // Copied rather than shared: the button itself confirms it, since the toast sits behind the open sheet.
      check((await page.locator('#share-btn-2 span').textContent()) === 'Copied', `${name}: share button says Copied`);
    }
    await page.locator('#stats-dialog .close-btn').click();
    await closed(page, '#stats-dialog');
    check(!(await page.locator('#controls').isVisible()) && !(await page.locator('#tries').isVisible()), `${name}: controls are hidden once the game is over`);
    check(await page.locator('#result').isVisible(), `${name}: result panel is shown`);
    await layoutChecks(page, `${name} finished`);
    await page.screenshot({ path: `${OUT}${name}-won.png`, fullPage: true });

    // Reload after finishing: still finished, no second stats entry, no help.
    await page.reload();
    await page.waitForFunction(() => window.__borderlines);
    check(!(await page.locator('#help-dialog').evaluate((d) => d.open)), `${name}: help does not reopen on return`);
    check((await state(page)).status === 'won', `${name}: finished game survives a reload`);
    check((await page.evaluate(() => window.__borderlines.stats.played)) === 1, `${name}: a reload does not count twice`);
  });
  check(errors.length === 0, `${name}: no console errors (${errors.join(' | ')})`);
  await context.close();
}

async function scenarioLossAndReload(browser, opts) {
  const { context, page, errors, name } = await newPage(browser, { ...opts, reducedMotion: 'reduce' });
  await step(`${name} loss`, async () => {
    await dismissHelp(page);
    const groups = await answer(page);

    // Part-way: one group solved, one mistake, two tiles selected; then reload.
    await guess(page, groups[2].tiles);
    const rest = groups.filter((_, i) => i !== 2);
    // Two from one group and one each from the others: a mistake, but not "one away".
    const wrong = (k) => [rest[0].tiles[k % 4], rest[0].tiles[(k + 1) % 4], rest[1].tiles[k % 4], rest[2].tiles[k % 4]];
    await guess(page, wrong(0));
    await tile(page, rest[0].tiles[0]).click();
    await tile(page, rest[1].tiles[0]).click();
    const mid = await state(page);
    await page.reload();
    await page.waitForFunction(() => window.__borderlines && document.querySelectorAll('#grid .tile').length === 12);
    const after = await state(page);
    check(after.solved.join() === mid.solved.join(), `${name}: solved groups survive a reload`);
    check(after.mistakes === mid.mistakes, `${name}: mistakes survive a reload`);
    check(after.selected.join() === mid.selected.join(), `${name}: selection survives a reload`);
    check(await page.locator('#grid .tile[aria-pressed="true"]').count() === 2, `${name}: selected tiles still marked after reload`);
    check((await page.locator('#tries-sr').textContent()).startsWith(`${4 - mid.mistakes} of 4`), `${name}: mistakes left shown after reload`);
    await page.locator('#clear-btn').click();

    // Lose: scattered guesses until the tries run out.
    for (let k = 1; k < 4 && (await state(page)).status === 'playing'; k++) await guess(page, wrong(k));
    const s = await state(page);
    check(s.status === 'lost', `${name}: game is lost after four mistakes`);
    check(/Out of tries/.test(await page.locator('#result-title').textContent()), `${name}: result says Out of tries`);
    check(!(await page.locator('#controls').isVisible()), `${name}: controls are hidden after a loss`);
    check(await page.locator('#solved .band.missed').count() === 3, `${name}: missed groups are revealed`);
    check(await page.locator('#solved .band-missed').count() === 3, `${name}: missed groups are labelled in words`);
    await page.waitForFunction(() => document.getElementById('stats-dialog').open, null, { timeout: 5000 });
    const figures = await figuresOf(page);
    check(figures.join() === '1,0,0,0', `${name}: loss recorded, streak 0 (got ${figures.join()})`);
    await page.locator('#share-btn-2').click();
    await page.waitForTimeout(100);
    const shared = await page.evaluate(async () => window.__shared || (await navigator.clipboard.readText().catch(() => '')));
    check(shared.includes('Not solved this time'), `${name}: share text for a loss`);
    await page.locator('#stats-dialog .close-btn').click();
    await closed(page, '#stats-dialog');
    await layoutChecks(page, `${name} lost`);
    await contrastChecks(page, `${name} lost`);
    await page.screenshot({ path: `${OUT}${name}-lost.png`, fullPage: true });
  });
  check(errors.length === 0, `${name}: no console errors (${errors.join(' | ')})`);
  await context.close();
}

async function scenarioKeyboard(browser, opts) {
  const { context, page, errors, name } = await newPage(browser, { ...opts, reducedMotion: 'reduce' });
  await step(`${name} keyboard`, async () => {
    // The help sheet traps focus; Escape closes it.
    await page.keyboard.press('Escape');
    await closed(page, '#help-dialog').catch(() => {});
    check(!(await page.locator('#help-dialog').evaluate((d) => d.open)), `${name}: Escape closes how-to-play`);

    // Tab from the top reaches the first tile, with a visible focus ring.
    let onTile = false;
    for (let i = 0; i < 8 && !onTile; i++) {
      await page.keyboard.press('Tab');
      onTile = await page.evaluate(() => document.activeElement.classList.contains('tile'));
    }
    check(onTile, `${name}: Tab reaches the grid`);
    const ring = await page.evaluate(() => {
      const cs = getComputedStyle(document.activeElement);
      return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
    });
    check(ring, `${name}: focused tile shows a focus ring`);

    // Pick a group by moving with the arrows and pressing Space.
    const groups = await answer(page);
    const target = groups[0].tiles;
    for (const t of target) {
      const order = (await state(page)).order;
      const from = order.indexOf(await page.evaluate(() => document.activeElement.dataset.tile));
      const to = order.indexOf(t);
      const key = to > from ? 'ArrowRight' : 'ArrowLeft';
      for (let i = 0; i < Math.abs(to - from); i++) await page.keyboard.press(key);
      await page.keyboard.press('Space');
    }
    check((await state(page)).selected.length === 4, `${name}: Space selects tiles`);
    // Tab on to Submit and press Enter.
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement.id === 'submit-btn')) break;
    }
    check(await page.evaluate(() => document.activeElement.id === 'submit-btn'), `${name}: Tab reaches Submit`);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__borderlines.game.solved.length === 1);
    check(true, `${name}: Enter submits`);
    check(await page.evaluate(() => document.activeElement && document.activeElement !== document.body), `${name}: focus is not lost after a solve`);
    // Status messages are announced politely.
    check(await page.locator('.status[aria-live="polite"]').count() === 1, `${name}: live region for feedback`);
  });
  check(errors.length === 0, `${name}: no console errors (${errors.join(' | ')})`);
  await context.close();
}

/* ---------- Run ---------- */

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const runs = [
  { name: 'mobile-light', device: 'iPhone 13 Mini', scheme: 'light' }, // 375 × 812
  { name: 'mobile-dark', device: 'iPhone 13 Mini', scheme: 'dark' },
  { name: 'desktop-light', viewport: { width: 1440, height: 900 }, scheme: 'light' },
  { name: 'desktop-dark', viewport: { width: 1440, height: 900 }, scheme: 'dark' },
  { name: 'small-light', viewport: { width: 320, height: 568 }, scheme: 'light' },
  { name: 'small-dark', viewport: { width: 320, height: 568 }, scheme: 'dark' },
];
for (const run of runs) {
  console.log(run.name);
  await scenarioWin(browser, run);
  await scenarioLossAndReload(browser, { ...run, name: `${run.name}-loss` });
  if (!run.device) await scenarioKeyboard(browser, { ...run, name: `${run.name}-kbd` });
}
await browser.close();
server.close();

console.log(`\n${passes} checks passed, ${failures} failed. Screenshots in test-results/.`);
process.exit(failures ? 1 : 0);
