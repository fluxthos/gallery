One-line: Status and metadata marker — sync state in the sidebar, format flags on photo tiles, unread counts.

```jsx
<Badge tone="success" icon="cloud-check">Synced</Badge>
<Badge tone="onMedia" pill>RAW</Badge>
<Badge variant="count">12</Badge>
<Badge variant="dot" tone="warning" />
```

- Uppercase only for file formats (RAW, HEIC, MP4). Everything else sentence case.
- Over photography always use `tone="onMedia"`.
