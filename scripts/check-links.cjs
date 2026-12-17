#!/usr/bin/env node
/*
  Link checker for builds.json.

  Checks every build's live address and repo address. Each build whose two
  links both work gets today's date in its lastChecked field; a build with a
  broken link keeps its old date. If anything is broken, the script prints a
  clear list and exits with code 1.

  node scripts/check-links.cjs                 check, then update builds.json
  node scripts/check-links.cjs --dry-run       check only, write nothing
  node scripts/check-links.cjs --data f.json   use another data file
  node scripts/check-links.cjs --map https://github.com/=http://127.0.0.1:8080/gh/
                                               send matching addresses somewhere else
                                               (for testing against a local server)

  A link counts as working when it answers with a status below 400 after
  following redirects. Each link gets 3 tries, 20 seconds each, before it
  counts as broken. The weekly workflow (.github/workflows/check-links.yml)
  runs this, rebuilds the site and saves the new dates.
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const flag = name => args.includes(name);
const values = name => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));

const DATA = path.resolve(values('--data')[0] || path.join(ROOT, 'builds.json'));
const DRY = flag('--dry-run');
const MAPS = values('--map').map(m => {
  const at = m.indexOf('=');
  if (at < 1) throw new Error(`--map needs FROM=TO, got "${m}"`);
  return [m.slice(0, at), m.slice(at + 1)];
});
const TRIES = 3;
const TIMEOUT_MS = 20000;
const TODAY = process.env.CHECK_DATE || new Date().toISOString().slice(0, 10);

const target = url => {
  for (const [from, to] of MAPS) if (url.startsWith(from)) return to + url.slice(from.length);
  return url;
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function once(url, method) {
  const res = await fetch(url, {
    method,
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'user-agent': 'portfolio-link-check' },
  });
  if (res.body) await res.body.cancel().catch(() => {});
  return res.status;
}

async function check(url) {
  let last = '';
  for (let i = 1; i <= TRIES; i++) {
    try {
      let status = await once(target(url), 'HEAD');
      // Some servers refuse HEAD; ask again with GET before calling it broken.
      if (status === 405 || status === 403 || status === 501) status = await once(target(url), 'GET');
      if (status < 400) return { ok: true, status };
      last = `status ${status}`;
      if (status === 404 || status === 410) break; // gone is gone; don't retry
    } catch (err) {
      last = err.name === 'TimeoutError' ? `no answer in ${TIMEOUT_MS / 1000} s` : (err.cause && err.cause.code) || err.message;
    }
    if (i < TRIES) await sleep(1000 * i);
  }
  return { ok: false, why: last };
}

(async () => {
  const raw = fs.readFileSync(DATA, 'utf8');
  const { builds } = JSON.parse(raw);
  console.log(`Checking ${builds.length * 2} links from ${path.relative(process.cwd(), DATA) || DATA}${MAPS.length ? ' (with address mapping)' : ''}\n`);

  const broken = [];
  const passed = [];
  await Promise.all(builds.map(async b => {
    const results = await Promise.all([['live build', b.live], ['repo', b.repo]].map(async ([kind, url]) => ({ kind, url, ...(await check(url)) })));
    for (const r of results) if (!r.ok) broken.push({ slug: b.slug, name: b.name, ...r });
    if (results.every(r => r.ok)) passed.push(b.slug);
  }));

  for (const b of builds) {
    const mine = broken.filter(x => x.slug === b.slug);
    console.log(`  ${mine.length ? 'BROKEN' : 'ok    '} ${b.slug}`);
  }

  // Update dates by editing the text, so the file keeps its hand-made layout.
  let text = raw;
  for (const slug of passed) {
    const start = text.indexOf(`"slug": "${slug}"`);
    const next = text.indexOf('"slug": "', start + 1);
    const end = next === -1 ? text.length : next;
    const block = text.slice(start, end).replace(/("lastChecked":\s*")\d{4}-\d{2}-\d{2}(")/, `$1${TODAY}$2`);
    text = text.slice(0, start) + block + text.slice(end);
  }
  JSON.parse(text); // never write a file that doesn't parse
  if (!DRY && text !== raw) fs.writeFileSync(DATA, text);
  console.log(`\n${passed.length} of ${builds.length} builds passed${DRY ? '' : `; their lastChecked is now ${TODAY}`}.`);

  if (broken.length) {
    console.log(`\n${broken.length} broken link${broken.length === 1 ? '' : 's'}:`);
    for (const x of broken) console.log(`  - ${x.name} (${x.slug}), ${x.kind}: ${x.url}\n      ${x.why}`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Broken links\n\n| Build | Link | Address | Problem |\n| --- | --- | --- | --- |\n${broken.map(x => `| ${x.name} | ${x.kind} | ${x.url} | ${x.why} |`).join('\n')}\n`);
    }
    process.exit(1);
  }
  console.log('All links work.');
})().catch(err => { console.error(err); process.exit(2); });
