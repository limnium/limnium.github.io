# limnium.github.io

The site at **www.limnium.org** — the home of Limnium, the place of the lake:
backup and multi-tier access without the compromises of Time Machine, CCC, or
cloud-backup tools.

Static HTML/CSS/JS with no build step or external dependencies, served by
GitHub Pages from `main` (root). The custom domain is configured through the
`CNAME` file (`www.limnium.org`) and the repository Pages settings. DNS lives
at the domain registrar: `www` is a CNAME to `limnium.github.io`, and the apex
uses GitHub Pages' A records with GitHub's automatic apex → `www` redirect.

## Files

| Path | Purpose |
|---|---|
| `index.html` | Landing page — hero, features, architecture, quickstart, status |
| `styles.css` | Dark-lake design system and responsive layout |
| `main.js` | Mobile navigation, copy-to-clipboard, scroll reveal (progressive enhancement) |
| `404.html` | Not-found page |
| `favicon.svg`, `og.png` | Brand icon and social card |
| `CNAME`, `.nojekyll` | GitHub Pages custom domain and raw static serving |
| `robots.txt`, `sitemap.xml` | Crawler hints |

## Local preview

```sh
python3 -m http.server 8000
# open http://localhost:8000/
```

## Deploy

Merge to `main`; GitHub Pages builds the static files automatically.
