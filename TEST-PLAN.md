# Test plan

What's checked automatically, what a person has to check by hand, and how to run it all. The site is at https://portfolio.vibecodingforeducators.com/.

## How to run the checks

Once, to install Playwright:

```bash
npm install
```

Before every push to `main`:

```bash
npm test
```

That runs, in order: the build (`scripts/build.cjs`), the link checker's own test (`scripts/test-check-links.cjs`), the site checks (`scripts/verify.cjs`) and the brand check (`scripts/check.cjs`) on every page. It stops at the first failing step, and every failure starts with `FAIL`.

Then look at the pages yourself:

```bash
npm run shots
```

That saves laptop (1280 × 800) and phone (390 × 844) screenshots of every page in `shots/`. Add `-- --full` for whole pages. The checks can't judge layout, so look at the phone ones.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run check` | The brand check alone |
| `npm run test:links` | Tests the link checker against a local server, with one deliberately broken link. Contacts no real site. |
| `npm run links` | Checks the 18 real live and repo addresses, and updates `lastChecked` in `builds.json`. Contacts the live sites. |
| `npm run share` | Remakes the share images (after a thumbnail or the address changes) |

All checks run against a local server that serves the site at the same path as the live site, so none of them need the live site.

## What's tested automatically

**Data (`builds.json`, `credits.json`, `site.json`)**
- Every build has every field, a unique slug, real dates (`lastChecked`, `factsChecked`, `captured`), a pitch under 160 characters, and alt text.
- Every thumbnail, phone crop and share image exists and is within its size budget.
- No words the voice guide avoids ("simply", "just", "easy", "utilize", "leverage") and no exclamation marks.
- Every `usedIn` in `credits.json` names a real build (the build stops otherwise).

