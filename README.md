# Tideline Learning Studio: Selected Work

A portfolio of nine learning tools built for Tideline Learning Studio, a fictional learning design studio. Each build has a case study: the problem, the decision, the build (with what was hard and what failed first) and the result, with what a pilot would measure.

**Address:** https://portfolio.vibecodingforeducators.com/ (GitHub Pages, published from `main`, root folder, with the custom domain set by the `CNAME` file). The old address, `jettonmeador.github.io/portfolio/`, redirects there. See [DOMAIN.md](DOMAIN.md).

**Search indexing is off** for now: every page carries `noindex`. See [Turn on search indexing](#turn-on-search-indexing).

No frameworks and no build tools beyond Node: the pages are plain HTML generated from three data files (`builds.json`, `site.json`, `credits.json`).

## Add or change a build

1. Add an entry to `builds.json` (copy an existing one). Every field is required; `scripts/verify.cjs` says which are missing.
2. Clone the build's repo next to the others, then make its thumbnail from a local run:

   ```bash
   npm run capture -- path/to/clones captures/ my-new-build
   ```

   ```bash
   npm run thumbnails -- captures/ my-new-build
   ```

   Add the build to `PHONE_CROPS` in `scripts/make-thumbnails.cjs` too: a 4:3 crop of the part that tells its story, which the home page cards use on phones. Keep the thumbnail's alt text true for both the full image and the crop.

   With no recipe in `scripts/capture-builds.cjs`, the build is captured as it first loads. Add a recipe if a later state tells its story better.
3. Rebuild the pages and the share images, then check:

   ```bash
   npm run build && npm run share && npm test
   ```

4. Look at the screenshots at laptop and phone sizes:

   ```bash
   npm run shots
   ```

## Credits

`credits.json` lists every typeface, library, data source, service and tool the builds use, with its licence and which builds use it. `npm run build` makes both `credits.html` and `CREDITS.md` from it. When a build starts using something new, add it there; the build stops with an error if `usedIn` names a build that isn't in `builds.json`.

## Link check

`scripts/check-links.cjs` checks every live address and repo in `builds.json`. Each build whose 2 links work gets today's date in `lastChecked` . If anything is broken, it lists the build, the link, the address and the problem, and exits with an error. Each case study shows the date under "Last checked".

- **Weekly:** `.github/workflows/check-links.yml` runs it every Monday at 06:17 UTC (and on demand from the Actions tab), rebuilds the pages and commits the new dates to `main`. A broken link fails the run, and GitHub emails you about failed runs. The list is in the run's summary.
- **Locally:** `npm run links` checks the real addresses. `npm run test:links` tests the checker itself against a local server with one deliberately broken link, without contacting any real site.

The other two dates per build are set by hand: `factsChecked` (when the case study was last checked against the repo) and `captured` (when the thumbnail was taken).

## The domain

The site is on `portfolio.vibecodingforeducators.com`. [DOMAIN.md](DOMAIN.md) records what was set up (the DNS record and the `CNAME` file), what to check in Settings → Pages (the domain and Enforce HTTPS), how `robots.txt` and the sitemap work at the domain root, and how to undo or move it. Don't delete the `CNAME` file: the next deploy would drop the domain.

Every absolute address (canonical links, share tags, the address on the share images, the sitemap and `robots.txt`) comes from `siteUrl` in `site.json`. To change the address, change it there and in `CNAME`, then run `npm run build && npm run share && npm test`.

## Turn on search indexing

Set `"allowSearchIndexing": true` in `site.json`, then `npm run build`. That removes the `noindex` tag from every page. `sitemap.xml` and `robots.txt` are already in place.

On its own subdomain, the site's `robots.txt` is the one search engines read, and it names the sitemap, so they find every page on their own. Adding the domain in Google Search Console is still worth doing, to see what gets indexed.

## Checks

```bash
npm install
```

```bash
npm test
```

`npm test` builds the site, tests the link checker, runs the site checks, then the brand check at 1280px and 390px. `npm run shots` saves laptop and phone screenshots to look at. [TEST-PLAN.md](TEST-PLAN.md) lists everything that's checked automatically, and what to check by hand on a phone, with a keyboard, with a screen reader and after the domain change.

## Files

| Path | What it is |
| --- | --- |
| `builds.json` | All nine builds and their case studies |
| `credits.json` | Typefaces, code, data, services and tools the builds use, with licences |
| `site.json` | Title, address (`siteUrl`), GitHub link, last updated date, and `allowSearchIndexing` |
| `index.html`, `work/*.html`, `credits.html`, `CREDITS.md`, `404.html`, `sitemap.xml`, `robots.txt` | Generated by `scripts/build.cjs`. Don't edit by hand |
| `site.css` | Site styles (tokens only) and font loading |
| `tokens.css`, `components.css`, `scripts/check.cjs`, `assets/`, `favicon.*` | Copied unchanged from the Tideline brand kit |
| `fonts/` | Fraunces and Inter, self-hosted, with their SIL Open Font Licenses |
| `img/work/` | Thumbnails, WebP at 640, 1024 and 1600px wide, plus 4:3 phone crops at 640 and 960 |
| `img/share/` | Link-preview images, 1200 × 630, with the site address printed on each |
| `scripts/` | Build, capture, thumbnails, share images, screenshots, link check and checks |
| `.github/workflows/check-links.yml` | The weekly link check |
| `CNAME` | The custom domain, read by GitHub Pages. Keep it |
| `DOMAIN.md` | The custom domain: what was done, what to check, how to undo or move it |
| `TEST-PLAN.md` | Automatic checks, hand checks and how to run them |
| `CLAUDE.md` | Brand rules and this project's rules |
