# Lumina Design System

Lumina is a **photo gallery application** for desktop, tablet and mobile. It browses and edits the
photos already on a device and connects cloud accounts — OneDrive, Google Drive, Dropbox, iCloud Photos —
into one library. The visual language is light, modern and glass-based, in the family of Windows 11
Mica/Acrylic and macOS translucency: blurred panes floating over the user's own photography.

Lumina is a **single product with three surfaces**: desktop app (1440×900 reference), tablet /
unfolded (520–1024px) and mobile (390px, down to a 320px folded Galaxy Z Fold). There is no marketing
site, docs site or slide template in scope, so this system contains none.

## Sources used

None were supplied. There was **no codebase, Figma file, screenshot, deck or brand asset** attached to
this brief — only the written product description:

> "Дизайн система для приложения-галереи, которая позволяет просматривать и редактировать фото на
> устройстве, а также подключать облачные хранилища (OneDrive, Google Drive, Dropbox, и т.п.).
> Современный модный лёгкий дизайн с glass effects как на Windows 11 или MacOS. Приложение должно быть
> адаптивным — будет работать как на desktop, tablet, mobile (narrow like Samsung Galaxy Z Fold are possible)."

Everything here — name, colour, type, component inventory — was therefore authored from that brief and
is a **proposal open to revision**, not a recreation. If a Figma file, repo or existing app build exists,
attach it and this system should be re-derived from it.

One exception since: the `editorial` theme's layout/type/motion language was adapted from a public
photography-gallery site (luminagaleria.com) — observed design facts only, no assets or copy reused.

### Substitutions to review
| Item | What was used | Why |
|---|---|---|
| Typeface | **Manrope** (UI + display) and **JetBrains Mono** (metadata), self-hosted from `public/fonts/` | No font binaries supplied. Manrope was chosen for its low-contrast geometric shapes and usable 200/300 weights, which suit glass UI. All webfonts are vendored from `@fontsource(-variable)` npm packages into `public/fonts/` by `npm run vendor-assets` (`scripts/vendor-assets.mjs`) — self-hosting replaced the original Google Fonts CDN import so an installed PWA renders correctly offline. To add or swap a face: extend `FONT_FILES` in that script, run `npm run vendor-assets`, then add the `@font-face` rules and family token in `tokens/fonts.css`. |
| Serif display | **Fraunces**, variable weight + true italic cut, exposed as `--font-serif` | Added with the `editorial` theme for its curatorial register (see THEMES). Latin and latin-ext subsets only upstream — Cyrillic serif copy falls through to Georgia inside `--font-serif`. Reversible like every substitution here: one family token plus four `@font-face` rules. |
| Icons | **Lucide** 0.469.0 static SVGs from CDN, masked to `currentColor` | No icon set supplied. 2px stroke, 24px grid — matches the light chrome. |
| Logo | **None drawn.** The brand name is set in type wherever a mark would go | No logo was supplied and a mark must not be invented. See `guidelines/wordmark.card.html`. |
| Photography | picsum.photos seeded placeholders | No product imagery supplied. |
| Name | **Flux Gallery** | Finalized 2026-08-21 (`.tlk/memory/decisions.md`) — the app now ships under this name. `thumbnail.html`, kit title bars, and `SKILL.md` in this folder still say the placeholder "Lumina"; that rename is tracked separately as DD-001 in `.tlk/features/2026-08-21-core-photo-library/deferred.md`. |

---

## CONTENT FUNDAMENTALS

**Voice.** Calm, factual, second person. The app talks about the user's photos, never about itself.
It never celebrates ("Success!"), never apologises at length, never uses exclamation marks.

- **Casing:** sentence case everywhere — buttons, labels, headings, menu items, toasts.
  Uppercase is reserved for file formats (RAW, HEIC, MP4) and the 11px overline.
- **Person:** "you"/"your" for the user's things ("your photos", "your data plan"). The app is "Lumina"
  in onboarding and legal contexts only; in UI it is invisible — never "we", never "I".
- **Verbs first on actions:** "Back up now", "Add a source", "Save a copy", "Choose folder".
  No "Click here", no "Please".
