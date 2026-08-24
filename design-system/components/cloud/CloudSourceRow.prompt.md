One-line: One row per storage location in Settings > Sources and in the "Add source" sheet.

```jsx
<CloudSourceRow provider="onedrive" name="OneDrive" meta="ana@outlook.com \u00b7 12,480 photos" status="connected"
  action={<IconButton icon="more-horizontal" label="Source options" />} />
<CloudSourceRow provider="dropbox" status="off" action={<Button variant="soft" size="sm">Connect</Button>} />
```

- Provider mark colours are the providers' own brand colours — the only place non-Lumina colour is allowed.
- Never invent a status: paused, syncing, error and off all have wording defined here.
