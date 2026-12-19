# GWWW

Source for [goodwonderworks.com](https://goodwonderworks.com), the Good Wonder Works studio site, hosted on GitHub Pages.
Plain HTML, CSS and JavaScript with no build step: every push to `main` is live within a minute or two.

| Path | What it is |
|---|---|
| `index.html` | Studio home: hero, games (WonderJar, Patchkeeper), studio, contact |
| `404.html` | Page shown for a missing address |
| `assets/css/site.css` | All studio styles (the WonderJar panel borrows WonderJar's own look and fonts) |
| `assets/js/main.js` | Starfield, intro and scroll animations, screenshot gallery and lightbox |
| `assets/js/jar.js` | The little WonderJar jar you can drop elements into (physics by Matter.js, loaded only when it scrolls near) |
| `assets/vendor/` | GSAP 3.15.1 + ScrollTrigger and Matter.js 0.20.0, stored here so the site needs no outside server (see `LICENSES.md`) |
| `assets/fonts/` | Fraunces and Figtree, the studio mark's fonts (SIL Open Font License) |
| `assets/img/` | Web-sized brand art and Patchkeeper screenshots (made from the GW3D brand files) |
| `wonderjar/` | WonderJar game pages (see `wonderjar/README.md`) |
| `robots.txt`, `sitemap.xml`, `llms.txt` | Site-wide files for search engines and AI assistants (must stay at the root) |
| `CNAME` | Tells GitHub Pages the custom domain. Don't delete it. |
| `.nojekyll` | Serve the files as they are, with no Jekyll step |

## Preview locally

From the repo folder:

```sh
py -m http.server 8000
```

Then open http://localhost:8000. (Opening `index.html` straight from disk mostly works too, but the fonts and jar need a server.)

## Animations

Everything animated respects the visitor's "reduce motion" setting: the page then shows its final state with no movement,
and the jar still works. If GSAP fails to load, the page simply shows without animation.

## Brand

From GW3D `Docs/Game/BRAND.md`: deep indigo night, pale globe blue, saffron "Wonder" (`#f6b352`), amber thread (`#f2c14e`);
"Good Wonder Works" in Fraunces 700 with an italic saffron "Wonder", "G · W · W" in Figtree.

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
