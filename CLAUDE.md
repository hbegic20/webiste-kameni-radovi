# CLAUDE.md — Kameni Radovi Begić website

One-page marketing website for **Kameni Radovi Begić**, a stonemason business in **Vesela b.b., 70230 Bugojno, Bosnia and Herzegovina**. They build stone and brick grills, bread ovens, fireplaces, stone fences and walls, arched gates, facade cladding, paths and steps.

The site's idea is **"kamen po kamen" (stone by stone)**. The business's real photos are cut into their real stones and bricks, and those pieces fly in and assemble as the visitor scrolls. Every section is designed and approved; your job is to build it faithfully, fast and accessibly.

> Design reference: the approved canvas (desktop "✓ FINALNA STRANICA" + "Mobilni dizajn"). When this file and the canvas disagree, ask. Do not redesign.

---

## 1. Stack (decided)

| Area | Choice |
|---|---|
| Framework | **Nuxt 4** (Vue 3, `app/` directory), **static generation** (`nuxi generate`) |
| Language | **TypeScript** (strict) |
| Styling | **Plain CSS + CSS custom properties** (design tokens). Scoped `<style>` per component. No Tailwind, no UI kit. |
| Animation | **GSAP 3.13+** (ScrollTrigger, SplitText, DrawSVGPlugin; all free) + **Lenis** smooth scroll |
| Stone builds | Custom **`<canvas>` 2D renderer** (`utils/stoneRenderer.ts`) driven by GSAP progress |
| i18n | **@nuxtjs/i18n**: `bs` (default, no prefix), `de` (`/de`), `en` (`/en`) |
| Images | **@nuxt/image** (IPX at generate time → AVIF/WebP) |
| Forms | **Netlify Forms** (phase 2, see §11) |
| Hosting | **Netlify** (static) |
| Package manager | npm |

### Commands
```bash
npm run dev        # nuxi dev
npm run generate   # nuxi generate → .output/public locally; on Netlify the netlify preset writes dist/ (what Netlify deploys)
npm run preview    # serve the generated site locally
npm run lint       # eslint (@nuxt/eslint)
npm run typecheck  # nuxi typecheck
```
Before saying a task is done: `npm run lint && npm run typecheck && npm run generate` must pass, and you must check the page at **1440×900** and **390×844**, plus once with **prefers-reduced-motion: reduce**.

### netlify.toml
```toml
[build]
  command = "npm run generate"
  publish = "dist"
[[headers]]
  for = "/_nuxt/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
[[headers]]
  for = "/images/*"
  [headers.values]
    Cache-Control = "public, max-age=2592000"
[[headers]]
  for = "/_ipx/*"
  [headers.values]
    Cache-Control = "public, max-age=2592000"
[[headers]]
  for = "/data/*"
  [headers.values]
    Cache-Control = "public, max-age=2592000"
```

On Netlify, Nitro switches to its `netlify` static preset, which writes to `dist/` (with `_headers` and `_redirects`), hence `publish = "dist"`. `@nuxt/image` is pinned to `provider: 'ipx'` in `nuxt.config.ts`; without that it auto-selects Netlify Image CDN on Netlify, whose `/.netlify/images` URLs 404 during prerender and fail the build.

---

## 2. Project structure

```
app/
  app.vue
  pages/index.vue                 # composes the sections in order
  components/
    layout/SiteNav.vue            # desktop + mobile top bar, language switch
    layout/MobileCallBar.vue      # fixed bottom bar on phones: call + Viber
    layout/SiteFooter.vue
    layout/HammerCursor.vue       # desktop only (pointer: fine), §6
    sections/HeroGate.vue         # S1
    sections/ServicesSlabs.vue    # S2
    sections/WorkGrill.vue        # S3
    sections/ProcessSteps.vue     # S4
    sections/FacebookReels.vue    # S5
    sections/ContactMap.vue       # S6
    stone/StoneCanvas.vue         # wraps stoneRenderer, props: dataset, progress, fit
  composables/
    useGsap.ts                    # gsap.context per component + cleanup
    useLenis.ts                   # single Lenis instance synced with ScrollTrigger
    useMotionPrefs.ts             # reduced motion + desktop/mobile matchMedia
  utils/
    stoneRenderer.ts              # §5
    easing.ts                     # backOut, easeOut, inOut (match prototypes)
  assets/css/
    tokens.css                    # §3
    base.css                      # reset, typography, focus styles, cursor
  plugins/gsap.client.ts          # register plugins once, client only
i18n/locales/{bs,de,en}.json      # §9
public/
  images/…                        # from the assets package
  images/reels/…
  data/stones-*.json              # stone polygons (normalised 0..1)
  cursors/cursor-hammer*.png
tools/                            # python + opencv scripts that generated the stone data
netlify.toml
```

### Assets package (`kameni-radovi-assets.zip`)
Copy `images/`, `data/` and `cursors/` into `public/`, and `tools/` to the repo root.

