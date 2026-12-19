# GWWW

Source for [goodwonderworks.com](https://goodwonderworks.com), a static site hosted on GitHub Pages.

| Path | What it is |
|---|---|
| `index.html`, `styles.css`, `favicon.svg` | Good Wonder Works home page |
| `wonderjar/` | WonderJar game pages (see `wonderjar/README.md`) |
| `robots.txt`, `sitemap.xml`, `llms.txt` | Site-wide files for search engines and AI assistants (must stay at the root) |

## How it works

- Every push to `main` publishes the site automatically (GitHub Pages, deploying from the root of `main`).
- `CNAME` tells GitHub Pages the custom domain. Don't delete it.
- `.nojekyll` makes GitHub serve the files as-is, with no Jekyll build step.

## Editing locally

Open `index.html` in a browser, or run a local server from the repo folder:

```sh
python -m http.server 8000
```

Then visit http://localhost:8000.

## DNS (Porkbun)

| Type  | Host    | Answer                |
|-------|---------|-----------------------|
| A     | (blank) | 185.199.108.153       |
| A     | (blank) | 185.199.109.153       |
| A     | (blank) | 185.199.110.153       |
| A     | (blank) | 185.199.111.153       |
| AAAA  | (blank) | 2606:50c0:8000::153   |
| AAAA  | (blank) | 2606:50c0:8001::153   |
| AAAA  | (blank) | 2606:50c0:8002::153   |
| AAAA  | (blank) | 2606:50c0:8003::153   |
| CNAME | www     | timmynoobi.github.io  |
