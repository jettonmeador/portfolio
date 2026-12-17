#!/usr/bin/env node
/*
  Site checks, on top of the brand check
  --------------------------------------
    node scripts/verify.cjs

  1. builds.json: every field present, slugs unique, dates real, thumbnails and
     share images on disk and within their size budgets.
  2. Every page, served at the same path as on GitHub Pages, at 390px and 1280px:
     - the robots tag matches allowSearchIndexing in site.json;
     - title, description, canonical and Open Graph tags, with a 1200 × 630 image;
     - one h1, no skipped heading levels, every image with alt, width and height;
     - the skip link is the first Tab stop, and every internal link and anchor exists;
     - no sideways scrolling, and the first screen on a phone stays under the weight budget.
  3. Reduced motion stops the hero illustration.
  4. A missing address deep in the site still gets the styled 404 page.
  5. sitemap.xml lists every page except the 404, and robots.txt points to it.
  6. The CNAME file matches the host in siteUrl, and no page points to the old address.
  Then it runs the brand kit's own check (scripts/check.cjs) on every page.
*/
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');
const { start, ROOT } = require('./lib/server.cjs');

const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const { builds } = JSON.parse(fs.readFileSync(path.join(ROOT, 'builds.json'), 'utf8'));
const SITE = site.siteUrl.replace(/\/?$/, '/');
const PAGES = ['index.html', 'credits.html', ...builds.map(b => `work/${b.slug}.html`), '404.html'];
const PHONE_BUDGET_KB = 450;      // everything a 3x phone loads on arrival, lazy images it fetches early included
const THUMB_BUDGET_KB = { 640: 40, 1024: 70, 1600: 130, 'phone-640': 40, 'phone-960': 70 };

let failures = 0;
const ok = (cond, msg) => { if (cond) console.log('  ok   ' + msg); else { failures++; console.log('  FAIL ' + msg); } };
const exists = rel => fs.existsSync(path.join(ROOT, rel));
const kb = rel => fs.statSync(path.join(ROOT, rel)).size / 1024;

// ---------- 1. Data ----------
console.log('builds.json');
const REQUIRED = ['slug', 'number', 'name', 'pitch', 'audience', 'audienceGroup', 'skills', 'tools', 'live', 'repo', 'lastChecked', 'factsChecked', 'captured', 'thumbnail', 'numbers', 'problem', 'decision', 'build', 'hard', 'failedFirst', 'result', 'pilot', 'evidence'];
const slugs = new Set();
for (const b of builds) {
  const missing = REQUIRED.filter(k => b[k] === undefined || (Array.isArray(b[k]) && !b[k].length) || b[k] === '');
  ok(!missing.length, `${b.slug}: all fields present${missing.length ? ` (missing ${missing.join(', ')})` : ''}`);
  ok(!slugs.has(b.slug), `${b.slug}: slug is unique`); slugs.add(b.slug);
  ok(b.live === `https://jettonmeador.github.io/${b.slug}/` && b.repo === `https://github.com/jettonmeador/${b.slug}`, `${b.slug}: live and repo addresses follow the pattern`);
  for (const k of ['lastChecked', 'factsChecked', 'captured']) ok(/^\d{4}-\d{2}-\d{2}$/.test(b[k]) && !isNaN(Date.parse(b[k])), `${b.slug}: ${k} is a real date`);
  ok(b.pitch.length <= 160, `${b.slug}: pitch is one line (${b.pitch.length} characters)`);
  ok(b.thumbnail.alt && b.thumbnail.alt.length > 30, `${b.slug}: thumbnail has descriptive alt text`);
  for (const [w, max] of Object.entries(THUMB_BUDGET_KB)) {
    const f = `img/work/${b.slug}-${w}.webp`;
    ok(exists(f) && kb(f) <= max, `${f} exists and is under ${max} KB${exists(f) ? ` (${Math.round(kb(f))} KB)` : ''}`);
  }
  ok(exists(`img/share/${b.slug}.jpg`), `img/share/${b.slug}.jpg exists`);
  const all = JSON.stringify(b);
  ok(!/\b(simply|just|easy|utilize|leverage)\b|!/i.test(all.replace(/!==|!=/g, '')), `${b.slug}: no words the voice guide avoids, no exclamation marks`);
}

