# Flux Gallery

Flux Gallery is a photo library app for desktop, tablet, and mobile. This repository holds its
first working slice: an app shell with sidebar/tab-bar navigation, a virtualized, month-grouped
photo grid (the **Library**), and a full-screen dark **Viewer** for paging through and inspecting
individual photos — all browsing photos already on your device, no cloud connection required.

Cloud sources (OneDrive, Google Drive, Dropbox), Favourites, Albums, the editor, and settings are
part of the wider product vision but are not built yet. Their navigation entries are visible in
the sidebar as placeholders that route to a plain "not built yet" screen rather than a broken
link.

The visual language — glass panels, tokens, all 21 UI components — lives in
[`design-system/`](design-system/readme.md); see that file for the full design language and
content voice this app follows.

## Two ways to run it

The app ships from one React + Vite + TypeScript codebase to two separate build targets.

### Tauri app (Windows, macOS, Linux, Android, iOS)

The primary channel — a native app built from this repo's frontend plus the Rust project in
`src-tauri/`.

```bash
npm install
npm run tauri dev      # desktop, dev mode
npm run tauri build    # desktop, production bundle
```

Android and iOS need their platform toolchains installed (`npm run tauri android dev`,
`npm run tauri ios dev`). See [Known limitations](#known-limitations) below — on-device behaviour
for both mobile platforms hasn't been verified yet, and a Windows production build currently fails
until real app icons are supplied.

### Progressive Web App

The same codebase also builds as a standalone, installable PWA — no Tauri runtime required.

```bash
npm install
npm run dev       # local dev server
npm run build     # production build, in dist/ — includes the service worker
npm run preview   # serve the production build locally
```

Deploy `dist/` to any static host. No hosting domain has been chosen yet (see
[Known limitations](#known-limitations)).

## How photo access differs by channel

This is the one thing that isn't obvious from the UI: **granting Flux Gallery access to your
photos works differently depending on how you're running it.** The Library and Viewer screens
behave identically either way — only how you get in differs.

| Channel | Platform | How access is granted | On your next visit |
|---|---|---|---|
| Tauri app | Windows, macOS, Linux | Native folder picker (Tauri's `fs`/`dialog` plugins) | Remembered — you don't choose again |
| Tauri app | Android | System permission to your photo library (MediaStore) | Standard Android permission flow |
| Tauri app | iOS | System permission to your photo library (Photos) | Standard iOS permission flow |
| PWA | Chromium desktop, Chromium Android | Folder picker via the File System Access API | The app re-checks its permission rather than asking you to pick again |
| PWA | Safari (desktop and iOS), Firefox | Manual multi-file picker — no folder access API exists here | You choose your photos again each visit |

The last row isn't an error state — Safari and Firefox simply don't expose a way to remember a
folder choice, so the app says so plainly rather than treating it as a failure.

## Browse your library

### The grid

Your photos render in a grid, grouped under month headers, newest first. Use the arrow keys to
move focus across tiles and Enter or Space to open the highlighted one. On a touch device, tap a
tile to open it directly.

While a large folder is being scanned, photos appear in the grid as they're found instead of
waiting for the whole scan to finish. A small "Still looking…" indicator beside the photo count
stays up until scanning completes.

### Selecting photos

Hover a tile (or long-press it on touch) to reveal its selection mark. Click a tile to select it,
shift-click or ctrl-click to extend the selection on desktop, or tap additional tiles to add them
on touch. A selection opens a floating action bar over the grid.

### The viewer

Opening a photo switches to a full-screen, dark viewer.

- **Move between photos** with the arrow keys or the on-screen chevrons on desktop, or swipe left
  and right on touch. The filmstrip along the bottom jumps to any photo directly. Navigation stops
  at the first and last photo rather than wrapping around.
- **See its details** by opening the info panel — a side panel on desktop, a bottom sheet on
  touch — with EXIF-style metadata for the current photo.
- **Close the viewer** with Esc, the close control, or a swipe down on touch. The grid returns to
  the scroll position you left.
- **Edit** is visible next to the other viewer controls but not yet wired up — the editor is a
  later feature.

### Accessibility

The grid and viewer are fully keyboard-navigable, focus is always visible, and
`prefers-reduced-motion` collapses every transition to instant.

## Development

```bash
npm install
npm run dev         # Vite dev server
npm test            # Vitest, full suite
npm run typecheck   # tsc --noEmit
npm run lint        # oxlint
npm run build       # production build (both channels share this output)
```

`npm test`, `npm run typecheck`, and `npm run build` cover the frontend only. There's no Rust test
step yet — see [Known limitations](#known-limitations).

## Design system

[`design-system/`](design-system/readme.md) is the source of truth for tokens, components, and
content voice (sentence case, second person, no exclamation marks — see its CONTENT FUNDAMENTALS
section). The production app consumes it unmodified through `design-system/index.js`, rather than
re-implementing any component.

## Known limitations

- **App icons haven't been supplied.** `design-system/readme.md` is explicit that a logo or mark
  must not be invented, so the PWA manifest and the Tauri bundle both ship with an empty icon
  list. On Windows this also blocks `npm run tauri build` at its resource-embedding step — `npm
  run dev` and the PWA channel are unaffected.
- **PWA hosting hasn't been decided.** `dist/` is a standalone deployable build, but no domain or
  static host has been chosen yet.
- **Android and iOS Tauri builds are implemented but unverified on real devices** — the build
  environment this feature shipped from has no Android SDK or Xcode toolchain installed.
- **Cloud sources, Favourites, Albums, the editor, and settings** aren't built. Their sidebar
  entries exist and route to a placeholder screen.

For the full acceptance criteria and architecture behind this first feature, see
[`.tlk/features/2026-08-21-core-photo-library/spec.md`](.tlk/features/2026-08-21-core-photo-library/spec.md)
and its `tech-plan.md`.
