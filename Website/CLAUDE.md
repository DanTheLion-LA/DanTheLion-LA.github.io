# TheLionsAlliance.com — bilingual editing rules

Loaded when working under `Website/`. The root `CLAUDE.md` carries the summary rule; this file carries the detail.

## Bilingual (EN / NL) — business pages must always be edited in BOTH languages

The TLA business pages below have Dutch mirrors at sibling `/nl/` paths:

| English page | Dutch mirror |
|---|---|
| `src/pages/index.astro` (`/`) | `src/pages/nl/index.astro` (`/nl/`) |
| `src/pages/puzzlequests/index.astro` | `src/pages/puzzlequests/nl/index.astro` |
| `src/pages/immersive/index.astro` | `src/pages/immersive/nl/index.astro` |
| `src/pages/jan-truijen/index.astro` | `src/pages/jan-truijen/nl/index.astro` |
| `src/pages/contact/index.astro` | `src/pages/contact/nl/index.astro` |
| `src/pages/touchscreens/index.astro` | `src/pages/touchscreens/nl/index.astro` |

**The homepage is the exception:** `src/pages/index.astro` and `src/pages/nl/index.astro` only pass `lang` to `src/components/drawn/HomePage.astro`, which holds every word in both languages side by side (`L('english', 'nederlands')`). Edit the homepage there.

**Design system:** a portfolio of drawings, see `DESIGN.md`; product facts: `PRODUCT.md`. Every business page imports `src/styles/drawn.css` and uses `src/components/drawn/` (`HallHead`, `Nav`, `Footer` with the KvK number, `CataloguePage`, `Plate`). General product names and the red notes in the page drawings: `plates.ts`, both languages side by side. No kickers above headings, no centred section headers, no new colours.

**The contact page** works the same way: every word in both languages is in `src/components/drawn/ContactForm.astro` (the typewriter itself: `src/scene/typewriter.js`, sounds in `public/sounds/typewriter/`).

**The homepage scene:** `src/scene/` (`drawn.js` 3D, `spots.js` labels and small sheets in both languages, `paper.js` the sheet that grows into a page). The model is built in `../../scene-prototype` (`build-drawn.bat`); then run `npm run scene` to copy it here. Pages opened in the growing sheet have their scripts re-run: page scripts must find their elements on load and use `document.querySelector('.paper') ?? window` for scrolling. Names in `plates.ts` and `spots.js` must match.

**Rule: any edit to one of these pages must update the matching pair.** When adding a new section, paragraph, badge, FAQ item, nav link, footer link, or content tweak to an English page, write the equivalent in the Dutch mirror in the same commit. Same for the other direction.

`src/pages/murder-mystery/` (+ `nl/`) is retired: moved to `src/pages/_archive/murder-mystery/` (Astro excludes any `_`-prefixed path segment under `src/pages/` from routing), kept as a backup, not linked from the live site.

Dutch translation register:
- Formal **`u`** for B2B / heritage partner-facing copy. Never use `je` or `jij` on these business pages.
- Studio voice stays first-person plural: `wij` / `we` / `ons`.
- **Don't translate word-for-word.** Write idiomatic Dutch with proper grammar and natural phrasing. *"Get in touch"* → *"Neem contact op"* (not *"Krijg in aanraking"*). *"How it works"* in a heading → *"Hoe het werkt"* or rephrased section heading; etc.
- **Keep brand names in English** as proper nouns: `The Lions Alliance`, `Puzzle Quests`, `Skeleton Key`, `Living Chronicle`, `Puzzle Lantern`, `WeddingCamBox`, `ShutterShare`, `Immersive Worlds`, `Magic Crystal`, `Moments` / `Experiences` (when used as pillar names).
- **Dutch story titles stay in Dutch** in both versions (`De Vlucht door de Peel`, `Het Pad van Dikke Mie`, `De Schat van het Dolle Moer`).
- **Contact form values are English** even on the Dutch page (`option value="..."` strings match across languages so backend email subjects stay consistent — only the user-visible option labels are translated).

