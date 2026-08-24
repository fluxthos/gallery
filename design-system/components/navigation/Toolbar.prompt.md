One-line: The glass command bar — compose it from Toolbar.Group / Toolbar.Spacer / Toolbar.Divider.

```jsx
<Toolbar flush>
  <Toolbar.Group><IconButton icon="panel-left" label="Toggle sidebar" /></Toolbar.Group>
  <span className="lm-toolbar__title">All photos</span>
  <Toolbar.Spacer />
  <SearchField style={{ width: 320 }} shortcut="Ctrl K" />
  <Toolbar.Divider />
  <SegmentedControl iconOnly items={densityItems} value={d} onChange={setD} />
</Toolbar>
```

- `variant="dim"` for bars floating over a photo in the viewer.
- Height is --toolbar-h (56px) on desktop; keep it 48px on mobile via style.