| File | Use |
|---|---|
| `images/kapija.jpg` | S1 gate photo (the old `kapija-ghost.jpg` silhouette was removed, see §5; it is in git history) |
| `images/hero-kroz-luk-ograda.jpg` | S1 photo seen through the arch (background **C**, the stone fence) |
| `images/rostilj.jpg` (2048×1536) | S3 grill photo (ghost removed) |
| `images/stepenice.jpg` | S4 stone steps (frame from a reel, 882×1568; ghost removed) |
| `images/{kapija,rostilj,stepenice}-empty.jpg` | **Not present yet.** Optional "empty" backdrops: the photo with the structure removed by a **hand-made generative fill** (Photoshop / Photopea), same size as the photo. When one exists, pass it to that section's `StoneCanvas` as `ghost` and the renderer uses it instead of the cut-out photo. The owner rejected the blurred automatic fill from `tools/make_empty_backgrounds.py` (it skips existing files; `--force` overwrites, never use it on hand-edited ones) |
| `images/mapa-bugojno-dark.jpg` | S6 map of Bugojno, restyled dark (from OpenStreetMap) |
| `images/usluge-*.jpg` | S2 service slab photos (kamin, ograda, fasada, staza). Roštilj uses `rostilj.jpg`, kapije uses `kapija.jpg` |
| `images/reels/*.jpg` | S5 reel thumbnails |
| `data/stones-kapija.json` | 165 gate stones |
| `data/stones-rostilj.json` | 450 grill bricks and stones, with `band` 0–4 (base, counter, firebox, hood, chimney) |
| `data/stones-rostilj-mobile.json` | 123 larger grouped pieces for phones |
| `data/stones-stepenice.json` | 266 stones, with `band` 0–3 (process steps 01–04) |
| `data/stones-mapa.json` | 182 flagstone cells over the map, with `points.vesela` and `points.bugojnoCentar` |
| `cursors/*.png` | hammer cursor: normal, hit and link states (48×48) |

**Stone JSON format:** `{ image, ghost?, size:[w,h], order, bands?, points?, pieces:[{ p:[[x,y]…], c:[cx,cy], band? }] }`. All coordinates are **normalised 0..1** relative to the image's full width and height. Pieces are already sorted in **build order**: bottom to top, or radially from Vesela for the map.

---

## 3. Design tokens (`assets/css/tokens.css`)

```css
:root {
  /* ground */
  --c-bg: #161412;        --c-bg-2: #1C1916;     --c-bg-deep: #0F0D0B;
  --c-surface: #211E1B;   --c-surface-2: #25211D;
  --c-border: #2E2A26;    --c-border-2: #3A3531; --c-border-3: #4A443E;
  /* text */
  --c-text: #F2EDE6;      --c-text-2: #D9D2C8;   --c-muted: #A89F94;
  --c-faint: #8C8279;     --c-dim: #6E655D;
  /* fire */
  --c-fire: #E8622C;      --c-ember: #F5A623;    --c-flame: #FFD98A;
  /* type */
  --f-display: 'Anton', Impact, sans-serif;           /* uppercase headings */
  --f-body: 'Inter', system-ui, sans-serif;
  --f-mono: 'JetBrains Mono', ui-monospace, monospace; /* labels, counters */
  /* shape */
  --r-sm: 10px; --r-md: 16px; --r-lg: 20px; --r-xl: 24px; --r-pill: 999px;
  --container: 1240px; --gutter: 40px;
}
```
- Load fonts with `@nuxtjs/google-fonts` or self-host (Anton 400; Inter 400/500/600/700; JetBrains Mono 500), using `display=swap`. **Fonts must support č ć š ž đ and German ä ö ü ß.**
- Headings: Anton, uppercase, line-height 0.95, with key words in `--c-fire`. Body: Inter at 15–19px, line-height 1.5–1.6.
- Buttons: primary is pill-shaped, `--c-fire` background with `--c-bg` text, 700 weight, 48–60px tall. Secondary is pill-shaped with a 1.5–2px border. Touch targets must be at least 44px.
- Never use emoji in the UI. Icons are inline stroke SVGs.

---

## 4. Global UI

- **SiteNav** (desktop, 80px): logo mark (three stones and a flame) + "KAMENI RADOVI **BEGIĆ**" (Anton), language switch BS · DE · EN, and a phone pill `061 764 068` (`tel:+38761764068`). **Mobile** (56px): logo + language switch. **No section links and no menu** (owner decision: the scroll builds lead the visitor through the page). Background `rgba(22,20,18,.92)` with a bottom border.
- **MobileCallBar** (phones only): fixed at the bottom with 12px insets. "061 764 068" (fire, with phone icon) + "Viber" (`viber://chat?number=%2B38761764068`). Stays visible at all times; every pinned section must leave its bottom 90px clear.
- **SiteFooter:** © year, Kameni Radovi Begić, Vesela b.b., 70230 Bugojno, and a Facebook link.
- **Lenis:** one instance. `lenis.on('scroll', ScrollTrigger.update)`; `gsap.ticker.add(t => lenis.raf(t * 1000))`; `gsap.ticker.lagSmoothing(0)`. Disable it when reduced motion is on.
- In-page anchor links (logo, hero buttons) scroll with `lenis.scrollTo('#id', { offset: -80 })`.

