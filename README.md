# Borderlines

A daily geography puzzle. Sixteen places (countries, capitals, rivers, islands, mountain ranges, seas) hide four groups of four. Find what links them before you make four mistakes.

Everyone gets the same puzzle each day, and a new one starts at local midnight. It is a static site: no accounts, no tracking, no ads, and it works offline once loaded.

## How to play

- Select four tiles you think belong together, then press **Submit**.
- A correct group is revealed with its theme. A wrong one costs a mistake. You have four.
- **One away** means three of your four belong to the same group.
- Many tiles look as if they fit two groups, but only one arrangement works.
- Stuck? **Hint** gives a nudge towards one group's theme without naming it. Each hint costs a mistake, and there are none on your last try.

Each puzzle has one group at each of four difficulty levels. A solved group shows its level as a colour, a small four-bar meter and a word, so colour is never the only cue. The colours only say how hard a group is: they are never a clue to the theme.

| Level | Colour | Share square |
| --- | --- | --- |
| Easy | blue | 🟦 |
| Medium | green | 🟩 |
| Hard | yellow | 🟨 |
| Hardest | brown | 🟫 |

Puzzles get a little harder from Monday to Sunday.

**Example.** *African rivers*: Nile, Congo, Zambezi, Niger. The trap: Niger is also a landlocked country, and Congo is the name of two countries.

**Archive.** Tap the date under the title to open a calendar of every puzzle so far, back to No. 1 on 1 December 2026. Solved days are inked in, unsolved ones hatched, and started ones marked with a dot. Pick a day to play it or look back at how you did. Archive games are saved separately and don't count towards your statistics or streak. An archive puzzle has its own address (for example `#7` for No. 7), so the browser's Back button works and an archive result shares a link to that day.

**Hints.** The Hint button opens a sheet with one hint per difficulty level. Taking one costs a mistake (so a game with a hint is never "Flawless", and counts with its mistakes in the statistics), and the hint stays on the board until that group is found. Hints are written in `tools/content/hints.mjs`, one per category, and the checker refuses any hint that shares a word with its group's title or names one of the puzzle's tiles.

**About these places.** Once a puzzle is over, won or lost, tap any group (or **Read about them** under the result) for one line about each of its places. The Okavango, for example, is a "River that never reaches the sea: it spreads into a vast swampy delta in Botswana." It never appears during play, so it can't make a puzzle easier, but next time that river or peak turns up it won't be a stranger. The lines live in `tools/content/facts.mjs`. Countries and capitals get theirs from the country data (where they are, what they border, their capital) unless one is written by hand.

Your results are kept in your browser (`localStorage`): played, win rate, current and best streak, and mistakes per solved puzzle. **Share result** sends a grid of coloured squares, one row per guess, with the puzzle number. A hint shows as 💡 beside the colour of the group it was for, at the point it was taken. On phones it opens the share sheet; elsewhere it copies to the clipboard.

```
Borderlines No. 3
Solved with 1 mistake and 1 hint
🟦🟦🟦🟩
💡🟫
🟫🟫🟫🟫
🟨🟨🟨🟨
🟩🟩🟩🟩
🟦🟦🟦🟦
```

## Run it locally

The site is plain HTML, CSS and JavaScript modules in `site/`, with no build step. Modules need a web server (opening `index.html` as a file will not work):

```bash
python3 -m http.server 8000 -d site
```

Then open http://localhost:8000. Any static server will do, e.g. `npx serve site`.

## Tests

`tests/e2e.mjs` serves `site/` and plays the game in headless Chromium at 375×812, 320×568 and 1440×900, in light and dark mode. It covers:

- a full win and a loss;
- sharing (both the share sheet and the clipboard);
- a reload part-way through;
- keyboard-only play;
- no sideways scrolling, no clipped tile labels, touch targets of at least 44px, and text contrast of at least 4.5:1.

Screenshots are saved to `test-results/`.

```bash
npm install
```

```bash
npx playwright install chromium
```

```bash
npm test
```

## Adding puzzles

Puzzles are written in `tools/content/` and checked by `tools/check.mjs`. The checker builds `site/js/puzzles.js` and `site/js/facts.js`, the only content files the game reads (facts load only once a puzzle is over). Never edit either by hand.

