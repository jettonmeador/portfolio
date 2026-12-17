# The custom domain

The site's address is **https://portfolio.vibecodingforeducators.com/**. It used to be `https://jettonmeador.github.io/portfolio/`, and GitHub sends visitors from the old address to the new one, so links already shared still work.

The 9 builds the site links to stay where they are, at `jettonmeador.github.io/<build>/`.

## What we did (December 2026)

1. **DNS.** At the DNS provider for `vibecodingforeducators.com`, we added one record:

   | Type | Name | Value |
   | --- | --- | --- |
   | `CNAME` | `portfolio` | `jettonmeador.github.io` |

   The value is the account address only, with no `/portfolio` after it. GitHub finds the right repo from the custom domain.

2. **The custom domain setting.** Saving `portfolio.vibecodingforeducators.com` under Settings → Pages → Custom domain gave a server error. So instead we added a `CNAME` file at the root of the repo, on `main`, holding the one line `portfolio.vibecodingforeducators.com`. This site is published from the `main` branch, and for a site published from a branch, GitHub reads the custom domain from that file when it builds the site. (Saving the setting does the same thing: it commits this file.)

3. **The site's own addresses.** In `site.json`, `siteUrl` is now `https://portfolio.vibecodingforeducators.com/`. Every absolute address is built from it, so `npm run build` and `npm run share` moved all of them:
   - canonical links and the Open Graph `og:url` and `og:image` tags on every page;
   - every address in `sitemap.xml`, and the `Sitemap:` line in `robots.txt`;
   - the address printed at the bottom of each share image in `img/share/`;
   - the links in `CREDITS.md`;
   - the 404 page's base, which went from `/portfolio/` to `/`.

   Page-to-page links were relative already, so they didn't change.

4. **Search indexing stays off.** `allowSearchIndexing` is still `false` in `site.json`, so every page keeps `<meta name="robots" content="noindex">`.

## Still to check by hand

We didn't visit the live site from the working session, so these are for you, once the push to `main` has deployed (the Actions tab shows a "pages build and deployment" run):

- [ ] **Settings → Pages** shows `portfolio.vibecodingforeducators.com` under Custom domain, with "DNS check successful". If the field is empty, the earlier server error may have been temporary: type the domain again and press Save. It matches the `CNAME` file, so nothing else changes.
- [ ] **Enforce HTTPS** is ticked on the same screen. If the box is greyed out, GitHub is still getting the certificate for the domain, which can take up to 24 hours after the DNS check passes. Come back and tick it then.
- [ ] `https://portfolio.vibecodingforeducators.com/` opens the home page with its styles and thumbnails, and `https://jettonmeador.github.io/portfolio/` redirects to it.
- [ ] A made-up address such as `https://portfolio.vibecodingforeducators.com/no/such/page` shows the styled 404 page.
- [ ] Recommended: verify `vibecodingforeducators.com` with GitHub (your profile picture → Settings → Pages → Add a domain, then add the TXT record it shows). That stops anyone else's Pages site from claiming the domain or its subdomains.

`TEST-PLAN.md` has the full list of checks after the domain change.

## Keep in mind

- **Don't delete the `CNAME` file.** Without it, the next deploy drops the custom domain and the site goes back to the github.io address. The weekly link check's commits leave it alone.
- **If the site ever moves to a GitHub Actions deploy** instead of publishing from the branch, the `CNAME` file is ignored there: set the domain in Settings → Pages instead.
- **If your DNS provider has a proxy** (Cloudflare's orange cloud), keep it off ("DNS only") for this record. GitHub has to see its own servers to issue the HTTPS certificate.
- **Don't add a wildcard record** (`*.vibecodingforeducators.com`). It lets other Pages sites take over your subdomains.

## robots.txt and the sitemap

At `jettonmeador.github.io/portfolio/`, the site's `robots.txt` sat in a subfolder, where search engines don't read it. On its own subdomain, the site is the root, so:

- `https://portfolio.vibecodingforeducators.com/robots.txt` is the file search engines read. It allows everything (the `noindex` tags do the work while indexing is off) and names the sitemap.
- `https://portfolio.vibecodingforeducators.com/sitemap.xml` lists the home page, the Credits page and the 9 case studies at their new addresses.

When you're ready to be found, set `"allowSearchIndexing": true` in `site.json`, run `npm run build`, check, and push. Adding the domain in Google Search Console is worth doing then, to see what's indexed; submitting the sitemap there is optional, because `robots.txt` names it.

## Undo

1. Delete the `CNAME` file (or clear the domain in Settings → Pages, which deletes it for you).
2. Set `siteUrl` in `site.json` back to `https://jettonmeador.github.io/portfolio/`.
3. Run `npm run build && npm run share && npm test`, then push to `main`.
4. Remove the `portfolio` CNAME record at the DNS provider.

## Moving to another domain later

The same steps work for any address. For another subdomain, add a `CNAME` record pointing to `jettonmeador.github.io`. For a whole domain (`example.com`), add 4 `A` records on the bare name (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`), 4 `AAAA` records (`2606:50c0:8000::153` to `2606:50c0:8003::153`) and a `www` CNAME to `jettonmeador.github.io`; check these against GitHub's docs ("Managing a custom domain for your GitHub Pages site") first. Then change the domain in the `CNAME` file and in `siteUrl`, rebuild, regenerate the share images, test and push.