---

## 5. Stone renderer (core of the site)

`utils/stoneRenderer.ts` draws one "stone build" on a `<canvas>`, given a progress value `p` between 0 and 1.

```ts
createStoneRenderer(canvas, {
  image, ghost?,          // HTMLImageElement (decoded) of the photo and an optional hand-made -empty.jpg backdrop
  pieces,                 // from data/stones-*.json
  fit: 'cover'|'contain', // how the image maps into the canvas box
  span = 0.6,             // fraction of p over which pieces start (piece i starts at (i/N)*span)
  dur = 0.06,             // per-piece duration in p
  drop = [260, 520],      // px fall distance range (seeded random per piece)
  rot = 50,               // max start rotation (deg, ±rot/2)
  dx = 60,                // max sideways drift
  scaleFrom = 0.8,
  crop?,                  // [x, y, w, h] normalised source rectangle to fit instead of the full image
  reveal?,                // [from, to] in p: the surroundings brighten to full over this window (see step 3)
  revealBase?,            // surroundings alpha before the reveal (0.4 on the site)
}): { render(p:number): void; resize(): void; destroy(): void; placedCount(p): number; bandDone(): number[] }
```

**Algorithm**
1. On init (and on resize) compute the image→canvas mapping (cover or contain, DPR-aware: canvas size = CSS size × `min(devicePixelRatio, 2)`).
2. **Pre-render every piece once** to its own small offscreen canvas (bounding box of the polygon): clip with the polygon path, then `drawImage` the photo. Keep the sprites and their offsets. *Never clip per frame*; that is too slow with 450 pieces.
3. `render(p)`: draw the dark ground `--c-bg-deep`, then the **surroundings** at alpha `revealBase + (1 - revealBase) * clamp((p - reveal[0]) / (reveal[1] - reveal[0]))`. The surroundings are the photo with every piece polygon cut out (pre-rendered once), or a hand-made `*-empty.jpg` passed as `ghost`. The owner chose this: the yard is visible (dimmed) from the first frame, **no blur and no fake fill**, so the structure's spot shows the dark ground until the pieces fill it; the reveal starts at the build end. Then for every piece with local `t = clamp((p - start_i)/dur)` > 0, use `e = backOut(t)` (overshoot 1.70158) and draw its sprite with `translate(dx_i*(1-min(e,1)), -drop_i*(1-e))`, `rotate(rot_i*(1-e))`, `scale(scaleFrom + (1-scaleFrom)*min(e,1))` around the piece centroid, at alpha `min(1, t*4)`.
4. **When every piece has landed and the reveal is done** (`p ≥ max(span + dur, reveal[1])`), draw the full original photo once, so there are no seams.
5. Use a seeded random (`seed = (seed*16807) % 2147483647`) so every visit looks the same.
6. Expose `bandDone()`: for each band, the `p` at which its last piece lands. The section HUDs use it.

Drive it from GSAP: `const state = { p: 0 }`, tweened by a scrubbed ScrollTrigger timeline, with `onUpdate: () => renderer.render(state.p)`. Only render while the section is in view (`ScrollTrigger` `onToggle`).

**Mobile:** use `stones-rostilj-mobile.json` for the grill. Keep the other datasets but reduce `drop` by about 40%. Load stone JSON and images lazily (`IntersectionObserver` or `ScrollTrigger` `onEnter` of the previous section), and `await img.decode()` before the first render.

**Reduced motion:** call `render(1)` immediately, with no pinning, hard cuts instead of tweens, and all text visible.

---

## 6. Hammer cursor (desktop only)

`@media (pointer: fine)` in `base.css`:
```css
body, body * { cursor: url(/cursors/cursor-hammer.png) 9 26, auto; }
a, a *, button, button *, select, label { cursor: url(/cursors/cursor-hammer-link.png) 9 26, pointer; }
input, textarea { cursor: text; }
body *:active { cursor: url(/cursors/cursor-hammer-hit.png) 5 19, auto; }
```
**Enhancement (HammerCursor.vue, optional, desktop only, off with reduced motion):** on `pointerdown`, spawn 6–10 small stone chips (2–4px squares in the stone tones) plus 2–3 orange sparks at the pointer. Animate them with GSAP (`x/y` random 20–60px outward with gravity, `rotation`, fade over 0.5s) and remove them afterwards. Pool the DOM nodes. Never block clicks (`pointer-events: none`).

---

## 7. Sections (in this order)

Pin lengths are given as scroll distance. Desktop timing uses `p` (0→1 over the pinned scroll). All pinned sections use `ScrollTrigger({ pin: true, scrub: 0.6, anticipatePin: 1 })`.