| File | What it holds |
| --- | --- |
| `tools/content/puzzles.mjs` | Every puzzle: four groups, each `[category id, four tiles]`, from Easy to Hardest. |
| `tools/content/categories.mjs` | The category bank. Country categories are computed from `tools/data/countries.json`; the rest are member lists. Each has `members`, `maybe` (arguable, so never used beside that category) and `no` (checked non-members). At the end, `EASY` lists the categories allowed as an Easy group, each with the members famous enough to use there. |
| `tools/content/tiles.mjs` | Every tile that appears, with what else it can be (river, island, region, city…). The checker refuses a tile with no entry, so each new tile is looked at once. |
| `tools/content/hints.mjs` | One hint per category: a nudge towards the theme that must not give it away. Every `border-*` category shares one. |
| `tools/content/facts.mjs` | One short line per tile for "About these places". A tile that means different things in different groups (Victoria: a lake, an island, a state…) has one line per category id or type. |
| `tools/content/decisions.mjs` | Hand-checked answers to the checker's questions, e.g. "is Corsica a region of Italy?" (no). New answers go at the top of the `MORE` list. |

### Steps

1. **Add the puzzle** to the end of `tools/content/puzzles.mjs`. This is the first one:
   ```js
   { groups: [
     ['rivers-africa', 'Nile', 'Zambezi', 'Limpopo', 'Niger'],
     ['landlocked', 'Bolivia', 'Mongolia', 'Nepal', 'Chad'],
     ['four-letter-capitals', 'Lima', 'Bern', 'Oslo', 'Doha'],
     ['anagram-countries', 'Peru', 'Yemen', 'Spain', 'Oman'],
   ] },
   ```
2. **Give any new tile** an entry in `tiles.mjs`, listing every other kind of place it could be, and add it to `SPECIALIST` if most players won't know it. Give it a line in `facts.mjs` too (countries and capitals already have one). A new category also needs a hint in `hints.mjs`.
3. **Run the checker**:
   ```bash
   node tools/check.mjs --check
   ```
   It stops at anything it can't settle and says what to do. A typical message is: *undecided: does "Sicily" fit "Regions of Spain"?* Answer it in `decisions.mjs` or in the category itself.
4. **Build** the site's puzzle file and the schedule:
   ```bash
   node tools/check.mjs
   ```
   Commit `site/js/puzzles.js`, `site/js/facts.js` and `tools/schedule.md` along with your content changes. CI fails if they are out of date.

### What the checker requires