- **Punctuation:** no trailing full stops on labels, buttons or single-line captions; full stops in
  descriptions of two clauses or more. Middle dot ` · ` separates metadata: `ana@outlook.com · 12 480 photos`.
- **Numbers:** thin-space thousands (24 680, 12 480), one decimal maximum on sizes (412.5 GB),
  signed values in the editor (+18, −24). Always in the mono face so they do not jitter.
- **Empty and error states name the next step, not the failure:**
  - Empty: "Nothing here yet" / "Photos you add to this album will show up here."
  - Error: "Dropbox needs sign-in again" + a **Reconnect** button. Not "Error 403: token expired".
- **Destructive copy states the scope:** "Delete 12 photos from this device?" with "Copies in OneDrive are kept."
- **Emoji: never.** Not in UI, not in empty states, not in release notes. The photos supply the colour.
- **Localisation:** the product ships in Russian and English; copy is written short so Cyrillic
  (typically 10–20% longer) fits without wrapping. Never centre long strings; never fix a label's width.

Examples of the register:
| Instead of | Write |
|---|---|
| "Oops! Something went wrong 😕" | "3 photos could not upload" + "File larger than the plan allows" |
| "Successfully backed up 42 photos!" | "42 photos backed up" · "OneDrive · just now" |
| "Enable automatic backup" | "Back up new photos automatically" |
| "Are you sure?" | "Delete 12 photos from this device?" |

---

## VISUAL FOUNDATIONS

**The core idea:** the photograph is the only saturated thing on screen. All chrome is neutral,
translucent and thin, so it reads as glass laid over the library rather than a frame around it.

### Colour
- One accent hue: **Azure** (`--azure-500 #1F62F0`), used for selection, focus, primary actions and
  active navigation. Hover goes one step darker (600), press two (700), tinted states use 50/100.
- Neutrals are a **cool grey ramp** (`--gray-0…950`) with a slight blue cast so they sit under glass
  without going warm. Text: 900 primary, 600 secondary, 500 muted, 400 faint.
- Status is mint / amber / rose (`--success --warning --danger`) and appears **only** for sync health.
- Provider brand colours (`--provider-onedrive` etc.) are allowed only on source marks and storage
  meters — the one exception to the single-accent rule.
- The canvas is `--gray-50` with `--bg-mesh`: three very low-opacity radial tints (azure, mint,
  violet, all ≤10%) that give the blur something to pick up. It is **not** a visible gradient — if you
  can name the colours at a glance, it is too strong. No aggressive gradients anywhere else.
- The viewer and editor always run `[data-theme="dark"]`; tokens change value, components do not change.
- Imagery is left exactly as shot: full-colour, no duotone, no tint, no grain, no filter on user content.

### Type
- **Manrope** throughout. Display sizes use ExtraLight/Light 200–300 with `-0.03em` tracking; titles
  Semibold 600 at `-0.015em`; body and labels Regular/Medium at 0. Nothing is positively letterspaced
  except the 11px overline (+0.09em, uppercase).
- Desktop body default is 14px; mobile 16px. 13px for dense inspector rows. Minimum type anywhere is 11px.
- **JetBrains Mono** with tabular figures for every number that changes under the cursor: EXIF, capacities,
  slider values, counts.

### Space and layout
- 4px base scale with a 6px half-step (`--space-05…20`). Component padding 8/12/16, panel padding 20,
  page gutters 16 / 24 / 32 by breakpoint.
- Fixed rails: sidebar 264px (collapsed 64), toolbar 56px, title bar 48px, inspector 320px, mobile
  tab bar 64px, minimum hit target 44px, content max 1440px.
- Photo grids are `repeat(auto-fill,minmax(--tile-min,1fr))`; gap 8px default, 3px for dense mosaics,
  16px for album cards. Tile minimum: 220/156/112px desktop density steps, 104px mobile, 84px folded.
- Chrome is fixed and content scrolls under it: toolbar sticky at top, month headers sticky within the
  scroller, action bars and tab bars floating above the bottom edge with 12–24px inset.
- Breakpoints: 320 (folded) · 480 · 768 (tablet, sidebar collapses to rail) · 1120 (full sidebar) · 1440.

