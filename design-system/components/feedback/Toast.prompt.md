One-line: Bottom-centre glass toast for things that already happened; pair destructive results with Undo.

```jsx
<Toast tone="success" title="42 photos backed up" description="OneDrive \u00b7 just now" onDismiss={...} />
<Toast tone="warning" title="Dropbox needs sign-in again" action={<Button variant="soft" size="sm">Reconnect</Button>} />
```

- Title states the outcome in plain past tense. No "Success!" prefixes, no emoji.
