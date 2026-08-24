One-line: The standard text field — album titles, captions, account emails, folder paths.

```jsx
<Input label="Album name" placeholder="Summer in Lisbon" />
<Input label="Folder" icon="folder" defaultValue="/Pictures/2026" hint="Watched for new photos" />
<Input label="Email" error="We could not reach that address" />
```

- Labels are sentence case, never end in a colon.
- Use `glass` only inside a GlassPanel; on flat cards the opaque default is correct.
