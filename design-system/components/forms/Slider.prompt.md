One-line: Adjustment slider — the primary control of the photo editor.

```jsx
<Slider label="Exposure" bipolar onMedia min={-100} max={100} value={ev} onChange={...} />
<Slider label="Thumbnail size" min={96} max={260} value={size} unit="px" onChange={...} />
```

- Editor sliders are always `bipolar` and show a signed value (+18).
- Value readout is mono, tabular figures, so it does not jitter while dragging.
