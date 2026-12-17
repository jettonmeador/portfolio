#!/usr/bin/env node
/*
  Turn the captures from capture-builds.cjs into thumbnails.
  ----------------------------------------------------------
    node scripts/make-thumbnails.cjs captures/ [slug ...]

  For each build in builds.json:
  - captures/<slug>.png (a 2x desktop screenshot) is cropped to 16:10;
  - or, for phone-first builds, captures/<slug>-a.png, -b.png and -c.png
    are set side by side as 3 phone screens on a teal tint.
  Each becomes img/work/<slug>-640.webp, -1024.webp and -1600.webp.
  A tighter 4:3 phone crop of the same image, set in PHONE_CROPS below,
  becomes img/work/<slug>-phone-640.webp and -phone-960.webp. Cards use it
  on screens up to 700px wide, where the full 16:10 view is too small to read.
  Encoding happens in Chromium's canvas, so the only dependency is Playwright.
*/
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const [capArg, ...only] = process.argv.slice(2);
if (!capArg) { console.log('Usage: node scripts/make-thumbnails.cjs <captures folder> [slug ...]'); process.exit(1); }
const CAP = path.resolve(capArg);
const OUT = path.join(ROOT, 'img', 'work');
fs.mkdirSync(OUT, { recursive: true });
const builds = JSON.parse(fs.readFileSync(path.join(ROOT, 'builds.json'), 'utf8')).builds;
const tokens = fs.readFileSync(path.join(ROOT, 'tokens.css'), 'utf8');
const W = 1600, H = 1000, SIZES = [640, 1024, 1600], QUALITY = 0.74;
const PHONE_SIZES = [640, 960], PHONE_RATIO = 4 / 3;
// Phone crops, as fractions of the 16:10 image: left edge, top edge, width.
// The height follows from the 4:3 shape. Aim for the part that tells the story.
const PHONE_CROPS = {
  'plant-cell-3d':     { x: 0.06, y: 0.27, w: 0.53 },  // the cut-open cell
  'feedback-sim':      { x: 0.065, y: 0.09, w: 0.74 },  // Marcus and his line
  'food-safety-coach': { x: 0.36, y: 0.14, w: 0.61 },  // the thermometer and the feedback screens
  'tidepool-catch':    { x: 0.06, y: 0.08, w: 0.76 },  // the target fraction and the reef
  'study-buddy':       { x: 0.51, y: 0.15, w: 0.47 },  // the tutor panel
  'spot-the-phish':    { x: 0.02, y: 0.30, w: 0.58 },  // the practice inbox
  'water-journey':     { x: 0.00, y: 0.27, w: 0.60 },  // the droplet running downhill
  'literacy-story':    { x: 0.36, y: 0.04, w: 0.62 },  // the chart
  'brand-kit':         { x: 0.03, y: 0.10, w: 0.58 },  // the style guide's opening
};
const dataUrl = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');

// 3 phone screens, side by side. Colors come from the brand tokens.
const phonesHtml = srcs => `<!DOCTYPE html><html><head><style>${tokens}
  html, body { margin: 0; }
  body { width: ${W}px; height: ${H}px; background: var(--tl-color-teal-tint); display: flex; align-items: center; justify-content: center; gap: 56px; overflow: hidden; }
  .phone { width: 372px; padding: 10px; background: var(--tl-color-ink); border-radius: 44px; }
  .phone img { display: block; width: 100%; border-radius: 34px; }
  .phone:nth-child(2) { transform: translateY(-36px); }
</style></head><body>${srcs.map(s => `<div class="phone"><img src="${s}" alt=""></div>`).join('')}</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  let made = 0;
  for (const b of builds) {
    if (only.length && !only.includes(b.slug)) continue;
    const single = path.join(CAP, `${b.slug}.png`);
    const frames = ['a', 'b', 'c'].map(k => path.join(CAP, `${b.slug}-${k}.png`));
    let master;
    if (frames.every(f => fs.existsSync(f))) {
      await page.setContent(phonesHtml(frames.map(dataUrl)), { waitUntil: 'load' });
      master = 'data:image/png;base64,' + (await page.screenshot({ type: 'png' })).toString('base64');
    } else if (fs.existsSync(single)) {
      master = dataUrl(single);
    } else {
      console.log(`skip ${b.slug}: no capture in ${CAP}`);
      continue;
    }
    // Crop to 16:10 from the top, then encode each size as WebP.
    if (!PHONE_CROPS[b.slug]) console.log(`note ${b.slug}: no phone crop in PHONE_CROPS`);
    const outs = await page.evaluate(async ({ src, W, H, SIZES, QUALITY, crop, PHONE_SIZES, PHONE_RATIO }) => {
      const img = new Image(); img.src = src; await img.decode();
      const ratio = W / H;
      let sw = img.width, sh = Math.round(img.width / ratio);
      if (sh > img.height) { sh = img.height; sw = Math.round(sh * ratio); }
      const sx = Math.round((img.width - sw) / 2);
      const res = {};
      for (const w of SIZES) {
        const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w / ratio);
        const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, 0, sw, sh, 0, 0, c.width, c.height);
        res[w] = c.toDataURL('image/webp', QUALITY);
      }
      if (crop) {
        // crop is in fractions of the 16:10 area drawn above.
        const cw = sw * crop.w, ch = cw / PHONE_RATIO;
        if (sh * crop.y + ch > sh + 1 || crop.x + crop.w > 1.001) throw new Error('phone crop runs off the image');
        for (const w of PHONE_SIZES) {
          const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w / PHONE_RATIO);
          const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx + sw * crop.x, sh * crop.y, cw, ch, 0, 0, c.width, c.height);
          res['phone-' + w] = c.toDataURL('image/webp', QUALITY);
        }
      }
      return res;
    }, { src: master, W, H, SIZES, QUALITY, crop: PHONE_CROPS[b.slug], PHONE_SIZES, PHONE_RATIO });
    for (const [w, url] of Object.entries(outs)) {
      const buf = Buffer.from(url.split(',')[1], 'base64');
      fs.writeFileSync(path.join(OUT, `${b.slug}-${w}.webp`), buf);
    }
    const kb = w => Math.round(fs.statSync(path.join(OUT, `${b.slug}-${w}.webp`)).size / 1024);
    console.log(`ok   ${b.slug}: ${Object.keys(outs).map(w => `${w} ${kb(w)} KB`).join(', ')}`);
    made++;
  }
  await browser.close();
  console.log(`${made} thumbnail set(s) written to img/work/`);
})();
