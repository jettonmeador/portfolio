# Moving the site to your own domain

The site lives at `https://jettonmeador.github.io/portfolio/` today. This is how to move it to your own address later, such as `work.example.com` (a subdomain) or `example.com` (a whole domain). Replace `example.com` with your domain throughout.

There's no `CNAME` file in this repo on purpose. GitHub adds one when you set the custom domain (step 3).

**Which to choose:** a subdomain like `work.example.com` is the simpler choice. It takes one DNS record, and the rest of the domain stays free for other things.

## 1. Verify the domain with GitHub (do this first)

Verifying proves the domain is yours, so nobody else's Pages site can claim it if the site is ever switched off.

1. On GitHub, open your profile picture → **Settings** → **Pages** (under "Code, planning, and automation") → **Add a domain**.
2. Enter `example.com`. GitHub shows a TXT record, named something like `_github-pages-challenge-jettonmeador.example.com`.
3. Add that TXT record at your DNS provider, wait a few minutes, then press **Verify**.

Verifying `example.com` also covers its immediate subdomains, such as `work.example.com`.

## 2. Add the DNS records

At your DNS provider (where you bought the domain, or Cloudflare and similar):

**For a subdomain (`work.example.com`):** one record.

| Type | Name | Value |
| --- | --- | --- |
| `CNAME` | `work` | `jettonmeador.github.io` |

The value is the account address only, with no `/portfolio` and nothing after it. GitHub finds the right repo from the custom domain setting.

**For a whole domain (`example.com`):** these 4 `A` records and 4 `AAAA` records on the bare domain (the name is `@` at most providers), plus `www` so both addresses work.

| Type | Name | Value |
| --- | --- | --- |
| `A` | `@` | `185.199.108.153` |
| `A` | `@` | `185.199.109.153` |
| `A` | `@` | `185.199.110.153` |
| `A` | `@` | `185.199.111.153` |
| `AAAA` | `@` | `2606:50c0:8000::153` |
| `AAAA` | `@` | `2606:50c0:8001::153` |
| `AAAA` | `@` | `2606:50c0:8002::153` |
| `AAAA` | `@` | `2606:50c0:8003::153` |
| `CNAME` | `www` | `jettonmeador.github.io` |

Good to know:

- Remove any other `A`, `AAAA` or `CNAME` records on the same name first (a parking page, for example). Leave mail records (`MX`, `TXT`) alone.
- Don't use a wildcard record (`*.example.com`). It lets other people's Pages sites take over your subdomains.
- If your DNS provider offers a proxy (Cloudflare's orange cloud), turn it off ("DNS only") until HTTPS works in step 4.
- These are GitHub's published addresses. Check the current list in GitHub's docs, "Managing a custom domain for your GitHub Pages site", before you add them.

Check the records from a terminal (the answer can take from a few minutes to a few hours to appear):

```bash
dig work.example.com +noall +answer
```

## 3. Set the custom domain in the repo

1. In `jettonmeador/portfolio`, open **Settings** → **Pages**.
2. Under **Custom domain**, enter `work.example.com` (or `example.com`) and press **Save**.
3. GitHub checks the DNS. When the check passes, it shows "DNS check successful".

Because this site is published straight from the `main` branch, GitHub commits a `CNAME` file to `main` holding the domain. That's expected at this point. Pull it before you push again, and don't delete it, or the domain setting is lost.

## 4. Turn on Enforce HTTPS

On the same Settings → Pages screen, tick **Enforce HTTPS**. If the box is greyed out, GitHub is still getting the certificate for your domain; that can take up to 24 hours after the DNS check passes. Come back and tick it then. From then on, `http://` visits are sent to `https://`.

## 5. Point the site at its new address

The site builds every full address (canonical links, Open Graph tags, the sitemap, `robots.txt`) from one setting, so this is a one-line change.

1. In `site.json`, set `siteUrl` to the new address, ending in a slash:

   ```json
   "siteUrl": "https://work.example.com/",
   ```

2. Rebuild and check:

   ```bash
   npm run build && npm test
   ```

3. Commit and push to `main`.

All the page-to-page links are relative already, so nothing else needs editing. The 404 page sets its base from `siteUrl` too, so it moves from `/portfolio/` to `/` by itself.

GitHub sends visitors from the old address, `jettonmeador.github.io/portfolio/`, to the new one automatically, so links already shared on LinkedIn keep working.

## What changes for robots.txt and the sitemap

At `jettonmeador.github.io/portfolio/`, the site's `robots.txt` sits in a subfolder, and search engines only read `robots.txt` at the root of a domain. That's why the README says to submit the sitemap by hand today.

On its own domain or subdomain, the site *is* the root:

- `https://work.example.com/robots.txt` is the file search engines read. It allows everything and names the sitemap.
- Its `Sitemap:` line becomes `https://work.example.com/sitemap.xml` after the rebuild in step 5, and every address in the sitemap moves to the new domain too.
- Search engines find the sitemap from `robots.txt` on their own, so submitting it by hand becomes optional. Adding the domain in Google Search Console is still worth it, to see what's indexed.

Moving the site doesn't switch indexing on. Every page keeps its `noindex` tag until you set `"allowSearchIndexing": true` in `site.json` and rebuild (see the README). Do that step when you're ready to be found, not before.

## Things that stay the same

- The builds themselves stay at `jettonmeador.github.io/<build>/`. The case studies link there, and the weekly link check keeps checking those addresses.
- If you ever give the account site (`jettonmeador.github.io`) a custom domain too, project sites like this one appear under it unless they have their own. Setting this repo's own custom domain, as above, keeps it on its own address.

## Undo

Clear the custom domain in Settings → Pages and make sure the `CNAME` file is gone from `main` (delete it if it's still there), set `siteUrl` back to `https://jettonmeador.github.io/portfolio/`, rebuild and push. Then remove the DNS records.
