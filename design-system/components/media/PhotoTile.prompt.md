One-line: The atom of the library — use inside `.lm-photogrid` (or any CSS grid) for every thumbnail surface.

```jsx
<div className="lm-photogrid" style={{ '--tile-min': '160px' }}>
  {photos.map(p => (
    <PhotoTile key={p.id} src={p.src} alt={p.alt} selectable
      selected={sel.has(p.id)} onToggleSelect={() => toggle(p.id)}
      badges={p.raw ? ['RAW'] : []} meta={p.date} />
  ))}
</div>
```

- Selected state insets the image and draws a 3px accent ring — do not add extra borders.
- Grid gap is --grid-gap (8px); a dense mosaic uses --grid-gap-tight (3px).
