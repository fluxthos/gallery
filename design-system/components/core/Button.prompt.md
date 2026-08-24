One-line: The text action control — use for anything the user commits to; pair with IconButton for glyph-only actions.

```jsx
<Button variant="primary" icon="cloud-upload">Back up now</Button>
<Button variant="secondary">Cancel</Button>
<Button variant="ghost" size="sm" icon="sliders-horizontal">Adjust</Button>
<Button variant="onMedia" pill icon="share-2">Share</Button>
```

- Sentence case labels, verb-first, no trailing punctuation.
- `variant="onMedia"` is required over photography — plain secondary loses contrast.
- Press state is a 2.5% scale-down; do not add extra hover shadows.