### S1 · HeroGate, "Kamen po kamen" + through the arch (`#pocetna`)
**Desktop** (pin ≈ 4 × viewport height). Left text column (x 60, width 440) + photo frame 820×820 (right, radius 20, `--c-bg-deep`).
- `0–0.44`: **165 gate stones** fly in (`stones-kapija.json`, `span 0.44`, `drop 380–700`, `dx ±40`) over the surroundings dimmed to 75% (`revealBase 0.75`); they brighten to full over `0.50–0.58`. **Intro build (owner decision):** on load, without scrolling, the first 110 stones fly in by themselves (0.4 s delay, 2.6 s, `introCount 110`); the scroll schedule then spends only `0.00–0.03` on those 110 (so a fast scroller still builds bottom-up) and spreads the remaining 55 over `0.03–0.44`, so the first scroll already moves stones. The scroll hint appears only when the intro has finished. Phones use the same intro; reduced motion shows the finished gate. The counter "KAMEN n / 165" (mono) counts placed pieces.
- `0.50–0.64`: a warm light sweep crosses the photo (diagonal gradient band, `mix-blend-mode: soft-light`). The text swaps from intro ("Kamen po kamen." + sub) to final ("Kamen koji traje generacijama." + p + buttons "Pozovite 061 764 068" / "Pogledajte radove").
- `0.64–0.70`: the text column fades out.
- `0.66–0.92`: **through the arch.** The frame grows from (560, 40, 820×820, r20) to full screen (0, 0, 100vw×100vh, r0), and the photo group zooms around the arch opening centre (photo space 351/820, 500/820) with scale `5.6^z` (z eased inOut), keeping that centre moving to the viewport centre. Inside the arch, clipped by the opening path (in 820-space: `M206 660 L206 381 A141 70 0 0 1 495 381 L495 660 Z`, transformed by the same matrix), `hero-kroz-luk-ograda.jpg` (object-position 50% 60%) fades in over `0.68–0.80`.
- `0.90–1.0`: caption bottom-left, "NAŠI RADOVI · 01" / "Uđite u naše radove" / button "Pogledajte sve radove →" (anchor to `#radovi`).
**Mobile** (pin ≈ 1700px): photo 390×390 under the nav (top 56) and text below it. The same timeline, with the zoom scale `6^z` relative to the 390px square, ending full screen 390×844.

### S2 · ServicesSlabs, "Šta gradimo" (`#usluge`)
Six stacked slabs (absolute, same box). Desktop slab: text left 50% (number "01 / 06" mono fire, title Anton 54, text, ghost button "Zatražite ponudu →") and photo right 50%. Mobile slab: photo on top (250px), text below.
- Pin length ≈ 0.8 × viewport per slab (5 transitions). **Snap** to whole slabs: `snap: 1/5`.
- Slab *i* (i ≥ 1) enters from `yPercent: 110` during `[i-1, i]`. Slabs underneath get `y: -20*depth`, `scale: 1 - 0.045*depth` (depth capped at 2) and a black shade overlay at `opacity: min(.65, .32*depth)`.
- The header counter "0n / 06" and 6 progress bars update in `onUpdate`.
- Photos: roštilj → `rostilj.jpg`; kamini → `usluge-kamin.jpg`; ograde → `usluge-ograda.jpg`; kapije → `kapija.jpg`; fasade → `usluge-fasada.jpg`; staze → `usluge-staza.jpg`.

### S3 · WorkGrill, "Roštilji od kamena" (`#radovi`)
Desktop: text column (x 60, width 340) + photo frame 960×720 (x 440, y 90, r20). Mobile: header, then the photo cropped to the grill (crop in source px: x 280, y 60, 1500×1460), then the HUD.
- `0–0.58`: **450 bricks** (`stones-rostilj.json`; mobile: `-mobile`, 123 pieces) build bottom to top over the dimmed surroundings; they brighten to full over `0.58–0.66`, before the fire.
- Phase list (desktop) / progress bar + phase name (mobile): **Temelj od kamena → Radna ploča → Ložište i luk → Stepenasta kapa → Dimnjak → Prva vatra**, driven by `bandDone()`. Counter "KOMAD n / N".
- `0.66–0.76`: **fire.** 4 flame shapes (teardrop paths, colours `--c-fire`, `--c-fire`, `--c-ember`, `--c-flame`) inside the firebox opening, each flickering (`scaleY` 0.92–1.09, about 0.45s yoyo, random delays) + a radial warm glow (`mix-blend-mode: screen`) + 3 embers rising from the chimney top. Firebox floor in source px ≈ (1152, 998); chimney top ≈ (1000, 80).
- `0.74–0.86`: the text swaps to "Gradimo ga za vas." + p + button "Zatražite ponudu".

