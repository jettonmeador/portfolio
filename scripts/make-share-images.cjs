#!/usr/bin/env node
/*
  Make the link-preview (Open Graph) images
  -----------------------------------------
    node scripts/make-share-images.cjs

  Writes img/share/home.jpg and img/share/<slug>.jpg (1200 × 630) from
  builds.json, site.json (the address printed on each image), the thumbnails and the site's own CSS, so they match the
  pages. Run after adding a build or changing a thumbnail.
*/
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { start, ROOT } = require('./lib/server.cjs');

const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const { builds } = JSON.parse(fs.readFileSync(path.join(ROOT, 'builds.json'), 'utf8'));
const OUT = path.join(ROOT, 'img', 'share');
fs.mkdirSync(OUT, { recursive: true });
const HOST = new URL(site.siteUrl).host + new URL(site.siteUrl).pathname.replace(/\/$/, ''); // the address, shown on every image
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '\u2019');

// The hero illustration, taken from the built home page so there's one source.
const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const art = (home.match(/<svg class="hero-art__svg"[\s\S]*?<\/svg>/) || [''])[0];

const frame = (body) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css"><link rel="stylesheet" href="site.css">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  .share { position: relative; width: 1200px; height: 630px; background: var(--tl-bg); display: grid; grid-template-columns: 500px 1fr; }
  .share__text { padding: var(--tl-space-7) 0 0 var(--tl-space-7); display: flex; flex-direction: column; }
  .share__text img.logo { height: 48px; width: auto; align-self: flex-start; }
  .share__label { margin: auto 0 var(--tl-space-3); }
  .share__title { font-family: var(--tl-font-heading); font-weight: var(--tl-weight-regular); font-size: var(--tl-text-3xl); line-height: var(--tl-leading-tight); letter-spacing: var(--tl-tracking-tight); margin: 0 0 var(--tl-space-4); }
  .share__title--long { font-size: var(--tl-text-2xl); }
  .share__pitch { font-size: var(--tl-text-md); line-height: 1.45; color: var(--tl-text-muted); margin: 0 0 var(--tl-space-8); }
  .share__shot { position: absolute; left: 540px; top: var(--tl-space-7); width: 760px; border: var(--tl-border-hairline) solid var(--tl-border); border-radius: var(--tl-radius-lg); overflow: hidden; background: var(--tl-bg-raised); }
  .share__shot img { display: block; width: 100%; }
  .share__rule { position: absolute; left: var(--tl-space-7); bottom: var(--tl-space-6); width: 56px; height: var(--tl-border-accent); background: var(--tl-accent); }
  .share__url { position: absolute; left: calc(var(--tl-space-7) + 56px + var(--tl-space-4)); bottom: calc(var(--tl-space-6) - 0.7em); margin: 0; font-size: var(--tl-text-sm); font-weight: var(--tl-weight-medium); color: var(--tl-text-muted); }
  .share__url--home { position: static; margin: 0; font-size: var(--tl-text-md); }
  .share__art { position: absolute; left: 0; right: 0; bottom: 0; height: 200px; }
  .share__art svg { width: 100%; height: 100%; display: block; }
  .share__grid { position: absolute; left: 560px; top: var(--tl-space-7); width: 600px; display: grid; grid-template-columns: 1fr 1fr; gap: var(--tl-space-4); }
  .share__grid img { display: block; width: 100%; border: var(--tl-border-hairline) solid var(--tl-border); border-radius: var(--tl-radius-md); }
</style></head><body class="tl-base">${body}</body></html>`;

const pages = [
  ['home', frame(`<div class="share">
    <div class="share__text">
      <img class="logo" src="assets/logo-lockup.svg" alt="">
      <p class="tl-label share__label" style="margin-top: var(--tl-space-7)">${esc(site.shortTitle)}</p>
      <h1 class="share__title">Learning tools that do <em style="color: var(--tl-color-teal)">one thing</em> well.</h1>
      <p class="share__url share__url--home">${esc(HOST)}</p>
    </div>
    <div class="share__grid">${builds.slice(0, 4).map(b => `<img src="img/work/${b.slug}-640.webp" alt="">`).join('')}</div>
    <div class="share__art">${art}</div>
  </div>`)],
  ...builds.map(b => [b.slug, frame(`<div class="share">
    <div class="share__text">
      <img class="logo" src="assets/logo-lockup.svg" alt="">
      <p class="tl-label share__label">${esc(b.audience)} · Case study</p>
      <h1 class="share__title${b.name.length > 22 ? ' share__title--long' : ''}">${esc(b.name)}</h1>
      <p class="share__pitch">${esc(b.pitch)}</p>
    </div>
    <div class="share__shot"><img src="img/work/${b.slug}-1024.webp" alt=""></div>
    <div class="share__rule"></div>
    <p class="share__url">${esc(HOST)}</p>
  </div>`)]),
];

(async () => {
  const srv = await start();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [name, html] of pages) {
    const tmp = path.join(ROOT, `.share-${name}.html`);
    fs.writeFileSync(tmp, html);
    try {
      await page.goto(srv.url + path.basename(tmp), { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 85 });
    } finally { fs.unlinkSync(tmp); }
    console.log(`ok   img/share/${name}.jpg (${Math.round(fs.statSync(path.join(OUT, `${name}.jpg`)).size / 1024)} KB)`);
  }
  await browser.close();
  srv.close();
})();
