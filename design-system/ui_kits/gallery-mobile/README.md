# Gallery — Mobile UI kit

The same app at three widths, live and independent: **320px folded** (Galaxy Z Fold closed),
**390px phone**, **520px unfolded / small tablet**. Built entirely from `components/`.

## Files
| File | Contents |
|---|---|
| `index.html` | Three device frames, each running its own `MobileApp` state |
| `MobileApp.jsx` | Device bezel + status bar, Photos, Albums and Sources screens |
| `MobileViewer.jsx` | Full-screen dark viewer with info sheet and edit sheet |

## Adaptive rules demonstrated
- Tile minimum drops 104 → 84px; grid gap goes to `--grid-gap-tight` on mobile.
- `TabBar` switches to `iconOnly` under ~340px; every touch target is `--hit-min` (44px) via `size="lg"`.
- Header type steps down from `--type-title-md` to `--type-title-sm`; segmented labels abbreviate ("Favourites" → "Fav").
- Album grid is single column folded, two columns from 390px.
- Sheets (info, edit) are glass panels pinned to the bottom with `--radius-sheet`, entering on `--ease-overshoot`.

Data comes from `../gallery-desktop/data.js`; photography is placeholder (picsum.photos).