- Every tile clearly fits its own group.
- No tile is arguable for any group in its puzzle. For example, Kosovo is never used beside a border category.
- There is exactly one way to split the 16 tiles into the four groups.
- A category used again repeats at most one tile from each earlier group, so a returning theme is a new puzzle.
- Every group has a hint that doesn't give it away: no word shared with the group's title (so "Canals" can't hint "canal") and none of the puzzle's tiles.
- Every group can be worked out from places people know. `SPECIALIST` in `tiles.mjs` lists the places a well-read player could fairly never have heard of (Lake Walen, the Kolyma, Ras Dashen). A puzzle may use at most two, at most one per group, and only in the Hard and Hardest groups.
- Every tile has a line in `facts.mjs` (or one made from the country data), under 110 characters, that doesn't open by repeating the tile's name.
- From No. 9 on, the Easy group is a plain kind of place: a category from `EASY` in `categories.mjs`, using only the famous members listed there. No border or latitude reasoning, wordplay or trivia in Easy. For example, *Nordic capitals: Reykjavik, Stockholm, Copenhagen, Helsinki*.
- From No. 9 on, at most two tiles may truly fit a second group, and only one on Mondays.

It also counts red herrings: tiles that really do fit a second group. Keep them few: one or two make a puzzle interesting, more make it a slog. Herrings are safest when all the double-fitters for a pair of groups sit on the same side. For example, Mali and Burkina Faso both border Ivory Coast and lie on the Prime Meridian, so both go in the border group, and the Prime Meridian group gets tiles that fit only there.

Other useful commands:

```bash
node tools/check.mjs --report
```

```bash
node tools/check.mjs --questions
```

```bash
node tools/suggest.mjs spec.json
```

- `--report` prints every puzzle with its traps.
- `--questions` lists every pair still waiting for a hand-checked answer.
- `suggest.mjs` takes a pool of candidate tiles for each of four categories and finds 16-tile selections with exactly one solution, ranked by red herrings (keep within the limit above). Its header explains the format. To rework an existing puzzle, set `EDIT` to its position so its own tiles don't count against it.

### The schedule

Puzzle No. 1 is Tuesday 1 December 2026 (`EPOCH` in `tools/check.mjs`). `tools/content/calendar.mjs` lists which puzzle runs on each day, by its position in `puzzles.mjs`, so every puzzle keeps its date: editing a puzzle in place changes that day only. Puzzles get a little harder from Monday to Sunday. The checker writes the full order to `tools/schedule.md` for review. After the last puzzle the cycle starts again.

New puzzles go after the calendar's last day. `node tools/check.mjs --extend` gives them dates, sorted into the Monday-to-Sunday ramp, so add them in whole weeks where you can. Never reorder days that have already been played. Days still to come can be swapped, for example so the same theme doesn't run two days in a row.

The game opened on 8 December with an archive back to 1 December. Moving the start date renumbers every puzzle, so the game renumbers saved games and stats to match the first time it loads (`migrateStorage` in `site/js/main.js`).

### Country data

`tools/data/countries.json` (names, capitals, borders, landlocked status) is generated from the [world-countries](https://github.com/mledoze/countries) dataset, with hand-checked corrections listed in `tools/build-countries.mjs`. To rebuild it:

```bash
npm install && node tools/build-countries.mjs
```

## Deploy to GitHub Pages

The workflow in `.github/workflows/pages.yml` runs the puzzle checker and the browser tests on every pull request. On every push to `main` it does the same, then publishes `site/`.

1. On GitHub, open the repository and go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Merge to `main`, or run the workflow by hand from **Actions → Check and deploy → Run workflow**.
4. When the *Deploy to GitHub Pages* job finishes, the game is live at **https://matthewknox7.github.io/daily-game/**. The link also appears on the job and in Settings → Pages.

All paths in the site are relative, so it works under a sub-path like this with no configuration.

## Project layout

```
site/                 the game (what gets published)
  index.html
  css/style.css
  js/main.js          rendering, input, storage, sharing
  js/logic.js         rules, daily seed, stats, share text (no DOM)
  js/motion.js        animation layer (GSAP, Lenis); the game works without it
  js/puzzles.js       generated by tools/check.mjs
  js/facts.js         generated: "About these places", loaded once a puzzle is over
  sw.js               offline support (network first, cache fallback)
  vendor/             GSAP and Lenis, self-hosted, with their licences
  fonts/ icons/
tools/
  check.mjs           checker and scheduler
  suggest.mjs         authoring helper
  icons.mjs           renders the PNG icons from favicon.svg
  build-countries.mjs rebuilds tools/data/countries.json
  content/            puzzles, categories, tiles, hints, facts, decisions, calendar
  schedule.md         generated: which puzzle runs on which day, with its traps
tests/e2e.mjs         browser tests
```

## Accessibility

- Works with mouse, touch or keyboard. Arrow keys move around the grid, Space or Enter selects, and every control is reachable with Tab.
- Feedback ("One away", group revealed, mistakes left) is announced to screen readers through a polite live region.
- Group levels are always named in words as well as shown in colour.
- Respects `prefers-reduced-motion`: with it on, every animation is skipped and changes happen at once. Also follows the system light or dark setting. Text meets WCAG AA contrast in both themes.
- Laid out for screens from 320px wide upwards, with safe-area insets for notched phones. Zoom is never blocked.

## Credits

- **Country data:** [mledoze/countries](https://github.com/mledoze/countries) (the `world-countries` package), licensed under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Corrections and every other fact in the puzzles were checked by hand against standard references.
- **Fonts**, both self-hosted under the SIL Open Font License 1.1 (licence files are in `site/fonts/`):
  - [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) by the Braille Institute of America;
  - [Source Serif 4](https://github.com/adobe-fonts/source-serif) by Adobe.
- **Motion**, self-hosted in `site/vendor/` with their licences:
  - [GSAP](https://github.com/greensock/GSAP) by GreenSock, under the [GSAP Standard "No Charge" License](https://gsap.com/standard-license);
  - [Lenis](https://github.com/darkroomengineer/lenis) by darkroom.engineering, MIT licence (smooth wheel scrolling on desktop; touch scrolling stays native).
- **Effects adapted from [React Bits](https://github.com/DavidHDev/react-bits)** by David Haz (MIT + Commons Clause): BlurText (group titles), CountUp (the rolling stats figures) and SpotlightCard (the light that follows the pointer over tiles). They were rewritten for plain DOM and GSAP in `site/js/motion.js`, so the site needs no React and no build step.
- Icons are hand-drawn SVG.
