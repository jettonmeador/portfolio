#!/usr/bin/env node
/*
  Tests scripts/check-links.cjs against a local server, without contacting the
  live sites or GitHub. Every address in builds.json is mapped to 127.0.0.1.

  Run 1: one live address is deliberately broken (404). The checker must exit 1,
         name that build and link, give the other 8 builds the new date and
         leave the broken build's date alone.
  Run 2: nothing broken. The checker must exit 0 and date all 9.
  The local "GitHub" refuses HEAD requests, so the GET fallback is tested too,
  and one live address redirects, so redirects are followed.

  node scripts/test-check-links.cjs
*/
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const ROOT = path.join(__dirname, '..');
const { builds } = JSON.parse(fs.readFileSync(path.join(ROOT, 'builds.json'), 'utf8'));
const BROKEN = builds[builds.length - 1].slug;       // the one deliberately broken link
const REDIRECTS = builds[0].slug;
let breakIt = true;
const seen = [];

const server = http.createServer((req, res) => {
  seen.push(`${req.method} ${req.url}`);
  const gh = req.url.match(/^\/gh\/jettonmeador\/([\w-]+)$/);
  const pages = req.url.match(/^\/pages\/([\w-]+)\/$/);
  if (gh) {
    if (req.method === 'HEAD') { res.writeHead(405); return res.end(); }
    res.writeHead(builds.some(b => b.slug === gh[1]) ? 200 : 404, { 'content-type': 'text/html' });
    return res.end('<p>repo</p>');
  }
  if (req.url === `/pages/${REDIRECTS}`) { res.writeHead(301, { location: `/pages/${REDIRECTS}/` }); return res.end(); }
  if (pages && !(breakIt && pages[1] === BROKEN) && builds.some(b => b.slug === pages[1])) {
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end('<p>live</p>');
  }
  res.writeHead(404); res.end();
});

let failures = 0;
const ok = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };

server.listen(0, '127.0.0.1', () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'links-'));
  const data = path.join(dir, 'builds.json');
  const original = fs.readFileSync(path.join(ROOT, 'builds.json'), 'utf8');
  // One live address without its trailing slash, to exercise the redirect.
  fs.writeFileSync(data, original.replace(`https://jettonmeador.github.io/${REDIRECTS}/`, `https://jettonmeador.github.io/${REDIRECTS}`));
  const old = Object.fromEntries(builds.map(b => [b.slug, b.lastChecked]));
  const run = date => new Promise(resolve => {
    // Async spawn so this process keeps serving while the checker runs.
    const { spawn } = require('child_process');
    const child = spawn(process.execPath, [path.join(__dirname, 'check-links.cjs'), '--data', data,
      '--map', `https://github.com/=${base}/gh/`, '--map', `https://jettonmeador.github.io/=${base}/pages/`],
      { env: { ...process.env, CHECK_DATE: date, GITHUB_STEP_SUMMARY: '' } });
    let out = '';
    child.stdout.on('data', d => (out += d)); child.stderr.on('data', d => (out += d));
    child.on('close', status => resolve({ status, out }));
  });

  (async () => {
    console.log(`Run 1: ${BROKEN} live address deliberately broken`);
    let r = await run('2099-01-01');
    console.log(r.out.replace(/^/gm, '    | '));
    let after = JSON.parse(fs.readFileSync(data, 'utf8')).builds;
    ok(r.status === 1, 'exits with code 1');
    ok(/1 broken link:/.test(r.out) && r.out.includes(`(${BROKEN}), live build: https://jettonmeador.github.io/${BROKEN}/`), 'lists the broken build, which link and its address');
    ok(/status 404/.test(r.out), 'says why it is broken');
    ok(after.filter(b => b.slug !== BROKEN).every(b => b.lastChecked === '2099-01-01'), 'the other 8 builds get the new date');
    ok(after.find(b => b.slug === BROKEN).lastChecked === old[BROKEN], 'the broken build keeps its old date');
    ok(seen.some(s => s.startsWith('GET /gh/')), 'falls back to GET when HEAD is refused');
    ok(seen.includes(`HEAD /pages/${REDIRECTS}`) && seen.includes(`HEAD /pages/${REDIRECTS}/`), 'follows redirects');

    breakIt = false;
    console.log('\nRun 2: nothing broken');
    r = await run('2099-02-02');
    console.log(r.out.replace(/^/gm, '    | '));
    after = JSON.parse(fs.readFileSync(data, 'utf8')).builds;
    ok(r.status === 0 && /All links work\./.test(r.out), 'exits with code 0');
    ok(after.every(b => b.lastChecked === '2099-02-02'), 'all 9 builds get the new date');
    const layoutKept = fs.readFileSync(data, 'utf8').split('\n').length === original.split('\n').length;
    ok(layoutKept, 'builds.json keeps its layout (only dates change)');
    ok(seen.every(s => /^(HEAD|GET) \/(gh|pages)\//.test(s)), `every request (${seen.length}) went to the local server`);

    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(failures ? `\n${failures} check(s) failed.` : '\nLink checker test passed.');
    process.exit(failures ? 1 : 0);
  })();
});