### Glass, blur and transparency
Four levels, all with `saturate(180%)` so colour behind the pane stays alive:
| Level | Fill | Blur | Use |
|---|---|---|---|
| soft | white 44% | 12px | Non-critical overlays, hover surfaces |
| default | white 62% | 20px | Popovers, inline panels |
| strong | white 78% | 32px | App chrome: title bar, toolbar, sidebar, sheets, toasts |
| dim | ink 42% | 20px | Controls **on top of** a photo (viewer, editor) |

Rules: glass only over something worth blurring (imagery or the mesh canvas) — over flat white use
`level="flat"` (opaque card + hairline + `--shadow-sm`). **Never nest glass inside glass.** Text on a
photo gets a scrim (`--scrim-top/-bottom/-flat`); a control on a photo gets dim glass instead.

### Borders, shadows, radii
- Hairline strokes only: `--stroke-hairline` (8% ink) for structure, `--stroke` (12%) for inputs,
  `--stroke-strong` (20%) on hover. Glass panes add an inner top highlight (`--shadow-inset-top`)
  that reads as the lit edge of the pane. No 2px borders, no coloured left-border accents.
- Shadows are soft, cool and offset downward: xs → xl. Elevation is used sparingly — one step for
  cards, `--shadow-glass` for floating panes, `--shadow-media` under a photo in the viewer.
- Radii: tiles 10px, panels/cards 16px, sheets and dialogs 20px, inputs/buttons 10px (14 at lg),
  pill for search, chips, action bars and floating bars. Nothing is fully square except full-bleed media.
- Cards: 16px radius, opaque or glass, hairline stroke, one shadow step, no border accent, no gradient.

### Motion
- Durations 90 / 140 / 200 / 300 / 380ms. Default easing `--ease-glass` cubic-bezier(.2,.8,.2,1) —
  soft decelerate, no bounce. `--ease-overshoot` (1.32) only for things that arrive: sheets, toasts,
  switch knobs, popovers. `--ease-exit` for dismissals, which are always faster than entrances.
- Hover: background tint change only (4.5% ink) — never a size change, never a new shadow on buttons.
- Press: `scale(.975)` on buttons, `.94` on icon buttons, plus a darker tint. Nothing lifts on press.
- Selection: the tile image insets to 94% and a 3px accent ring draws around the tile — a physical
  "pushed in" feel rather than a checkbox flash.
- Photo tiles scale their image to 1.045 on hover behind a fixed frame; the frame itself never moves.
- Cards lift 2px on hover. Cross-fades for image swaps, 200ms. Everything respects
  `prefers-reduced-motion` (all durations become 0 in `tokens/motion.css`).

---

## THEMES

`data-theme` is a space-separated token list matched with CSS `~=` attribute selectors, so values
compose. Tokens change value across themes; components never do.

- **default** — the light glass/Mica language described throughout this document.
- **dark** — the immersive media surface: set on the Viewer/Editor's own wrapper div, never on the
  app shell, so full-bleed photography always sits on a near-black canvas.
- **editorial** — a museum-editorial alternative to the default theme (adapted from
  luminagaleria.com; see Sources used). User-selectable: set `data-theme="editorial"` on any
  ancestor element — the app shell root once a Settings/Appearance picker exists.

### Editorial

Pure token substitution across six token files — no component code changes; every existing primitive
inherits the register automatically:

| Register | What switches |
|---|---|
| Flat surfaces | `--glass-*` collapse to opaque surface values and `--blur-*` zero out — every glass pane renders as flat paper; the whole shadow ladder resolves to a real zero shadow (`0 0 0 transparent`) |
| Ink hairlines | Strokes move from white/blue-grey glass-calibrated tints to ink-based `rgba(20,20,19,…)` values so 1px dividers stay visible on the white canvas (`--stroke-hairline`, `--stroke`, `--stroke-strong`, `--glass-stroke*`) |
| Sharp corners | Radii step down to a uniform ~4px scale (tiles, panels, sheets, buttons, inputs, badges); `--radius-pill` is deliberately untouched |
| Serif accents | Manrope stays the UI face; curatorial moments opt in per element via the unscoped `--type-display-editorial` and italic `--type-title-editorial` shorthands (set in Fraunces) |

