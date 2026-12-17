// A small static server for the checks: serves the site at the same path it
// has on GitHub Pages (from site.json), with 404.html for missing pages.
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain' };

function start() {
  const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
  const base = new URL(site.siteUrl).pathname.replace(/\/?$/, '/');
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const send = (code, file) => {
      res.writeHead(code, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    };
    if (p.startsWith(base)) {
      let file = path.join(ROOT, p.slice(base.length));
      if (file.startsWith(ROOT) && !file.includes(`${path.sep}.git`)) {
        if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
        if (fs.existsSync(file) && fs.statSync(file).isFile()) return send(200, file);
      }
    }
    send(404, path.join(ROOT, '404.html'));
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => {
    const origin = `http://127.0.0.1:${server.address().port}`;
    r({ server, origin, url: origin + base, close: () => server.close() });
  }));
}
module.exports = { start, ROOT };