### S4 · ProcessSteps, "Korak po korak" (`#proces`)
Desktop: left text column (eyebrow "Kako radimo", "Korak po korak.", p, counter, CTA) + steps photo 461×820 (x 540, y 40, r18) + 4 step cards on the right (x 1068, width 312) connected to orange markers (01–04) at the photo's right edge. Marker y (frame px): 790, 641, 485, 333; card centres 770, 630, 485, 335.
Mobile: the photo covers the full sticky screen (cover, `translateX(-42px) scale(1.029)`), a dark gradient sits behind the header, and a bottom card shows the current step with 4 dots.
- `0–0.68`: **266 stones** (`stones-stepenice.json`) build from the path up to the landing over the dimmed surroundings; they brighten to full over `0.68–0.76`.
- When band *k* is done (`bandDone()[k]`): marker k pops in (`backOut`), its connector draws, and card k slides in from x+30 with its border turning `--c-fire`.
- `0.74–0.88`: light sweep. `0.80–0.90`: CTA "Zakažite besplatan dolazak →" (**see open items**).
- Steps: **01 Dolazak i mjerenje · 02 Izbor kamena · 03 Izgradnja · 04 Predaja.**

### S5 · FacebookReels, "Pogledajte nas na djelu" (`#facebook`)
Desktop: text column left (x 80, width 470), and a phone mockup (300×620, r40) centred at (1010, 450) with 4 reel cards (190×338, r18) fanning out behind it. Mobile: phone 200×400 at the centre, cards 112×200, stats row and a full-width "Pratite nas na Facebooku" button at y ≈ 706.
- `0–0.22`: the phone rises (`y: 240→0`, `rotate: -8→0`) with a glow behind it. Text fades up.
- `0.14–0.40`: cards fan out (staggered 0.05, `back.out`). Offsets (dx, dy, rot): (-320, -70, -11), (-245, 150, -5), (255, -90, 9), (300, 130, 12). Mobile: (-118, -40, -10), (-104, 96, -5), (104, -50, 9), (118, 88, 12).
- `0.30–0.98`: the phone plays **6 reels as stories**: progress bars at the top, avatar (gate photo) + "Kameni Radovi Begic", and the title + view count. The current reel = `floor(((p - .3)/.68) * 6)`, with a slow Ken Burns (scale 1.04→1.12).
- Hearts (3–5 SVG hearts in fire/ember/flame colours) float up the right side of the phone on a CSS loop once `p > 0.3`.
- Counters (`0.18–0.58`): **500K+** views · **1,5K** followers · **11** reels.
- Reels and their numbers (as of 9 Dec 2026; update before launch): Prva vatra u novom roštilju **73K** · Roštilj od cigle i kamena **61K** · Ljetna kuhinja u kamenu **57K** · Popločavanje kamenim pločama **2,2K** · Kamene stepenice i staza **1,5K** · Bunar obložen kamenom **1,1K**.
- Buttons: "Pratite nas na Facebooku" (pulsing ring) → `https://www.facebook.com/p/Kameni-Radovi-Begic-100039497037087/`; "Svi videi" → the page's reels tab.
- Each reel card and the phone screen link to the Facebook reel. If the owner supplies MP4s, play muted, looping, inline 5–8s clips **only while in view** (`preload="none"`, poster = thumbnail).

### S6 · ContactMap, "Tu smo, blizu vas" (`#kontakt`)
Desktop: text column (x 80, width 420): eyebrow "Lokacija", h2, address p, big phone (Anton 40), buttons Pozovi / Viber / Upute do nas. Map frame 860×780 (x 540, y 60, r22) on the right. Mobile: h2, then the map frame 358×325, then the info and buttons.
- `0–0.55`: **182 flagstone cells** of `mapa-bugojno-dark.jpg` lay **radially starting at Vesela** (`drop 120–280`, `scaleFrom 0.55`, `rot ±20`).
- `0.50–0.60`: **pin drop.** A round 88px badge (orange 5px ring) holding the gate photo, with a pointer below, drops from −420px with `backOut` onto `points.vesela`, plus a ground shadow.
- `0.60–0.68`: an address card "Kameni Radovi Begić / Vesela b.b., 70230 Bugojno" (light card) slides in near the pin.
- `0.62–0.68`: "Bugojno · centar" dot + label at `points.bugojnoCentar`.
- `0.64–0.80`: the route draws from the centre to Vesela (SVG quadratic `M B Q (470,470)@860×780 V`, stroke `--c-ember` 3.5px, DrawSVG). At `0.78`, the label "≈ 3 km" appears near the curve midpoint.
- `0.70–0.95`: 3 rings (200/420/680px) grow from the pin and fade.
- **Always show** "© OpenStreetMap contributors" in the map corner (licence requirement).
- "Upute do nas" → `https://www.google.com/maps/search/?api=1&query=Vesela%2C%20Bugojno` (replace with the exact place link when we get it).

---

## 8. GSAP rules

