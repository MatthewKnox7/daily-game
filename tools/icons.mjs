// Renders the PNG app icons from site/icons/favicon.svg with a headless browser.
//
//   node tools/icons.mjs
//
// Writes icon-192.png, icon-512.png, icon-512-maskable.png (artwork inside the
// central safe zone, full-bleed background) and apple-touch-icon.png (180px,
// square: iOS rounds the corners itself).

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

// require() so a globally installed Playwright (NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)('playwright');

const dir = new URL('../site/icons/', import.meta.url);
const svg = readFileSync(new URL('favicon.svg', dir), 'utf8');
const BG = '#1c2227';

// The favicon's own rounded background, or a full-bleed square with the artwork scaled into it.
const page = (size, { bleed = false, scale = 1 } = {}) => `<!doctype html>
<style>html,body{margin:0;background:${bleed ? BG : 'transparent'}}
div{width:${size}px;height:${size}px;display:grid;place-items:center}
svg{width:${size * scale}px;height:${size * scale}px;display:block}</style>
<div>${bleed ? svg.replace(/<rect width="64" height="64" rx="12"/, '<rect width="64" height="64" rx="0"') : svg}</div>`;

const jobs = [
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-512-maskable.png', 512, { bleed: true, scale: 0.8 }],
  ['apple-touch-icon.png', 180, { bleed: true }],
];

const browser = await chromium.launch();
for (const [name, size, opts] of jobs) {
  const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await p.setContent(page(size, opts));
  await p.locator('div').screenshot({ path: new URL(name, dir).pathname, omitBackground: !opts.bleed });
  await p.close();
  console.log('wrote', name);
}
await browser.close();
