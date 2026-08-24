One-line: Status and metadata marker — sync state in the sidebar, format flags on photo tiles, unread counts.

```jsx
<Badge tone="success" icon="cloud-check">Synced</Badge>
<Badge tone="onMedia" pill>RAW</Badge>
<Badge variant="count">12</Badge>
<Badge variant="dot" tone="warning" />
<Badge variant="dot" tone="success" pulse />
```

- Uppercase only for file formats (RAW, HEIC, MP4). Everything else sentence case.
- Over photography always use `tone="onMedia"`.
- `pulse` is a boolean modifier (like `pill`), not a variant: it adds the `lm-badge--pulse`
  class for a live/open status signal. Use it for "currently open / live now" moments — one
  per view at most. It is not a loading or activity indicator; nothing here spins.