- Register plugins once in `plugins/gsap.client.ts`. Never import GSAP in server code.
- Each section creates its timelines inside `gsap.context(() => { … }, rootEl)` in `onMounted` and calls `ctx.revert()` in `onBeforeUnmount`.
- Use `gsap.matchMedia()` with three conditions: `desktop: (min-width: 768px) and (prefers-reduced-motion: no-preference)`, `mobile: (max-width: 767px) and (prefers-reduced-motion: no-preference)`, `reduced: (prefers-reduced-motion: reduce)`.
- Animate only `transform`, `opacity`, `clip-path` and canvas. Never animate layout properties.
- Call `ScrollTrigger.refresh()` after fonts and section images are decoded.
- SplitText headings: use `mask: 'lines'` with `autoSplit: true`, and revert on resize.
- Keep **all text real HTML** (not canvas), so it can be translated, read by screen readers and indexed by search engines.

---

## 9. Content and i18n

`bs` is the source language. DE and EN are drafts and must be **reviewed by a native speaker** before launch. Keys live in `i18n/locales/*.json`. Never hard-code copy in components.

| key | bs | de | en |
|---|---|---|---|
| nav.services | Usluge | Leistungen | Services |
| nav.work | Radovi | Projekte | Our work |
| nav.process | Kako radimo | So arbeiten wir | How we work |
| nav.contact | Kontakt | Kontakt | Contact |
| hero.eyebrow | Kameni Radovi Begić · Bugojno | Kameni Radovi Begić · Bugojno | Kameni Radovi Begić · Bugojno |
| hero.intro | Kamen po kamen. | Stein für Stein. | Stone by stone. |
| hero.introSub | Ovako nastaje svaki naš rad. | So entsteht jede unserer Arbeiten. | This is how every one of our projects is made. |
| hero.title | Kamen koji traje generacijama. | Stein, der Generationen überdauert. | Stone that lasts for generations. |
| hero.text | Kapije, ograde, roštilji, kamini i fasade od punog prirodnog kamena. | Tore, Zäune, Grills, Kamine und Fassaden aus massivem Naturstein. | Gates, walls, grills, fireplaces and facades in solid natural stone. |
| hero.call | Pozovite | Anrufen | Call us |
| hero.seeWork | Pogledajte radove | Projekte ansehen | See our work |
| hero.archEyebrow | Naši radovi · 01 | Unsere Projekte · 01 | Our work · 01 |
| hero.archTitle | Uđite u naše radove | Treten Sie ein in unsere Arbeiten | Step into our work |
| hero.archCta | Pogledajte sve radove → | Alle Projekte ansehen → | See all projects → |
| services.title | Šta gradimo | Was wir bauen | What we build |
| services.cta | Zatražite ponudu → | Angebot anfordern → | Request a quote → |
| services.1 | Roštilji i krušne peći — Zidani roštilji s pećima za hljeb i ispod sača, u cigli i prirodnom kamenu, pod nadstrešnicom ili na otvorenom. | Grills und Brotöfen — Gemauerte Grills mit Brot- und Sač-Öfen aus Ziegel und Naturstein, überdacht oder im Freien. | Grills and bread ovens — Built grills with bread and sač ovens in brick and natural stone, covered or in the open. |
| services.2 | Kamini — Unutrašnji i vanjski kamini obloženi prirodnim kamenom, koji griju i krase prostor. | Kamine — Innen- und Außenkamine mit Natursteinverkleidung, die wärmen und den Raum schmücken. | Fireplaces — Indoor and outdoor fireplaces clad in natural stone that warm and adorn the space. |
| services.3 | Ograde i zidovi — Ograde i potporni zidovi od punog prirodnog kamena, građeni da traju generacijama. | Zäune und Mauern — Zäune und Stützmauern aus massivem Naturstein, gebaut für Generationen. | Fences and walls — Fences and retaining walls in solid natural stone, built to last for generations. |
| services.4 | Kapije i lukovi — Ulazne kapije s kamenim lukom, stubovi i česme u kamenu. | Tore und Bögen — Eingangstore mit Steinbogen, Pfeiler und Brunnen aus Stein. | Gates and arches — Entrance gates with stone arches, pillars and stone fountains. |
| services.5 | Fasade i obloge — Obloge od kamenih ploča za fasade, sokle i unutrašnje zidove. | Fassaden und Verkleidungen — Steinplattenverkleidung für Fassaden, Sockel und Innenwände. | Facades and cladding — Stone slab cladding for facades, plinths and interior walls. |
| services.6 | Staze i stepenice — Kamene staze, stepeništa i uređenje dvorišta od prirodnog kamena. | Wege und Treppen — Steinwege, Treppen und Hofgestaltung aus Naturstein. | Paths and steps — Stone paths, staircases and yard landscaping in natural stone. |
| work.eyebrow | Naši radovi · Roštilji | Unsere Projekte · Grills | Our work · Grills |
| work.title | Roštilji od kamena. | Grills aus Stein. | Stone grills. |
| work.text | Pogledajte kako nastaje: cigla po cigla, kamen po kamen. | Sehen Sie, wie er entsteht: Ziegel für Ziegel, Stein für Stein. | Watch it take shape: brick by brick, stone by stone. |
| work.phases | Temelj od kamena · Radna ploča · Ložište i luk · Stepenasta kapa · Dimnjak · Prva vatra | Steinfundament · Arbeitsplatte · Feuerraum und Bogen · Stufenhaube · Schornstein · Erstes Feuer | Stone base · Worktop · Firebox and arch · Stepped hood · Chimney · First fire |
| work.counter | Komad | Stück | Piece |
| work.final | Gradimo ga za vas. | Wir bauen ihn für Sie. | We build it for you. |
| work.finalText | Zidani roštilji s pećima, u cigli i prirodnom kamenu, po vašoj mjeri. | Gemauerte Grills mit Öfen aus Ziegel und Naturstein, nach Maß. | Built grills with ovens in brick and natural stone, made to measure. |
| work.cta | Zatražite ponudu | Angebot anfordern | Request a quote |
| process.eyebrow | Kako radimo | So arbeiten wir | How we work |
| process.title | Korak po korak. | Schritt für Schritt. | Step by step. |
| process.text | Kao naše kamene stepenice: svaki korak je čvrst, ručno složen i na svom mjestu. | Wie unsere Steintreppen: Jeder Schritt ist solide, von Hand gesetzt und an seinem Platz. | Like our stone steps: every step is solid, laid by hand and in its place. |
| process.1 | Dolazak i mjerenje — Dođemo na lokaciju, izmjerimo prostor i čujemo šta želite. | Besuch und Aufmaß — Wir kommen vorbei, messen aus und hören uns Ihre Wünsche an. | Site visit and measuring — We come to you, measure the space and listen to what you want. |
| process.2 | Izbor kamena — Zajedno biramo kamen i izgled, uz okvirnu cijenu. | Steinauswahl — Gemeinsam wählen wir Stein und Optik, mit einem Richtpreis. | Choosing the stone — Together we choose the stone and the look, with an estimated price. |
| process.3 | Izgradnja — Gradimo ručno, kamen po kamen, uredno i u dogovorenom roku. | Bau — Wir bauen von Hand, Stein für Stein, sauber und termingerecht. | Building — We build by hand, stone by stone, cleanly and on schedule. |
| process.4 | Predaja — Predajemo gotov rad, čist i spreman za korištenje. | Übergabe — Wir übergeben die fertige Arbeit, sauber und einsatzbereit. | Handover — We hand over the finished work, clean and ready to use. |
| process.cta | Zakažite besplatan dolazak → | Kostenlosen Besichtigungstermin vereinbaren → | Book a free site visit → |
| fb.eyebrow | Facebook · Reels | Facebook · Reels | Facebook · Reels |
| fb.title | Pogledajte nas na djelu. | Sehen Sie uns bei der Arbeit. | See us at work. |
| fb.text | Na našoj Facebook stranici objavljujemo kratke videe s gradilišta, od prvog kamena do prve vatre. | Auf unserer Facebook-Seite zeigen wir kurze Videos von der Baustelle, vom ersten Stein bis zum ersten Feuer. | On our Facebook page we post short videos from our sites, from the first stone to the first fire. |
| fb.stats | pregleda videa · pratilaca · reelsa | Videoaufrufe · Follower · Reels | video views · followers · reels |
| fb.follow | Pratite nas na Facebooku | Folgen Sie uns auf Facebook | Follow us on Facebook |
| fb.all | Svi videi | Alle Videos | All videos |
| contact.eyebrow | Lokacija | Standort | Location |
| contact.title | Tu smo, blizu vas. | Wir sind in Ihrer Nähe. | We're close to you. |
| contact.text | Vesela b.b., 70230 Bugojno, oko 3 km od centra Bugojna. Radimo u Bugojnu i okolini. | Vesela b.b., 70230 Bugojno, etwa 3 km vom Zentrum Bugojnos. Wir arbeiten in Bugojno und Umgebung. | Vesela b.b., 70230 Bugojno, about 3 km from Bugojno centre. We work in Bugojno and the surrounding area. |
| contact.call | Pozovi | Anrufen | Call |
| contact.directions | Upute do nas | Route planen | Get directions |
| contact.centre | Bugojno · centar | Bugojno · Zentrum | Bugojno · centre |
| footer.rights | Kameni Radovi Begić · Vesela b.b., 70230 Bugojno (rendered after `© {year}` in code) | (same) | (same) |