Composition with dark: the two values live on different elements — editorial on an ancestor, dark on
the nested Viewer/Editor div. Descendant blocks (`[data-theme~="editorial"] [data-theme~="dark"]`)
reassert only the tokens dark's own scope also defines — flat glass and zeroed shadows, in
dark-appropriate neutrals. Editorial's canvas colour deliberately does **not** follow into the
viewer: the near-black backdrop behind a photo is the point, and stays.

Specimens: `guidelines/color-editorial.card.html` (swatches + ink hairline ladder),
`guidelines/type-editorial.card.html` (Fraunces set against photography) and
`guidelines/theme-editorial.card.html` (side-by-side defaults, plus a dark+editorial stacking demo).

---

## ICONOGRAPHY

- **Set:** [Lucide](https://lucide.dev) 0.469.0, 2px stroke, 24px grid, rounded caps — pulled from the
  `lucide-static` CDN as individual SVGs. This is a **substitution**: no icon set was supplied.
- **Mechanism:** the `Icon` component applies the SVG as a CSS `mask-image` on a `currentColor`
  background, so a glyph always inherits the colour of its container (a dimmed ghost button dims its
  icon too). Never inline hand-drawn SVG paths in a screen or slide; add the Lucide id instead.
- **Sizes:** 14px inside sm controls, 16px inline/body, 17px in nav rows, 18px in md buttons,
  20–21px in toolbars and tab bars, 24px for empty-state glyphs.
- **Pairing:** icons never appear alone in a text button; a glyph-only action is always an
  `IconButton` with a `label` (tooltip + aria-label).
- **Vocabulary used by the product:** images / star / folder / users / cloud / hard-drive / smartphone /
  cloud-upload / cloud-check / cloud-off / refresh-cw / pause / upload / download / share-2 / trash-2 /
  folder-plus / sliders-horizontal / wand-sparkles / crop / sun / palette / eraser / rotate-cw /
  undo-2 / redo-2 / zoom-in / zoom-out / maximize / info / settings / search / plus / x / check /
  chevron-left / chevron-right / chevron-down / more-horizontal / more-vertical / grid-2x2 / grid-3x3 /
  rows-3 / panel-left / shield-check / lock / eye / signal / wifi / battery-full.
- **No emoji, ever.** No unicode glyphs used as icons (no ▸, ✓, ×) — use the Lucide equivalent.
  There is no icon font and no sprite sheet; there are no raster icons.
- **Provider marks:** third-party logos are **not** included (no rights supplied). Sources are shown as
  a rounded 36px square in the provider's brand colour with a neutral Lucide glyph (cloud, hard-drive,
  box, smartphone). Replace with official marks when licensing is confirmed. See `components/cloud/`.

---

## Components

23 primitives and one hook, grouped by concern. Each directory has a `@dsCard` HTML showing its
states, and each component has a `.d.ts` props contract and a `.prompt.md` usage note.

