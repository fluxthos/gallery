One-line: Glyph-only action for toolbars, tile corners and photo overlays.

```jsx
<IconButton icon="star" label="Favourite" active />
<IconButton icon="x" label="Close" variant="glass" round />
<IconButton icon="chevron-right" label="Next photo" variant="onMedia" size="lg" round />
```

- On mobile use `size="lg"` so the hit target reaches --hit-min (44px).
- `active` is for toggles (favourite, filter on), not for hover.