i18n config: `strategy: 'prefix_except_default'`, `defaultLocale: 'bs'`, set `baseUrl`, and use `useLocaleHead()` for `hreflang` and `lang`. **No automatic language redirect** (owner decision): `/` is always Bosnian and visitors switch with BS · DE · EN. `detectBrowserLanguage` is off; the old client-side redirect also re-rendered the whole page and broke hydration.

**Key shape in the JSON files:** entries written as "Title — text" are split into `{ title, text }` (`services.1`…`services.6`, `process.1`…`process.4`); `work.phases` is an array of 6 strings; `fb.stats` is `{ views, followers, reels }`.

**Messages must be plain text.** The vue-i18n message compiler is dropped to stay inside the JS budget (`i18n.bundle.dropMessageCompiler`), so locale strings must not contain `{placeholders}`, `|` (plural separator) or `@` (linked messages): the server would format them and the client would not, which breaks the text and hydration. Compose dynamic parts in code instead (the footer year, reel view counts and the ` | Bugojno` title suffix already do this).

**Number formats:** bs and de use a comma ("1,5K"); en uses a point ("1.5K").

---

## 10. SEO and local search

- `useSeoMeta` per locale. Title: "Kameni Radovi Begić – kamenoklesarski radovi, roštilji i ograde od kamena | Bugojno" (+ DE/EN). Description: 150–160 characters, mentioning stone grills, fences, gates, facades and Bugojno.
- JSON-LD `HomeAndConstructionBusiness`: name, `telephone: +38761764068`, address (Vesela b.b., 70230 Bugojno, BA), `geo` (use the exact location once confirmed; placeholder 44.033, 17.417), `areaServed: "Bugojno"`, `sameAs: [Facebook URL]`, image `kapija.jpg`.
- An OG image (1200×630) made from the gate photo with the logo.
- Every `<img>` has a meaningful `alt` in the current language. Each canvas has `role="img"` and an `aria-label` (e.g. "Kamena kapija se gradi kamen po kamen").
- Netlify: generate a sitemap (`@nuxtjs/sitemap`) and robots.txt.

