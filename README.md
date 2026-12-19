# WonderJar website

Static site for the WonderJar iPhone game, served by GitHub Pages from this repository's `main` branch.

Live: https://ffflora.github.io/wonderjar-site/

| Page | What it is |
|---|---|
| `index.html` | Home: overview, features, screenshots, FAQ |
| `how-to-play.html` | Beginner's guide: rules, stars, recipes, boosters, modes |
| `support.html` | Support / contact (App Store "Support URL") |
| `privacy.html` | Privacy Policy (App Store "Privacy Policy URL") |
| `404.html` | Not-found page |

Discoverability (SEO and AI answer engines): every page has a clear description, canonical URL, Open Graph image and schema.org JSON-LD
(VideoGame + MobileApplication, FAQPage, HowTo, BreadcrumbList). `llms.txt` is a plain summary for AI assistants, `sitemap.xml` lists every page,
and `robots.txt` allows search and AI crawlers.

When the game's facts change (level count, prices, App Store link), update them in `index.html` (visible text **and** the JSON-LD block),
`llms.txt` and `how-to-play.html`, and bump `lastmod` in `sitemap.xml`.

Fonts: Lilita One and Fredoka, SIL Open Font License (see `assets/fonts/`).
