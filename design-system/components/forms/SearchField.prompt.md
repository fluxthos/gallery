One-line: Library search — always pill-shaped, always with the search glyph leading.

```jsx
<SearchField value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ('')} shortcut="Ctrl K" />
```

- Placeholder names what is searchable: "Search photos, people, places".
- Clear button appears only when there is a value.