---

## 11. Contact form (phase 2)

The approved design has no form; contact is by phone and Viber. When asked, add a small "Pošaljite upit" sheet (name, phone, type of work, location, message, optional site photo) using **Netlify Forms**:
- The form must exist in the pre-rendered HTML (`<form name="upit" method="POST" data-netlify="true" netlify-honeypot="bot-field">` + a hidden `form-name`).
- Submit with `fetch('/', { method: 'POST', body: new URLSearchParams(...) })` (multipart if there is a file), then show a "Primljeno!" stamp animation.
- Add a short privacy note under the form.

---

## 12. Performance and accessibility budget

- Mobile Lighthouse: Performance ≥ 85, Accessibility ≥ 95, SEO = 100. LCP < 2.5s on 4G.
- Do **not** preload `kapija.jpg`: on slow mobile it competed with the Anton font that the LCP heading waits for. The hero canvas loads it right after the JS. Everything else loads lazily.
- Serve source photos through `@nuxt/image` at the widths the canvases need (×2 for retina, max 1920). The stone renderer loads the optimised URL (use `useImage()` to build it).
- Total JS (excluding images) ≤ 180 KB gzip. Keep the stone JSON lazy and per section.
- Visible focus states (2px `--c-ember` outline + offset). All buttons are real `<a>`/`<button>` elements. Contrast is at least 4.5:1.
- `prefers-reduced-motion` must be honoured everywhere (see §5 and §8).

---

## 13. Working rules for Claude

1. **Never invent facts.** No prices, working hours, years in business, project counts or reviews. Use the open items below, or a visible `TODO` placeholder.
2. Bosnian copy is the source of truth. Add new strings to all three locale files.
3. Match the design: colours only from tokens, the Anton/Inter/JetBrains Mono roles, and the spacing and timings in §7. If something is unclear, ask rather than guess.
4. One section per component. Shared motion logic goes in composables and `utils/`.
5. Small, focused commits with clear messages. Do not commit `.env` or secrets. **Never add a `Co-Authored-By` line (or any other AI attribution) to commit messages or PR descriptions.**
6. When you regenerate stone data with `tools/`, keep the JSON format in §2 and the build order.
7. Test every change at 1440×900, 390×844 and with reduced motion, on Chrome and Safari (iOS Safari for canvas performance).
8. Photos belong to the business. Use only the supplied files, and don't hotlink Facebook.
9. **Do not write comments in the code** (no `//`, `/* */`, `<!-- -->` or `#` comments, and no TODO comments). Code should explain itself through naming; put open questions in your reply instead.

---

## 14. Open items (confirm with the owner)

- [ ] **Exact location** (Google Maps link) → move the pin and update the `geo` in the JSON-LD and the directions link.
- [ ] **Working hours** (not shown anywhere yet).
- [ ] Confirm **Viber / WhatsApp** use 061 764 068.
- [ ] Confirm the **"besplatan dolazak"** (free site visit) offer in S4's CTA. If it isn't free, change the copy to "Zakažite dolazak".
- [ ] **Higher-resolution photos:** the gate (current one is 540px), the steps (from a video), and the fence seen through the arch. Re-run `tools/` on the new photos.
- [ ] Owner's **permission** to use the photos and reels on the site.
- [ ] Update the **Facebook numbers** (views and followers) just before launch.
- [ ] Owner's **email address** (for Netlify Forms notifications) and a **domain** (e.g. kameniradovibegic.ba or .com).
- [ ] Native-speaker review of the **DE and EN** copy.