**core/** — `Icon`, `Button`, `IconButton`, `GlassPanel`, `Badge` (a boolean `pulse` prop adds a
live/open status halo to any variant — pair with `variant="dot"` + `tone="success"` for the
live-status read), `SpecSheet`
**forms/** — `Input`, `SearchField`, `Select`, `Checkbox`, `Switch`, `SegmentedControl`, `Slider`
**media/** — `PhotoTile`, `AlbumCard`, `WallGrid`
**cloud/** — `CloudSourceRow`, `StorageMeter`
**navigation/** — `NavItem`, `Toolbar` (+ `Toolbar.Group`/`.Spacer`/`.Divider`), `TabBar`
**feedback/** — `Toast`, `ProgressBar`

Styling lives in `components/ui.css` as `.lm-*` classes built only from tokens; components carry no
CSS-in-JS and no dependencies beyond React. Consumers import from the hand-written `design-system/index.js`
/ `index.d.ts` barrel, not from component internals.

### Editorial-theme additions

Three members arrived with the `[data-theme~="editorial"]` theme (see THEMES below):

- **`SpecSheet`** (core/) — museum-wall-label metadata: vertical label/value rows separated by
  full-width hairline rules, no background, no shadow. Takes `rows: [{label, value}]` plus an
  optional uppercase `title` eyebrow.
- **`WallGrid`** (media/) — layout wrapper that staggers children into progressively offset columns
  (`columns`, default 3; `stagger`, default 32px). Children render unmodified — it is layout only,
  deliberately not row-aligned.
- **`useRevealOnScroll`** (core/, hook) — returns `[ref, revealed]`; attach the ref and toggle the
  `.lm-reveal` utility class for a ghost→solid entrance timed by the `--reveal-*` motion tokens.
  Short-circuits to instantly-revealed under `prefers-reduced-motion`, or wherever
  IntersectionObserver is unavailable, so content is never stranded invisible.

### Intentional additions
Because no source defined an inventory, this set was authored from the product brief. Two entries are
worth calling out explicitly:
- **`Icon`** — a wrapper over the Lucide CDN so glyphs are never hand-drawn and always inherit colour.
- **`GlassPanel`** — the brief's glass effect needed one canonical surface rather than repeated
  `backdrop-filter` declarations; every floating pane in the kits is this component.

Deliberately **not** built (no evidence in the brief): Dialog/Modal, Tooltip, Tabs, Avatar, Menu,
DatePicker, EmptyState. Add them only once real screens require them.

## UI kits
- `ui_kits/gallery-desktop/` — Library, Favourites, Albums, Sources, dark Viewer and dark Editor at
  1440×900, fully click-through. See its README for the interaction map.
- `ui_kits/gallery-mobile/` — the same app running live at 320px (folded), 390px (phone) and 520px
  (unfolded/tablet), with bottom sheets and the floating tab bar.

## Templates
Three copy-and-edit starting files for consuming projects, each composed only of this system's
components: `templates/gallery-library/` (desktop library, 1440×900), `templates/gallery-mobile/`
(phone library, 390×844) and `templates/photo-editor/` (dark editor, 1440×900). Each loads the system
via its sibling `ds-base.js`; consumers point the `base` line in that file at their bound `_ds/` copy.

## Index of this folder
| Path | What it is |
|---|---|
| `styles.css` | Global entry point — `@import` list only. Consumers link this one file. |
| `tokens/fonts.css` | Self-hosted `@font-face` rules (Manrope, JetBrains Mono, Fraunces) and the three family tokens (`--font-sans/-mono/-serif`) |
| `tokens/colors.css` | Base ramps, semantic aliases, provider colours, `[data-theme~="dark"]` and `[data-theme~="editorial"]` scopes |
| `tokens/typography.css` | Sizes, weights, line heights, tracking, `--type-*` role shorthands incl. the `--type-*-editorial` pair |
| `tokens/spacing.css` | Spacing scale, layout rails, grid gaps, breakpoint reference values |
| `tokens/radius.css` | Radii incl. `--radius-tile/-panel/-sheet`; base + `[data-theme~="editorial"]` sharp-corner override |
| `tokens/effects.css` | Blur levels, shadow ladder, scrims, checkerboard; editorial blur/shadow flattening |
| `tokens/motion.css` | Durations, easings, transition bundles, `--reveal-*`, reduced-motion overrides |
| `components/ui.css` | The `.lm-*` class layer used by every component |
| `components/<group>/` | The 23 primitives and the `useRevealOnScroll` hook (`.jsx`/`.js` + `.d.ts` + `.prompt.md`, one card HTML per directory) |
| `guidelines/*.card.html` | 24 foundation specimen cards (Colors, Type, Spacing, Effects, Brand + three editorial-theme cards) |
| `templates/gallery-library/` | Template — desktop library screen (editable starting file for consumers) |
| `templates/gallery-mobile/` | Template — phone library screen with tab bar |
| `templates/photo-editor/` | Template — dark editor with tool rail and adjustment sliders |
| `ui_kits/gallery-desktop/` | Desktop app recreation + README |
| `ui_kits/gallery-mobile/` | Mobile / folded / tablet recreation + README |
| `thumbnail.html` | Homepage tile for this design system |
| `SKILL.md` | Agent Skill front matter for use outside this project |

There is no `assets/` folder: no logo, illustration or photograph was supplied, and none was invented.
Photography in cards and kits comes from picsum.photos placeholders.
