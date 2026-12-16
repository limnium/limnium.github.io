# limnium.github.io

The site at **www.limnium.org** — the home of Limnium, the place of the lake:
backup and multi-tier access without the compromises of Time Machine, CCC, or
cloud-backup tools.

Static HTML/CSS/JS with no build step or external dependencies, deployed to
GitHub Pages by GitHub Actions (`.github/workflows/deploy.yml`). The custom
domain is configured through the `CNAME` file (`www.limnium.org`) and the
repository Pages settings (Pages source: GitHub Actions). DNS lives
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
| `.github/workflows/deploy.yml` | GitHub Actions workflow that deploys the site to Pages |

## Local preview

```sh
python3 -m http.server 8000
# open http://localhost:8000/
```

## Deploy

Merge to `main`, or run **Actions → Deploy site to GitHub Pages → Run
workflow** manually. The workflow checks out the repo, configures Pages,
uploads the repository root as the Pages artifact, and deploys it with
`actions/deploy-pages`. Pages must remain in **GitHub Actions** source mode
with the `www.limnium.org` custom domain.
