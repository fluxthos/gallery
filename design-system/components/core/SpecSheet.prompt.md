One-line: Spec-sheet metadata — hairline-divided label/value rows for photo details, EXIF panels, album facts; reads as a museum wall label, not a settings card.

```jsx
<SpecSheet
  title="Camera"
  rows={[
    { label: 'Body', value: 'Leica M6' },
    { label: 'Lens', value: 'Summicron 35mm' },
    { label: 'Taken', value: '14 March 2026' },
  ]}
/>
```

- Use for factual metadata (EXIF, dates, counts, sources). Sentence case labels, no units
  invented — pass values exactly as they should read.
- No background or shadow by design: place it on the page canvas or inside a panel; the
  hairlines are the only chrome. Do not wrap it in a card "to make it look finished" — that
  undoes the mechanic.
- Keep rows to what a person would say out loud about the photo; this is not a debug dump.
- Under the editorial theme the hairlines render as ink strokes on white automatically — no
  theme-specific code.
