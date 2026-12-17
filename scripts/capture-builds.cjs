#!/usr/bin/env node
/*
  Capture each build, running locally, in its most telling state.
  -----------------------------------------------------------------
  The thumbnails come from local runs of each build's own code, never
  from the live sites. Clone the build repos (read only) into one folder,
  then run:

    node scripts/capture-builds.cjs path/to/clones captures/ [slug ...]

  It serves the clones folder on 127.0.0.1, so each build loads at
  /<repo>/ just as it would on GitHub Pages, and blocks every request
  that isn't to this machine. Screenshots are 2x PNGs in captures/.
  Then run scripts/make-thumbnails.cjs to turn them into WebP thumbnails.

  A build with no recipe below is captured as it first loads, at
  1280 × 800. Add a recipe when a later state tells its story better.
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium, devices } = require('playwright');

const [clonesArg, outArg, ...only] = process.argv.slice(2);
if (!clonesArg || !outArg) {
  console.log('Usage: node scripts/capture-builds.cjs <clones folder> <output folder> [slug ...]');
  process.exit(1);
}
const CLONES = path.resolve(clonesArg);
const OUT = path.resolve(outArg);
fs.mkdirSync(OUT, { recursive: true });
const builds = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'builds.json'), 'utf8')).builds;

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(CLONES, p);
    if (!file.startsWith(CLONES)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

const wait = (p, ms) => p.waitForTimeout(ms);
const scrollTo = (p, sel, frac) => p.evaluate(([s, f]) => {
  const r = document.querySelector(s).getBoundingClientRect();
  window.scrollBy(0, r.top - innerHeight * f);
}, [sel, frac]);

// One recipe per build: the viewport, and the steps to reach the state worth showing.
const RECIPES = {
  'brand-kit': { run: async (p, base) => { await p.goto(base); await wait(p, 800); } },
  'water-journey': { run: async (p, base) => {
    await p.goto(base); await wait(p, 800);
    await scrollTo(p, '#stage-5', 0.35); await wait(p, 2500);
  } },
  'literacy-story': { run: async (p, base) => {
    await p.goto(base); await wait(p, 800);
    await scrollTo(p, '#step-4', 0.3); await wait(p, 3000);
  } },
  'food-safety-coach': { phone: true, frames: ['a', 'b', 'c'], run: async (p, base, shot) => {
    await p.goto(base); await wait(p, 1500);
    await shot('a');
    // A fixed round, so the thermometer question comes first.
    await p.evaluate(() => { window.HC.pickRound = () => ['cold-5', 'danger-1', 'hot-3', 'cook-11', 'cool-5', 'danger-2'].map(id => window.HC.QUESTIONS.find(q => q.id === id)); });
    await p.click('[data-start]'); await wait(p, 1200);
    const slider = p.locator('[role=slider]');
    await slider.focus(); await p.keyboard.press('Home');
    for (let k = 0; k < 3; k++) await p.keyboard.press('PageUp');
    await wait(p, 600);
    await shot('b');
    await p.getByRole('button', { name: /Check/ }).first().click(); await wait(p, 1200);
    await shot('c');
  } },
  'feedback-sim': { run: async (p, base) => {
    await p.goto(base); await wait(p, 1000);
    await p.click('#start'); await wait(p, 1500);
    await p.locator('#replies button').nth(2).click(); await wait(p, 800);
    await p.click('#continue'); await wait(p, 1500);
    await p.evaluate(() => window.scrollTo(0, 0)); await wait(p, 400);
  } },
  'plant-cell-3d': { run: async (p, base) => { await p.goto(base); await wait(p, 3500); } },
  'tidepool-catch': { motion: 'no-preference', run: async (p, base) => {
    await p.goto(base); await wait(p, 800);
    await p.getByRole('button', { name: /Play level 1/ }).click(); await wait(p, 800);
    await p.click('#intro-start'); await wait(p, 4500);
    await p.keyboard.down('ArrowRight'); await wait(p, 400); await p.keyboard.up('ArrowRight'); await wait(p, 1200);
    await p.evaluate(() => document.querySelector('#screen-game').scrollIntoView()); await wait(p, 300);
  } },
  'spot-the-phish': { run: async (p, base) => {
    await p.goto(base); await wait(p, 1000);
    await p.click('#intro-start'); await wait(p, 500);
    for (let i = 0; i < 6; i++) if (await p.locator('#story-next').isVisible()) { await p.click('#story-next'); await wait(p, 300); }
    for (let i = 0; i < 6; i++) if (await p.locator('#tell-next').isVisible()) { await p.click('#tell-next'); await wait(p, 300); }
    await wait(p, 800);
    await p.locator('#mail-list button').first().click(); await wait(p, 800);
    await p.evaluate(() => window.scrollTo(0, 0)); await wait(p, 300);
  } },
  'study-buddy': { run: async (p, base) => {
    // ?demo=1 uses the build's own practice replies and never calls its AI Worker.
    await p.goto(base + '?demo=1'); await wait(p, 1000);
    await p.getByRole('button', { name: 'Quiz me' }).click(); await wait(p, 2500);
  } },
};

(async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let failed = 0;
  for (const b of builds) {
    if (only.length && !only.includes(b.slug)) continue;
    const r = RECIPES[b.slug] || { run: async (p, base) => { await p.goto(base); await wait(p, 1500); } };
    const opts = r.phone ? { ...devices['Pixel 5'] } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 };
    opts.reducedMotion = r.motion || 'reduce';
    const ctx = await browser.newContext(opts);
    // Never leave this machine: only the local server answers.
    await ctx.route('**/*', route => {
      const u = new URL(route.request().url());
      return (u.origin === origin || u.protocol === 'data:' || u.protocol === 'blob:') ? route.continue() : route.abort();
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log(`  ${b.slug}: page error: ${e.message}`));
    const shot = async suffix => page.screenshot({ path: path.join(OUT, `${b.slug}${suffix ? '-' + suffix : ''}.png`) });
    try {
      await r.run(page, `${origin}/${b.slug}/`, shot);
      if (!r.frames) await shot('');
      console.log(`ok   ${b.slug}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${b.slug}: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
})();