// ---------- 5. Sitemap and robots ----------
console.log('\nsitemap.xml and robots.txt');
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const expected = [SITE, `${SITE}credits.html`, ...builds.map(b => `${SITE}work/${b.slug}.html`)];
ok(expected.every(u => locs.includes(u)) && locs.length === expected.length, `sitemap lists the ${expected.length} pages and not the 404`);
const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
ok(robots.includes(`Sitemap: ${SITE}sitemap.xml`) && !/^Disallow:\s*\/\s*$/m.test(robots), 'robots.txt points to the sitemap and blocks nothing');

// ---------- 6. Custom domain ----------
console.log('\nCustom domain');
{
  const u = new URL(SITE);
  const cname = exists('CNAME') ? fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() : '';
  if (u.hostname.endsWith('.github.io')) ok(!cname, `no CNAME file while the site is on ${u.hostname}`);
  else {
    ok(cname === u.hostname, `CNAME holds ${u.hostname}, the host in siteUrl${cname && cname !== u.hostname ? ` (it holds ${cname})` : ''}`);
    ok(u.protocol === 'https:' && u.pathname === '/', 'siteUrl is https at the root of the domain');
  }
  const stale = ['index.html', 'credits.html', 'CREDITS.md', '404.html', 'sitemap.xml', 'robots.txt', ...builds.map(b => `work/${b.slug}.html`)]
    .filter(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('jettonmeador.github.io/portfolio'));
  ok(u.hostname.endsWith('.github.io') || !stale.length, `no page still points to the old github.io address${stale.length ? `: ${stale.join(', ')}` : ''}`);
}

