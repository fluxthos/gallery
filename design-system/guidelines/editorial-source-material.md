# Editorial source material — luminagaleria.com (measured 2026-08-26)

Ground truth for the editorial theme rebuild. Everything below was **measured live**
(headless Chromium: computed styles per element, raw stylesheets fetched same-origin),
not inferred from screenshots. Crawl: 15 pages of the site tree (index, exposicoes,
autores, le-mur, imprensa, galeria, contactos, about, eng mirror) — `.tlk/scratch/lumina-material/`
(raw CSS + per-page computed samples + patterns).

## Site tree

Flat static site, no sitemap.xml. Pages: `index.html`, `exposicoes.html`, `autores.html`,
`le-mur.html`, `imprensa.html`, `galeria.html`, `contactos.html`, `about` sections,
`eng/` mirror. One shared stylesheet set on every page (no per-page CSS).

## Stylesheet inventory

| File | Role |
|---|---|
| bootstrap 5.1.3 | framework base |
| style.css (292 KB) | template framework (North-class theme) |
| style-responsive.css | breakpoint overrides |
| vertical-rhythm.min.css | spacing utilities (10px steps) |
| magnific-popup / owl.carousel / splitting / YTPlayer | lightbox, carousel, text-splitting, video |
| demo-brutalist.css | template demo skin (Poppins/Epilogue) — NOT the live look |
| **lumina.css (90 KB)** | **the site's own skin — the source of truth** |

## Закономерности (patterns held across every page)

1. **Canvas & ink.** Pure white `#FFFFFF` canvas; body ink `rgb(20,20,19)` = **#141413**;
   solid-button ink `#111111`. No canvas texture, no gradients.
2. **Type system.** Body: **Stolzl** (geometric sans) at **13px** — small, quiet.
   Page/section headlines: **Swear Display** (serif) weight 400, modest sizes — h1 24px
   `letter-spacing:-.04em`, h2 18px `-.03em`, **never italic** (the single italic on the
   whole site is one etymological moment, "lumen"). Hero poster moments: Stolzl 500 at
   49–120px, tracking -.125rem, white over photography. Eyebrows: ~12px with POSITIVE
   tracking (+.71px).
3. **Shape: radius 0 everywhere.** Buttons, images, panels — `border-radius:0` measured on
   every interactive element and every image. Nothing is rounded.
4. **Surfaces: flat.** No shadows, no backdrop blur on chrome. Separation is whitespace
   (`--section-padding-y:160px`) and background switches between white and the grey wall
   `#a0a4a2` (`section--colored light`).
5. **Buttons.** Default: transparent background, ink text, `15px 20px`, radius 0. Solid
   variant: `#111111` background, white text, `20px 40px`, radius 0. No uppercase, normal
   letter-spacing.
6. **Photography: raw.** No filters, no radius, full opacity. Dual logo variants
   (white over imagery / dark on white) — the only "dark mode" the site has is *over photos*.
7. **Motion.** `--default-transition-duration:.15s`, `cubic-bezier(.4,0,.2,1)`;
   scroll-driven storytelling (smooth anchors, reveal-on-scroll).
8. **Palette.** Monochrome chrome: `#000 #141413 #111 #282828 #4e4e4e #a0a4a2 #fff`.
   `#ff5a00` (orange) exists only as manual utility classes (`.c-(…)`, `.bg-(…)`) — a rare
   hand-applied pop, not a system accent.
9. **Layout rails.** Container 1300px (bp 1440px), header 6–10rem, base spacing unit
   `.25rem`.

## Font substitution (unchanged from the original adaptation)

Stolzl → **Manrope**; Swear Display → **Fraunces**; JetBrains Mono stays for metadata.
Commercial Typekit faces (tjz0fdl.css); the free substitutes were the original
adapt-lumina-galeria-style decision and remain the closest matches.

## Mapping decisions for the rebuild

| Site pattern | DS token change |
|---|---|
| radius 0 | editorial radius ladder 4px → **0px** (`--radius-pill` stays 999px: switch/dot/track anatomy, not decoration) |
| ink accent chrome (solid ink buttons, monochrome links) | editorial `--accent` family → **ink** (`#111111`, hover `#000`, press `#282828`), `--text-accent` → `#141413`; azure stays Classic/Dark only |
| grey wall #a0a4a2 | documented; `--surface-sunken` → neutral **#EDEDEB** (wall tone is a section device, too heavy for control tracks) |
| ink hover/press | `--surface-hover/press/selected` → ink-alpha (was default theme's blue-grey alpha) |
| serif headline register (400, tight tracking, no italic) | `--type-display-editorial` / `--type-title-editorial` → serif 400 at 44/22, `--tracking-editorial:-.04em` added; italic reserved for the poetic moment |
| flat chrome | unchanged (blur 0, zero shadows — already right) |
| motion .15s/.4,0,.2,1 | unchanged (already matches) |
| "dark" only over photos | editorial×dark is a **curated extension** (below), not a copy: the ink itself becomes the canvas |
| orange #ff5a00 | documented only — not a system token (manual utility on the source site) |

## Curated editorial×dark (extension, grounded in the same DNA)

Ink-as-canvas: `--bg-canvas:#141413`, surfaces `#1B1A19/#222120`, sunken `#0E0E0D`,
paper-ink text `#F0EEE9` with warm-grey ladder, white-alpha strokes, accent = paper
(`#F0EEE9` — white button/ink text, the site's over-photo chrome inverted), flat + radius 0
inherited from the editorial scope. Same-element `[data-theme~="editorial"][data-theme~="dark"]`
block added so the app root's combined `"editorial dark"` value resolves deterministically
(specificity 0,2,0 beats both single-scope blocks); the ancestor-editorial/descendant-dark
composition is kept for the Viewer's nested override.
