One-line: Lucide glyph as a CSS mask — use it for every icon in Lumina; never hand-draw SVG.

```jsx
<Icon name="image" size={18} />
<Icon name="cloud-check" size={16} title="Synced" style={{ color: 'var(--success)' }} />
```

- Colour comes from `currentColor`, so an icon inside a ghost button dims with the button.
- Common ids in this product: image, images, folder, star, heart, trash-2, share-2, download, upload, cloud, cloud-upload, cloud-off, refresh-cw, sliders-horizontal, crop, wand-sparkles, sun, contrast, palette, rotate-cw, search, plus, x, check, chevron-right, chevron-left, chevron-down, more-horizontal, grid-2x2, rows-3, calendar, map-pin, users, info, settings, monitor, smartphone, zoom-in, undo-2, redo-2.