(async () => {
  const srv = await start();
  const browser = await chromium.launch();

  for (const rel of PAGES) {
    console.log(`\n${rel}`);
    for (const width of [390, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 }, deviceScaleFactor: width === 390 ? 3 : 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(srv.url + rel, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const info = await page.evaluate(() => {
        const meta = n => (document.querySelector(`meta[name="${n}"], meta[property="${n}"]`) || {}).content || '';
        const heads = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(h => +h.tagName[1]);
        let skipped = false; heads.reduce((a, b) => { if (b > a + 1) skipped = true; return b; }, 1);
        return {
          title: document.title, desc: meta('description'), robots: meta('robots'),
          canonical: (document.querySelector('link[rel=canonical]') || {}).href || '',
          og: ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:type'].map(meta),
          ogw: meta('og:image:width'), ogh: meta('og:image:height'),
          h1: document.querySelectorAll('h1').length, skipped,
          imgs: [...document.images].filter(i => !i.hasAttribute('alt') || !i.getAttribute('width') || !i.getAttribute('height')).map(i => i.src),
          links: [...document.querySelectorAll('a[href]')].map(a => ({ href: a.href, raw: a.getAttribute('href') })),
          ids: [...document.querySelectorAll('[id]')].map(e => e.id),
          overflow: document.documentElement.scrollWidth - innerWidth,
          font: getComputedStyle(document.querySelector('h1')).fontFamily,
          bytes: [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].reduce((a, e) => a + (e.encodedBodySize || 0), 0),
          files: performance.getEntriesByType('resource').map(e => `${e.name.split('/').pop()} ${Math.round(e.encodedBodySize / 1024)}`),
        };
      });
      if (width === 390) {
        ok(site.allowSearchIndexing ? !/noindex/.test(info.robots) : info.robots === 'noindex', `robots tag matches allowSearchIndexing (${site.allowSearchIndexing}): "${info.robots || 'none'}"`);
        ok(info.title && info.desc, 'title and description');
        ok(rel === '404.html' || info.canonical.startsWith(SITE), 'canonical link on the site address');
        ok(info.og.every(Boolean) && info.ogw === '1200' && info.ogh === '630', 'Open Graph title, description, url, type, image, alt and size');
        const img = info.og[3].replace(SITE, '');
        ok(info.og[3].startsWith(SITE) && exists(img), `share image ${img} exists`);
        ok(info.h1 === 1 && !info.skipped, 'one h1 and no skipped heading levels');
        ok(!info.imgs.length, `every image has alt, width and height${info.imgs.length ? ': ' + info.imgs.join(', ') : ''}`);
        ok(/Fraunces/.test(info.font), 'styles and fonts load');
        // Internal links: the file exists, and any #anchor is on the page it points to.
        const bad = [];
        for (const l of info.links) {
          if (!l.href.startsWith(srv.origin)) continue;
          const u = new URL(l.href);
          const target = u.pathname.replace(new URL(srv.url).pathname, '') || 'index.html';
          const file = target.endsWith('/') ? target + 'index.html' : target;
          if (!exists(file)) { bad.push(l.raw); continue; }
          if (u.hash) {
            const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
            if (!html.includes(`id="${u.hash.slice(1)}"`)) bad.push(l.raw);
          }
        }
        ok(!bad.length, `internal links and anchors resolve${bad.length ? ': ' + bad.join(', ') : ''}`);
        ok(info.bytes / 1024 <= PHONE_BUDGET_KB, `first phone screen loads ${Math.round(info.bytes / 1024)} KB in ${info.files.length + 1} files (budget ${PHONE_BUDGET_KB} KB)`);
        if (process.env.VERBOSE) console.log('       ' + info.files.join(', '));
        await page.keyboard.press('Tab');
        const first = await page.evaluate(() => ({ cls: document.activeElement.className, href: document.activeElement.href }));
        ok(first.cls === 'skip-link', 'first Tab stop is the skip link');
        await page.keyboard.press('Enter');
        ok(await page.evaluate(() => location.pathname) === new URL(srv.url + rel).pathname, 'skip link stays on the page');
      }
      ok(info.overflow <= 1, `no sideways scrolling at ${width}px`);
      ok(!errors.length, `no script errors at ${width}px${errors.length ? ': ' + errors.join('; ') : ''}`);
      await ctx.close();
    }
  }

  console.log('\nMotion and the 404 page');
  for (const motion of ['reduce', 'no-preference']) {
    const ctx = await browser.newContext({ reducedMotion: motion });
    const page = await ctx.newPage();
    await page.goto(srv.url + 'index.html');
    const anim = await page.evaluate(() => getComputedStyle(document.querySelector('.art-shore')).animationName);
    ok(motion === 'reduce' ? anim === 'none' : anim !== 'none', `hero shore ${motion === 'reduce' ? 'stays still with reduced motion' : 'drifts gently otherwise'}`);
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const res = await page.goto(srv.url + 'no/such/page', { waitUntil: 'networkidle' });
    const r = await page.evaluate(() => ({ font: getComputedStyle(document.querySelector('h1')).fontFamily, logo: document.querySelector('.tl-nav__brand img').naturalWidth }));
    ok(res.status() === 404 && /Fraunces/.test(r.font) && r.logo > 0, 'a missing address 2 folders deep gets the styled 404 page');
    await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    ok(/\/no\/such\/page$/.test(await page.evaluate(() => location.pathname)), 'its skip link stays on that page');
    await ctx.close();
  }
  await browser.close();
  srv.close();

  console.log('\nBrand check (scripts/check.cjs)');
  const brand = spawnSync(process.execPath, [path.join(__dirname, 'check.cjs'), ...PAGES], { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(brand.stdout.split('\n').map(l => '  ' + l).join('\n'));
  if (brand.status !== 0) failures++;

  console.log(failures ? `\n${failures} problem(s) found.` : '\nAll site checks passed.');
  process.exit(failures ? 1 : 0);
})();
