# WonderJar website

Static pages for the WonderJar iPhone game. They live in the `wonderjar/` folder of the GWWW repository, as a subpage (not the site's home page).

Address once GitHub Pages is turned on for GWWW: https://timmynoobi.github.io/GWWW/wonderjar/

| Page | What it is |
|---|---|
| `index.html` | Home: overview, features, screenshots, FAQ |
| `how-to-play.html` | Beginner's guide: rules, stars, recipes, boosters, modes |
| `support.html` | Support / contact (App Store "Support URL") |
| `privacy.html` | Privacy Policy (App Store "Privacy Policy URL") |

Discoverability (SEO and AI answer engines): every page has a clear description, canonical URL, Open Graph image and schema.org JSON-LD
(VideoGame + MobileApplication, FAQPage, HowTo, BreadcrumbList). `llms.txt` is a plain summary for AI assistants, and `sitemap.xml` lists every page.
(`robots.txt` only works at the site root, so it is not in this folder; without one, search and AI crawlers are allowed.)

When the game's facts change (level count, prices, App Store link), update them in `index.html` (visible text **and** the JSON-LD block),
`llms.txt` and `how-to-play.html`, and bump `lastmod` in `sitemap.xml`.

Fonts: Lilita One and Fredoka, SIL Open Font License (see `assets/fonts/`).
