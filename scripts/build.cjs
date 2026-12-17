#!/usr/bin/env node
/*
  Build the site from builds.json and site.json
  ---------------------------------------------
    node scripts/build.cjs

  Writes index.html, work/<slug>.html, 404.html, sitemap.xml and robots.txt.
  Every page, card, link and tag comes from the two data files, so adding a
  build means adding one entry to builds.json (plus its thumbnail).
  No dependencies: plain Node.
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const { builds } = JSON.parse(fs.readFileSync(path.join(ROOT, 'builds.json'), 'utf8'));
const credits = JSON.parse(fs.readFileSync(path.join(ROOT, 'credits.json'), 'utf8'));
const SITE = site.siteUrl.replace(/\/?$/, '/');
const BASE_PATH = new URL(SITE).pathname; // e.g. /portfolio/
const THUMB_SIZES = [640, 1024, 1600];
const PHONE_SIZES = [640, 960]; // 4:3 phone crops, used by the cards on screens up to 700px wide

// ---------- Helpers ----------
// Curly apostrophes and quotes for text written with straight ones.
const smart = s => String(s).replace(/(\w)'(\w)/g, '$1\u2019$2').replace(/(\ws)'(?=[\s.,;:)]|$)/g, '$1\u2019').replace(/"([^"]*)"/g, '\u201c$1\u201d');
const esc = s => smart(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Text fields allow `code` in backticks and nothing else.
const text = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const paras = list => list.map(p => `<p>${text(p)}</p>`).join('\n');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const shortUrl = u => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
const pageUrl = rel => SITE + (rel === 'index.html' ? '' : rel);

function srcset(slug, prefix, widths) {
  return widths.map(w => `${prefix}img/work/${slug}-${w}.webp ${w}w`).join(', ');
}
// Cards stop at 1024px wide, so a 3x phone doesn't fetch the 1600px file for a small card.
// On screens up to 700px wide, cards and case study heroes show the tighter 4:3 phone crop.
function phoneSource(b, prefix) {
  return `<picture><source media="(max-width: 700px)" srcset="${PHONE_SIZES.map(w => `${prefix}img/work/${b.slug}-phone-${w}.webp ${w}w`).join(', ')}" sizes="calc(100vw - 32px)" width="1200" height="900">`;
}
function thumb(b, prefix, sizes, { eager = false, cls = '', widths = THUMB_SIZES } = {}) {
  return `<img class="${cls}" src="${prefix}img/work/${b.slug}-1024.webp" srcset="${srcset(b.slug, prefix, widths)}" sizes="${sizes}" width="1600" height="1000" alt="${esc(b.thumbnail.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}
const icon = {
  arrowRight: '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowLeft: '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M16 10H5M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  external: '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M8 4H4v12h12v-4M11 4h5v5M16 4l-7 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// ---------- Hero illustration: a tideline on a beach, as calm layered lines ----------
// A smooth wave from x0 to x1 at height y. Colors come from classes in site.css.
function wave(y, amp, len, x0 = -80, x1 = 1520, phase = 0) {
  let d = `M${x0} ${y}`;
  const half = len / 2;
  let x = x0 + phase % len;
  d = `M${x0} ${y} L${x} ${y}`;
  d += ` Q${x + half / 2} ${y - amp} ${x + half} ${y}`;
  x += half;
  while (x < x1) { d += ` T${x + half} ${y}`; x += half; }
  return d;
}
function band(y, amp, len, phase, bottom = 300) {
  return wave(y, amp, len, -80, 1520, phase) + ` L1520 ${bottom} L-80 ${bottom} Z`;
}
function heroArt() {
  // Small marks along the tideline: bits of weed and shell left by the last high tide.
  const marks = [];
  for (let i = 0; i < 34; i++) {
    const x = 24 + i * 42 + ((i * 37) % 17);
    const y = 236 + Math.sin(i * 0.55) * 6 + ((i * 13) % 5);
    marks.push(`<path class="art-mark" d="M${x} ${y.toFixed(1)}h${8 + (i % 3) * 4}"/>`);
  }
  const shells = [[214, 238], [688, 234], [1096, 242]].map(([x, y]) => `<circle class="art-shell" cx="${x}" cy="${y}" r="3.2"/>`);
  return `<svg class="hero-art__svg" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <circle class="art-sun" cx="1010" cy="112" r="34"/>
  <path class="art-horizon" d="M-80 112H1520"/>
  <path class="art-sea" d="${band(112, 0, 400, 0)}"/>
  <path class="art-swell" d="${wave(130, 3, 260, -80, 1520, 40)}"/>
  <path class="art-swell art-swell--b" d="${wave(148, 4, 320, -80, 1520, 120)}"/>
  <g class="art-shore">
    <path class="art-shallow" d="${band(168, 7, 360, 60)}"/>
    <path class="art-foam" d="${wave(168, 7, 360, -80, 1520, 60)}"/>
    <path class="art-sand" d="${band(190, 9, 420, 200)}"/>
    <path class="art-wet" d="${wave(204, 6, 380, -80, 1520, 150)}"/>
  </g>
  <path class="art-tide" d="${wave(222, 5, 300, -80, 1520, 90)}"/>
  <g class="art-marks">${marks.join('')}${shells.join('')}</g>
  <path class="art-tide art-tide--old" d="${wave(256, 4, 340, -80, 1520, 10)}"/>
</svg>`;
}

// ---------- Page frame ----------
function head({ title, description, rel, prefix, image, imageAlt, type = 'website', absoluteAssets = false }) {
  const robots = site.allowSearchIndexing ? '' : '\n<meta name="robots" content="noindex">';
  const url = pageUrl(rel);
  const a = prefix;
  // GitHub Pages serves 404.html at whatever address was missing, at any depth,
  // so that page sets its base to the site root (skipped when opened as a file).
  const base = absoluteAssets ? `\n<script>if (location.protocol !== 'file:') document.write('<base href="${BASE_PATH}">');</script>` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">${base}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">${robots}
${rel === '404.html' ? '' : `<link rel="canonical" href="${url}">\n`}<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(site.title)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${a}favicon.ico" sizes="any">
<link rel="icon" href="${a}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${a}apple-touch-icon.png">
<link rel="preload" href="${a}fonts/fraunces-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${a}fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a}tokens.css">
<link rel="stylesheet" href="${a}components.css">
<link rel="stylesheet" href="${a}site.css">
</head>`;
}

function nav(prefix, current) {
  const home = `${prefix}index.html`;
  const item = (href, label, key) => {
    const cur = current === key ? ' aria-current="page"' : (current === 'case' && key === 'work' ? ' aria-current="true"' : '');
    return `<li><a class="tl-nav__link" href="${href}"${cur}>${label}</a></li>`;
  };
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="tl-nav site-nav">
  <nav class="tl-nav__inner" aria-label="Main">
    <a class="tl-nav__brand" href="${home}"><img src="${prefix}assets/logo-lockup.svg" width="132" height="40" alt="Tideline Learning Studio, home"></a>
    <ul class="tl-nav__links">
      ${item(current === 'home' ? '#work' : `${home}#work`, 'Selected work', 'work')}
      ${item(current === 'home' ? '#how' : `${home}#how`, 'How I build', 'how')}
      ${item(current === 'home' ? '#about' : `${home}#about`, 'About', 'about')}
    </ul>
  </nav>
</header>`;
}

function footer(prefix) {
  return `<footer class="site-foot">
  <div class="wrap site-foot__inner">
    <div class="site-foot__brand">
      <img src="${prefix}assets/logo-lockup.svg" width="132" height="40" alt="Tideline Learning Studio">
      <p class="tl-small">Selected work: ${builds.length} sample builds for a fictional learning design studio. The code, tests and live builds are real.</p>
    </div>
    <ul class="site-foot__links tl-small">
      <li><a href="${prefix}index.html#work">Selected work</a></li>
      <li><a href="${prefix}index.html#contact">Contact</a></li>
      <li><a href="${prefix}credits.html">Credits</a></li>
      <li><a href="${site.github}">GitHub</a></li>
    </ul>
    <p class="site-foot__meta tl-fine">Built from 3 small data files, with no frameworks. Last updated ${longDate(site.lastUpdated)}.</p>
  </div>
</footer>`;
}

function page({ rel, title, description, image, imageAlt, current, body, type, absoluteAssets }) {
  const depth = rel.split('/').length - 1;
  const prefix = '../'.repeat(depth);
  return `${head({ title, description, rel, prefix, image, imageAlt, type, absoluteAssets })}
<body class="tl-base">
${nav(prefix, current)}
<main id="main" tabindex="-1">
${body(prefix)}
</main>
${footer(prefix)}${absoluteAssets ? `
<script>// With a base set, keep in-page links (the skip link) on this page.
document.querySelectorAll('a[href^="#"]').forEach(a => { a.href = location.href.split('#')[0] + a.getAttribute('href'); });</script>` : ''}
</body>
</html>
`;
}

// ---------- Home ----------
const groups = builds.reduce((m, b) => (m[b.audienceGroup] = (m[b.audienceGroup] || 0) + 1, m), {});
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const countWord = n => NUM_WORDS[n] || String(n);
const capital = s => s[0].toUpperCase() + s.slice(1);

function card(b, i) {
  return `<li class="work-card">
  <div class="work-card__media">${phoneSource(b, '')}${thumb(b, '', '(min-width: 1100px) 360px, (min-width: 701px) 46vw, 92vw', { eager: i < 1, cls: 'work-card__img', widths: [640, 1024] })}</picture></div>
  <p class="work-card__kicker">${esc(b.audience)}</p>
  <h3 class="work-card__title"><a class="work-card__link" href="work/${b.slug}.html">${esc(b.name)}</a></h3>
  <p class="work-card__pitch">${esc(b.pitch)}</p>
  <p class="work-card__skills">${b.skills.slice(0, 3).map(esc).join('<span aria-hidden="true"> · </span><span class="visually-hidden">, </span>')}</p>
</li>`;
}

const PRINCIPLES = [
  ['One clear idea per tool', 'Each build does one job well: one droplet’s path, one hard conversation, one reading. Small scope is what lets a tool be finished, tested and handed over.'],
  ['Accessible from the first commit', 'Every page has to pass WCAG 2.2 AA contrast at 1280px and 390px before it ships. Keyboard use, screen reader announcements and reduced motion are tested in code, not promised.'],
  ['Tests that say what they don’t cover', 'The food safety app runs 518 checks and the feedback simulation plays all 6,269 paths. Each build also has a test plan that lists what still needs a real phone, a real LMS or a real class.'],
  ['Light enough for a school network', 'No frameworks. The builds that must work offline or inside a locked-down LMS host their own fonts and make no outside requests. 3D loads only on devices that can show it.'],
  ['Fresh eyes before hand-off', 'A separate reviewer plays each build in role, such as a new line cook and a food safety inspector, or a manager about to have the conversation for real. Their findings get fixed, or answered in writing.'],
];

function home() {
  const groupLine = Object.entries(groups).map(([g, n]) => `${n} for ${g === 'Studio' ? 'the studio itself' : g.toLowerCase()}`).join(', ');
  return page({
    rel: 'index.html',
    title: site.title,
    description: site.description,
    image: 'img/share/home.jpg',
    imageAlt: 'Tideline Learning Studio: Selected work. A calm illustration of a tideline on a beach beside thumbnails of the builds.',
    current: 'home',
    body: () => `<section class="hero" aria-labelledby="hero-h">
  <div class="wrap hero__inner">
    <p class="tl-label">Tideline Learning Studio · Selected work</p>
    <h1 id="hero-h" class="tl-display hero__title">Learning tools that do <em>one thing</em> well.</h1>
    <p class="tl-lead hero__lead">I design and build learning tools for schools and workplaces. Here are ${builds.length}, from a 3D cell to an AI tutor: each one live, tested and written up with what failed first.</p>
    <p class="hero__cta"><a class="tl-btn tl-btn--primary" href="#work">See the work ${icon.arrowRight}</a></p>
  </div>
  <div class="hero-art">${heroArt()}</div>
</section>

<section id="work" class="section work" aria-labelledby="work-h">
  <div class="wrap">
    <div class="section__head">
      <h2 id="work-h" class="tl-h2">Selected work</h2>
      <p class="section__intro">${capital(groupLine)}. Each case study covers the problem, the decision, the build and the result.</p>
    </div>
    <ul class="work-grid" role="list">
${builds.map(card).join('\n')}
    </ul>
  </div>
</section>

<section id="how" class="section how" aria-labelledby="how-h">
  <div class="wrap how__inner">
    <div class="how__intro">
      <h2 id="how-h" class="tl-h2">How I build</h2>
      <hr class="tl-accent-rule">
      <p class="section__intro">The same 5 habits run through every build here. The case studies show where each one paid off, and where it didn’t go far enough.</p>
    </div>
    <ol class="how__list" role="list">
${PRINCIPLES.map(([t, d], i) => `      <li class="how__item"><span class="how__num" aria-hidden="true">${i + 1}</span><div><h3 class="how__title">${esc(t)}</h3><p>${esc(d)}</p></div></li>`).join('\n')}
    </ol>
  </div>
</section>

<section id="about" class="section about" aria-labelledby="about-h">
  <div class="wrap about__inner">
    <h2 id="about-h" class="tl-h2">About</h2>
    <div class="about__text">
      <p class="about__lead">Tideline Learning Studio is the name I build under: a small learning design studio for teachers, instructional designers and corporate trainers.</p>
      <p>The studio, its clients and their learners are fictional, so these are sample projects. The code, the tests and the live builds are real, and so is every number in the case studies. None of the builds has met real learners yet, so instead of results I haven’t got, each case study says what I’d measure in a pilot.</p>
      <p>This site is built the same way as the work: 3 small data files, no frameworks, and the studio’s brand check at laptop and phone sizes. All the code is <a href="${site.github}">on GitHub</a>.</p>
      <p class="about__contact" id="contact"><span class="tl-label">Contact</span> To talk about a project or any of these builds, start with <a href="${site.github}">my GitHub profile</a>.</p>
    </div>
  </div>
</section>`,
  });
}

// ---------- Case study ----------
function caseStudy(b, i) {
  const prev = builds[(i - 1 + builds.length) % builds.length];
  const next = builds[(i + 1) % builds.length];
  const blob = f => `${b.repo}/blob/main/${f}`;
  const section = (id, n, title, inner) => `<section class="case__section" id="${id}" aria-labelledby="${id}-h">
        <h2 id="${id}-h" class="case__h2"><span class="case__num" aria-hidden="true">0${n}</span> ${title}</h2>
        ${inner}
      </section>`;
  return page({
    rel: `work/${b.slug}.html`,
    title: `${b.name}: a case study · Tideline Learning Studio`,
    description: b.pitch,
    image: `img/share/${b.slug}.jpg`,
    imageAlt: `${b.name}, a Tideline Learning Studio case study: the title and one-line pitch beside a screenshot of the build.`,
    type: 'article',
    current: 'case',
    body: p => `<article class="case">
  <header class="wrap case__head">
    <p class="case__back"><a href="${p}index.html#work">${icon.arrowLeft}<span>All work</span></a></p>
    <p class="tl-label">${esc(b.audience)}</p>
    <h1 class="tl-h1 case__title">${esc(b.name)}</h1>
    <p class="tl-lead case__lead">${esc(b.pitch)}</p>
    <div class="tl-btn-group">
      <a class="tl-btn tl-btn--primary" href="${b.live}">Open the live build ${icon.external}</a>
      <a class="tl-btn tl-btn--secondary" href="${b.repo}">Read the code</a>
    </div>
  </header>

  <figure class="wrap case__figure">
    <div class="case__frame">${phoneSource(b, p)}${thumb(b, p, '(min-width: 1200px) 1100px, 94vw', { eager: true, cls: 'case__img' })}</picture></div>
    <figcaption class="tl-small">Captured from a local run of the build’s own code, ${longDate(b.captured)}.</figcaption>
  </figure>

  <div class="wrap">
    <dl class="case__numbers">
${b.numbers.map(n => `      <div class="case__number"><dt>${esc(n.label)}</dt><dd>${esc(n.value)}</dd></div>`).join('\n')}
    </dl>
  </div>

  <div class="wrap case__body">
    <aside class="case__facts" aria-label="Project facts">
      <dl>
        <div><dt>For</dt><dd>${esc(b.audience)}</dd></div>
        <div><dt>Skills</dt><dd>${b.skills.map(esc).join(', ')}</dd></div>
        <div><dt>Tools</dt><dd>${b.tools.map(esc).join(', ')}</dd></div>
        <div><dt>Live build</dt><dd><a href="${b.live}">${esc(shortUrl(b.live))}</a></dd></div>
        <div><dt>Code</dt><dd><a href="${b.repo}">${esc(shortUrl(b.repo))}</a></dd></div>
        <div><dt>Last checked</dt><dd>${b.factsChecked === b.lastChecked ? `${longDate(b.lastChecked)}: facts and links` : `Facts ${longDate(b.factsChecked)}; links ${longDate(b.lastChecked)}`}</dd></div>
      </dl>
    </aside>

    <div class="case__story">
      ${section('problem', 1, 'The problem', paras(b.problem))}
      ${section('decision', 2, 'The decision', paras(b.decision))}
      ${section('build', 3, 'The build', `${paras(b.build)}
        <h3 class="case__h3">What was hard</h3>
        ${paras(b.hard)}
        <h3 class="case__h3">What failed first</h3>
        ${paras(b.failedFirst)}`)}
      ${section('result', 4, 'The result', `${paras(b.result)}
        <div class="tl-callout case__pilot">
          <span class="tl-callout__title">What I’d measure in a pilot</span>
          <p>There are no real learner results yet: this is a sample build for a fictional studio. A first pilot would measure:</p>
          <ul>${b.pilot.map(x => `<li>${text(x)}</li>`).join('')}</ul>
        </div>`)}
      <section class="case__cta" aria-labelledby="cta-h">
        <h2 id="cta-h" class="case__cta-title">Want something like this for your school or team?</h2>
        <p>Try the live build first. Then get in touch through my GitHub profile: tell me who the learners are and the one thing they need to get better at.</p>
        <div class="tl-btn-group">
          <a class="tl-btn tl-btn--primary" href="${b.live}">Open the live build ${icon.external}</a>
          <a class="tl-btn tl-btn--secondary" href="${site.github}">Get in touch on GitHub</a>
        </div>
      </section>
      <p class="case__sources tl-small">Written from the repo’s own files: ${b.evidence.map(f => `<a href="${blob(f)}"><code>${esc(f)}</code></a>`).join(', ')}, and its commit history.</p>
    </div>
  </div>

  <nav class="wrap case__pager" aria-label="More work">
    <a class="case__pager-link" href="${prev.slug}.html"><span class="case__pager-dir">${icon.arrowLeft} Previous</span><span class="case__pager-name">${esc(prev.name)}</span></a>
    <a class="case__pager-link case__pager-link--next" href="${next.slug}.html"><span class="case__pager-dir">Next ${icon.arrowRight}</span><span class="case__pager-name">${esc(next.name)}</span></a>
  </nav>
</article>`,
  });
}

// ---------- 404 ----------
function notFound() {
  return page({
    rel: '404.html',
    title: `Page not found · ${site.title}`,
    description: site.description,
    image: 'img/share/home.jpg',
    imageAlt: 'Tideline Learning Studio: Selected work.',
    current: 'none',
    absoluteAssets: true,
    body: p => `<section class="wrap not-found" aria-labelledby="nf-h">
  <p class="tl-label">Page not found</p>
  <h1 id="nf-h" class="tl-h1">This page has washed out with the tide.</h1>
  <p class="tl-lead">The address may be mistyped, or the page may have moved. Every build is still here.</p>
  <p><a class="tl-btn tl-btn--primary" href="${p}index.html#work">See all the work ${icon.arrowRight}</a></p>
  <ul class="not-found__list" role="list">
${builds.map(b => `    <li><a href="${p}work/${b.slug}.html">${esc(b.name)}</a> <span class="tl-small">${esc(b.audience)}</span></li>`).join('\n')}
  </ul>
</section>`,
  });
}

// ---------- Credits ----------
const buildName = slug => slug === 'site' ? 'This site' : (builds.find(b => b.slug === slug) || {}).name;
for (const g of credits.groups) for (const it of g.items) for (const u of it.usedIn) if (!buildName(u)) throw new Error(`credits.json: "${it.name}" lists unknown build "${u}"`);
const isLocal = u => !/^https?:/.test(u);

function creditsPage() {
  return page({
    rel: 'credits.html',
    title: `Credits · ${site.title}`,
    description: 'The typefaces, code, data, sources and services the nine Tideline builds and this site use, with their licences.',
    image: 'img/share/home.jpg',
    imageAlt: 'Tideline Learning Studio: Selected work.',
    current: 'credits',
    body: p => `<div class="wrap credits">
  <header class="credits__head">
    <p class="tl-label">Credits</p>
    <h1 class="tl-h1">Credits and licences</h1>
    <p class="tl-lead">The typefaces, code, data, sources and services behind the ${builds.length} builds and this site, found in each build’s README, licence files, package list and code. Last checked ${longDate(credits.checked)}.</p>
    <nav aria-label="On this page"><ul class="credits__toc" role="list">${credits.groups.map(g => `<li><a href="#${g.id}">${esc(g.title)}</a></li>`).join('')}<li><a href="#notes">Notes</a></li></ul></nav>
  </header>
${credits.groups.map(g => `  <section class="credits__group" id="${g.id}" aria-labelledby="${g.id}-h">
    <div class="credits__group-head">
      <h2 id="${g.id}-h" class="tl-h2">${esc(g.title)}</h2>
      <p>${text(g.intro)}</p>
    </div>
    <ul class="credits__list" role="list">
${g.items.map(it => `      <li class="credit">
        <h3 class="credit__name">${it.url ? `<a href="${it.url}">${esc(it.name)}</a>` : esc(it.name)}${it.gap ? ' <span class="tl-tag credit__gap">Not recorded</span>' : ''}</h3>
        ${it.by ? `<p class="credit__by">${text(it.by)}</p>` : ''}
        <p class="credit__what">${text(it.what)}</p>
        <dl class="credit__meta">
          <div><dt>Licence</dt><dd>${it.licenseUrl ? `<a href="${isLocal(it.licenseUrl) ? p + it.licenseUrl : it.licenseUrl}">${esc(it.license)}</a>` : esc(it.license)}</dd></div>
          <div><dt>Used in</dt><dd>${it.usedIn.map(u => u === 'site' ? 'This site' : `<a href="${p}work/${u}.html">${esc(buildName(u))}</a>`).join(', ')}</dd></div>
          ${it.detail ? `<div><dt>Details</dt><dd><a href="${it.detail}">${esc(it.detail.split('/').slice(-1)[0] || 'In the repo')}</a> in the repo</dd></div>` : ''}
        </dl>
      </li>`).join('\n')}
    </ul>
  </section>`).join('\n')}
  <section class="credits__group" id="notes" aria-labelledby="notes-h">
    <div class="credits__group-head"><h2 id="notes-h" class="tl-h2">Notes</h2></div>
    <div class="tl-callout credits__notes">
      <span class="tl-callout__title">Good to know</span>
      ${credits.notes.map(n => `<p>${text(n)}</p>`).join('\n      ')}
    </div>
  </section>
</div>`,
  });
}

function creditsMd() {
  const link = (label, url) => url ? `[${label}](${url})` : label;
  const used = it => it.usedIn.map(u => u === 'site' ? 'this site' : `[${buildName(u)}](${pageUrl(`work/${u}.html`)})`).join(', ');
  return `# Credits

The typefaces, code, data, sources and services the ${builds.length} Tideline builds and this site use, with their licences. Generated from \`credits.json\` by \`scripts/build.cjs\`: edit that file, not this one. The same list is on the site at ${pageUrl('credits.html')}. Last checked ${longDate(credits.checked)}.

${credits.groups.map(g => `## ${g.title}

${smart(g.intro)}

${g.items.map(it => `- **${link(it.name, it.url)}**${it.gap ? ' (maker not recorded)' : ''}. ${it.by ? smart(it.by) + ' ' : ''}${smart(it.what)}
  Licence: ${link(it.license, it.licenseUrl)}. Used in: ${used(it)}.${it.detail ? ` Details: ${it.detail}` : ''}`).join('\n')}`).join('\n\n')}

## Notes

${credits.notes.map(n => `- ${smart(n)}`).join('\n')}
`;
}

// ---------- Sitemap and robots ----------
function sitemap() {
  const urls = [{ loc: SITE, lastmod: site.lastUpdated }, ...builds.map(b => ({ loc: pageUrl(`work/${b.slug}.html`), lastmod: [b.factsChecked, b.lastChecked].sort().pop() })), { loc: pageUrl('credits.html'), lastmod: credits.checked }];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
}
function robots() {
  return `# Search indexing is controlled by one setting: allowSearchIndexing in site.json.
# It is ${site.allowSearchIndexing ? 'true: pages can be indexed' : 'false: every page carries <meta name="robots" content="noindex">'}.
# Don't add Disallow here: crawlers have to read a page to see its noindex tag.
User-agent: *
Allow: /

Sitemap: ${SITE}sitemap.xml
`;
}

// ---------- Write ----------
const out = [['index.html', home()], ['credits.html', creditsPage()], ['CREDITS.md', creditsMd()], ['404.html', notFound()], ['sitemap.xml', sitemap()], ['robots.txt', robots()]];
builds.forEach((b, i) => out.push([`work/${b.slug}.html`, caseStudy(b, i)]));
fs.mkdirSync(path.join(ROOT, 'work'), { recursive: true });
// Remove case studies for builds no longer in builds.json.
for (const f of fs.readdirSync(path.join(ROOT, 'work'))) if (!builds.some(b => `${b.slug}.html` === f)) fs.unlinkSync(path.join(ROOT, 'work', f));
for (const [rel, html] of out) fs.writeFileSync(path.join(ROOT, rel), html);
console.log(`Built ${out.length} files from ${builds.length} builds. Search indexing: ${site.allowSearchIndexing ? 'on' : 'off (noindex)'}.`);
