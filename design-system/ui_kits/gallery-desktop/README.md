# Gallery — Desktop UI kit

A click-through recreation of the Lumina desktop app at 1440×900. Everything is composed from
the design-system primitives in `components/`; nothing is re-implemented locally.

## Screens
| File | Screen | Notes |
|---|---|---|
| `index.html` | App shell | Title bar, sidebar, screen router, toast layer |
| `Sidebar.jsx` | Library sidebar | NavItem rows, collapsed 64px rail, backup progress, storage meter, account row |
| `LibraryScreen.jsx` | All photos / Favourites + Albums | Sticky glass toolbar, month sections, selection action bar |
| `ViewerScreen.jsx` | Photo viewer (dark) | Dim-glass chrome, info inspector with EXIF, filmstrip |
| `EditorScreen.jsx` | Editor (dark) | Tool rail, live CSS-filter preview, bipolar adjustment sliders, filter grid |
| `SourcesScreen.jsx` | Sources & backup | CloudSourceRow states, storage meters, backup switches |

## What you can click
1. Sidebar switches Library / Favourites / Albums / Sources; the panel-left button collapses it to the rail.
2. Hovering a tile reveals the round selection mark — selecting shows the floating glass action bar.
3. Clicking a tile opens the dark viewer (arrows or filmstrip to move, info toggles the inspector).
4. **Edit** opens the editor; sliders drive a live CSS filter, **Save a copy** returns with a toast.
5. Sources → Connect fires the connection toast.

## Fidelity notes
- Photography is placeholder (picsum.photos seeds). The map panel in the inspector is an explicit placeholder — no map data was supplied.
- Window controls are cosmetic; the frame is a neutral desktop chrome, not a specific OS.