**Every page, at 390px (3x phone) and 1280px**
- The robots tag matches `allowSearchIndexing` (`noindex` while it's false).
- Title, description, canonical link on the site address, and Open Graph tags with a 1200 × 630 image that exists.
- One `h1`, no skipped heading levels, and every image has alt text, width and height.
- Fonts load, and every internal link and `#anchor` resolves.
- The first Tab stop is the skip link, and Enter on it stays on the page.
- No sideways scrolling, and no script errors.
- What a phone loads on arrival stays under 450 KB (the home page is about 434 KB).

**Brand check (`scripts/check.cjs`)**
- Every visible text element meets WCAG 2.2 AA contrast (4.5:1, or 3:1 for large text).
- Form control borders reach 3:1.
- No sideways scrolling at 390px.
- No undefined `--tl-*` tokens, and no raw hex colours in the stylesheets.

**Site-wide**
- With reduced motion, the hero illustration stays still; without it, it drifts.
- A missing address deep in the site gets the styled 404 page, with working styles and skip link.
- `sitemap.xml` lists the home page, Credits and the 9 case studies, and not the 404. `robots.txt` names the sitemap and blocks nothing.
- The `CNAME` file holds the host in `siteUrl`, the address is https at the domain root, and no page still points to the old `jettonmeador.github.io/portfolio/` address.

**Links (weekly, on GitHub)**
- `.github/workflows/check-links.yml` runs every Monday: it tests the checker, checks the 18 real addresses, saves the new dates to `main`, and fails with a list if anything is broken.

## Check by hand

These need a person. Do them before sharing the site widely, and again after big changes.

### On a phone

Use a real phone, ideally one iPhone (Safari) and one Android (Chrome). Open the site from a LinkedIn post or message, not only by typing the address, because LinkedIn opens links in its own browser.

- [ ] The link preview in LinkedIn shows the share image, title and description. (LinkedIn caches previews; the Post Inspector at linkedin.com/post-inspector refreshes them.)
- [ ] On the home page, the headline, one line about the work and the start of the first card show without much scrolling.
- [ ] Every card's picture is sharp and shows the build, not a blank box. Scroll quickly to the bottom and back.
- [ ] Tap a card: the case study opens, its picture is legible, and the 2 buttons are easy to tap.
- [ ] Open the live build and the code from a case study, and come back with the browser's Back button.
- [ ] Nothing scrolls sideways on any page, including Credits.
- [ ] Turn the phone sideways: nothing overlaps.
- [ ] With the phone's text size turned up (iOS: Settings → Accessibility → Display & Text Size → Larger Text), the text grows and nothing is cut off.
- [ ] With Reduce Motion on (iOS: Settings → Accessibility → Motion), the waves at the top of the home page stay still.
- [ ] On a slow connection (or with Low Data Mode on), the page is readable before the pictures arrive.

### With a keyboard only

On a laptop, without touching the mouse:

- [ ] The first Tab shows "Skip to content"; Enter moves focus to the main content.
- [ ] Tab reaches every link and button in a sensible order, and the focus ring is always visible.
- [ ] Each card is one Tab stop, and Enter opens its case study.
- [ ] On a case study, Tab reaches All work, both buttons, the facts links, the source links, the closing buttons and the Previous and Next links.
- [ ] On Credits, the links at the top jump to each section, and focus lands there.
- [ ] Nothing traps focus, and Shift+Tab goes back the same way.

### With a screen reader

Use VoiceOver on an iPhone or Mac (and NVDA with Firefox or Chrome on Windows if you can).

- [ ] The page title is read first and says which page this is.
- [ ] Headings make sense as a list (VoiceOver rotor → Headings): one page title, then the sections in order.
- [ ] Landmarks are there: the site navigation, the main content, "On this page" on Credits, "More work" on case studies, and the footer.
- [ ] Each card is read as one link with the build's name, not as a string of fragments.
- [ ] Each picture's description matches what's in it, on a phone (the tighter crop) and on a laptop (the full screenshot).
- [ ] The current page is announced in the navigation ("current page").
- [ ] Links that open the live builds and code say where they go.
- [ ] On case studies, each key number is read together with its label.
- [ ] On Credits, "Licence", "Used in" and "Details" are read with their values.
- [ ] The 404 page says the page wasn't found and offers a way back.

### After the domain change

Do these once the push to `main` has deployed (the Actions tab shows "pages build and deployment" finished). See `DOMAIN.md` for the background.

- [ ] Settings → Pages shows `portfolio.vibecodingforeducators.com` as the custom domain, with "DNS check successful".
- [ ] Enforce HTTPS is ticked. (It can take up to 24 hours to become available.)
- [ ] `https://portfolio.vibecodingforeducators.com/` loads with its styles, fonts and thumbnails, and the padlock shows a valid certificate.
- [ ] `http://portfolio.vibecodingforeducators.com/` redirects to `https://`.
- [ ] `https://jettonmeador.github.io/portfolio/` and a case study at the old address, such as `https://jettonmeador.github.io/portfolio/work/study-buddy.html`, redirect to the same page on the new domain.
- [ ] A made-up address, such as `https://portfolio.vibecodingforeducators.com/no/such/page`, shows the styled 404 page, and its links work.
- [ ] `https://portfolio.vibecodingforeducators.com/robots.txt` and `/sitemap.xml` open, and every address in them starts with `https://portfolio.vibecodingforeducators.com/`.
- [ ] View the source of any page: the `robots` tag says `noindex`, and `canonical`, `og:url` and `og:image` use the new domain.
- [ ] The LinkedIn Post Inspector shows the right image and title for the new address.
- [ ] The next weekly link check (or a manual run from the Actions tab) passes, and its commit keeps the `CNAME` file.

## Known limits

- The checks run in Chromium only. Safari and Firefox are covered by the hand checks above.
- The link checker treats any answer under 400 as working. It can't tell whether a live build works inside, only that it answers.
- The 9 builds have their own test plans in their repos. This plan covers the portfolio site only.
