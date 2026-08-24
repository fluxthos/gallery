One-line: Every floating surface in Lumina — sidebars, inspectors, popovers, mobile sheets — is a GlassPanel.

```jsx
<GlassPanel level="strong" padding="tight">…</GlassPanel>
<GlassPanel level="dim" radius="var(--radius-sheet)">…over a photo…</GlassPanel>
<GlassPanel level="flat">…a list card on plain canvas…</GlassPanel>
```

- Glass needs something to blur: place it over the mesh canvas or imagery. On flat white, use `level="flat"`.
- Never nest glass in glass — the second blur reads as grey mud. Nest `level="flat"` or plain divs instead.
