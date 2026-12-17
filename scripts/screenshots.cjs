#!/usr/bin/env node
/*
  Screenshots of every page at laptop (1280px) and phone (390px) sizes,
  served locally at the same path as on GitHub Pages. Look at them.
    node scripts/screenshots.cjs shots/ [--full] [page ...]
*/
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { start, ROOT } = require('./lib/server.cjs');

const args = process.argv.slice(2);
const out = path.resolve(args.shift() || 'shots');
const full = args.includes('--full');
let pages = args.filter(a => !a.startsWith('--'));
if (!pages.length) {
  const { builds } = JSON.parse(fs.readFileSync(path.join(ROOT, 'builds.json'), 'utf8'));
  pages = ['index.html', 'credits.html', ...builds.map(b => `work/${b.slug}.html`), '404.html', 'missing/page'];
}
fs.mkdirSync(out, { recursive: true });
(async () => {
  const srv = await start();
  const browser = await chromium.launch();
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const rel of pages) {
      await page.goto(srv.url + rel, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      // Load lazy images before a full-page shot.
      if (full) {
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); });
        await page.waitForLoadState('networkidle');
        // Wait until every image has decoded, so lazy ones aren't blank in the shot.
        await page.evaluate(() => Promise.all([...document.images].map(i => (i.complete && i.naturalWidth) ? null : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); setTimeout(r, 5000); }))));
      }
      const name = rel.replace(/[\/]/g, '_').replace('.html', '');
      await page.screenshot({ path: path.join(out, `${name}-${w}.png`), fullPage: full });
    }
    await ctx.close();
  }
  await browser.close();
  srv.close();
  console.log(`Screenshots in ${out}`);
})();
