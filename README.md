# biblive.app

Static website for Biblive, deployed to GitHub Pages by `.github/workflows/pages.yml` (uploads `docs/`) with the custom domain `biblive.app`.
It uses the app's design system: tokens from `dailybible/apps/mobile/src/core/theme`, Literata and Inter, and the app icon glyph.

## Build

```bash
npm install
npm run build                                   # docs/ (legal pages with owner placeholders become holding pages)
npm run build:preview                           # full legal drafts, for local review only; never commit this output
npm test                                        # src/i18n/*.json match Spanish key for key, same {placeholders}
python src/make_assets.py                       # fonts and screenshots (needs fonttools, brotli, pillow; app repo in ../dailybible or $DAILYBIBLE)
python src/make_assets.py malayalam             # only the Noto Sans Malayalam subset (fonttools, brotli)
node src/brand.mjs                              # icons, wordmark, social images from the app's brand sources (Chrome, network)
```

- Copy: `src/build.mjs` (`T.es`, `T.en`) for the home, `/get/`, legal and 404 pages. Launch line, store links and e-mails: `src/site.json`.
- Copy of `/regalo/` and `/pase/`: `src/i18n/{lang}.json`, one file per app language (es, en, pt, it, fr, pl, ro, tl, ml, ht; the app's `APP_LANGUAGES`).
  `page.*` is shared, `gift.*` and `pass.*` belong to each page; placeholders are `{name}`. Spanish is the source: change it first,
  then every other file, using the app's own words (`dailybible/apps/mobile/src/core/i18n/{lang}.json`, keys `gift.*`, `pass.*`, Settings).
  Verse references follow each language's usage ("Lucas 2, 11", "Luke 2:11"), and dates use each file's `months`, `date` and `dayOne`.
  `src/i18n-check.mjs` (`npm test`, and the build) refuses a file whose keys or placeholders differ from Spanish. New or changed
  translations need an independent review before they go live (app requirement FR-L10N-004).
- The build inlines each page's copy for all languages as `<script type="application/json" id="page-copy">` (data, so the CSP allows it).
  `src/i18n.js` picks the language: `?lang=xx`, then the visitor's earlier choice in the header switch (`localStorage`), then the browser's
  ordered `navigator.languages` (`fil` counts as Tagalog), then Spanish. The HTML itself is Spanish, so the page reads without scripts.
- Malayalam uses the app's Noto Sans Malayalam, subset to the Malayalam block (`docs/fonts/noto-sans-malayalam-*.woff2`); `site.css` adds it after
  Literata and Inter with a `unicode-range`, so only pages showing Malayalam download it.
  When a store link is set, its "coming soon" badge becomes a real link.
- Legal pages are rendered from the app repo's `../dailybible/legal/{es,en}/*.md` (single source).
  Controller details and the privacy address are in `src/legal.json`.
- No JavaScript, except `src/get.js` on the `/get/` pages, `src/i18n.js` with `src/regalo.js` on `/regalo/` and with `src/pase.js` on `/pase/` and `src/gift-link.js` on the 404 page (their CSP allows `script-src 'self'`; every other page keeps `script-src 'none'`). A strict Content-Security-Policy is set in every page; inline `style` attributes are blocked by it, so use classes.

## Pages

| Path | Source |
| --- | --- |
| `/`, `/en/` | home |
| `/privacidad/`, `/en/privacy/` | `legal/*/privacy.md` |
| `/terminos/`, `/en/terms/` | `legal/*/terms.md` |
| `/eliminar-cuenta/`, `/en/delete-account/` | `legal/*/delete-account.md` |
| `/get/`, `/en/get/` | the link in every social profile: `?src=<network>&ed=<edition>`. Phones go straight to their store once `src/site.json` has its link (Play install referrer `utm_source/medium/campaign`; App Store `ct=<src>-<ed>`); until then, and on computers, the page shows the store badges. Editions not in Spanish get `/en/get/`. `noindex`, not in the sitemap |
| `/regalo/` | gift opening page (app repo `docs/gifts-and-creators.md` 4.2). Gift links are `/regalo/<token>`: the 404 page (`src/gift-link.js`) moves the token into the fragment, and `src/regalo.js` reads `GET /v1/gifts/claim/<token>` from `site.json` `api` (AWS **dev**, the live backend; the API allows this origin by CORS) and opens the app (`app.scheme`, `app.androidPackage`). In the app's ten languages (`src/i18n`). `noindex` |
| `/pase/` | family pass page (app repo `docs/codes.md` 4.4, FR-COD-008). Pass links are `/pase/<token>`, moved into the fragment by the same 404 script. Static: pass labels stay in the admin tools, so it calls no API; `src/pase.js` opens `dailybible://pass/<token>` (Android intent with fallback), where the app asks for sign-in and claims the pass. In the app's ten languages (`src/i18n`). `noindex` |