Language toggle:
- Rendered by `src/components/drawn/Nav.astro` from its `alt` prop (the other language's URL): a plain "NL"/"EN" link before the Contact button.
- Mobile menu uses full-text equivalents: *"Bekijk in het Nederlands"* on EN pages, *"View in English"* on NL pages.
- Every page pair has reciprocal `<link rel="alternate" hreflang="en|nl|x-default" href="…" />` tags in `<head>`.

Pages **not** mirrored to Dutch (keep these English-only): `resume/`, `games/`, `planner/`, `blog/`. These are personal/portfolio surfaces with a different audience.

## The LionTap demo — `public/liontap-demo/`

`/touchscreens/` embeds a general demo, click-to-load, `?lang=nl|en`. It names no museum. It opens as our own table (our colours, lion and name: `STD` and `ONS` in `staat.js`); the visitor puts their own on it, and adds content in Beheer. (`public/medelotapps-demo/` and `public/verhalentafel-demo/` only redirect old links.)

| File | What |
|---|---|
| `bediening.js` + `bediening.css` | the controls, mounted on the page itself and **outside** the demo: buttons "De tafel" / "Beheer", three colours, example sets, logo, name. Creates the two frames in `.vt-podium` |
| `index.html` + `index.js` | the same controls and demo in its own tab |
| `tafel.html` + `tafel.js` | browser bootstrap for the real hub; stands in for the WPF host (injects manifest, product, strings, language) |
| `beheer.html` + `beheer.js` | simplified Beheer: home screen, timeline, photo albums, people, map places; "Bekijk op de tafel" opens the edited item |
| `staat.js` | the visitor's changes (sessionStorage key `liontap`), all derived colours with contrast checks, merging into the manifest |
| `huisstijl.css` | the drawn-style skin over `hub.css`, colours only through custom properties |
| `hub/` | copy of the product code, minus `apps/` and `vendor/` |

- **Nothing the visitor enters may ever leave the browser.** The page promises it. Every file goes through `DEMO.afbeelding` (`staat.js`): real type read from its first bytes (PNG, JPG, WebP, GIF; **no SVG**, it can hold code), at most 25 MB and 60 megapixels, then redrawn on a canvas (logo PNG 600×300, photo JPEG 900 px), so hidden data stays behind.
- **The frames have a Content-Security-Policy** (`<meta>`): no inline scripts, no traffic to other sites except YouTube's player. Keep scripts in files; a new outside source needs adding there. Escape all content text in `hub/` with `escapeHtml`.
- **Corners inside the apps are the product's own, rounded** (Daniel's choice); the controls around it follow the site and are square.
- **Three colours, three jobs:** main = whole areas, second = paper tint and small solids, accent = everything you can press. Text colours are computed; never hardcode a colour in `huisstijl.css`.
- **Changes in `hub/` are marked `Web demo`** (stage height from product.json, tile pictures, timeline plates and era text from data, logo in the header, `__LANG__`, YouTube, BC years, photo albums). Worth porting back: BC years, albums, and the lifespan fix in `collection.js` (a person's detail said "1850 – heden"), and the escaping of a place's subtitle in `placemap.js` and of initials in `generations.js`.
- **`content/` and `demo/` are generated** by `tools/demo/build_demo.py` (Wikipedia/Commons), `harvest_amsterdam.py` (map tiles) and `site_edition.py` (our own timeline texts and neutral interface texts, in four languages; safe to run on its own). Do not hand-edit the output.
- After a visible change, renew `public/images/touch-tafel/demo-poster-{nl,en}.webp` (1600×900 screenshot of `tafel.html`). The table in the 3D scene shows the same home screen (`table_screen` in `drawn.glb`, source `scene-prototype/tools/drawn/source/verhalentafel_home.jpg`), so renew that too, plus the pictures taken from the scene: `public/images/drawn/{table,scene-wide,scene-tall}.webp` and `og.jpg` (`scene-tall` = the phone's very first frame). Cloudflare keeps pictures for four hours: raise the `?v=` behind their addresses in `src/components/drawn/` when they change (the size sketches `tier-*.webp`: in both touchscreen pages), and don't open the new address before the deploy is done, or the old picture gets stored under it.

**Nothing of Museum Medelo's is in it**, and it should stay that way. The three films are National Geographic's, embedded through YouTube's player; never download them or serve them from our own origin.

`astro.config.mjs` excludes the folder from the dev watcher: its hundreds of files exhausted the file-handle limit (`EMFILE`).
