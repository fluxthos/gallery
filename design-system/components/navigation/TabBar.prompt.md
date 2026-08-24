One-line: Floating glass bottom bar — the mobile equivalent of the desktop sidebar.

```jsx
<TabBar value={tab} onChange={setTab} items={[
  { value: 'photos', label: 'Photos', icon: 'images' },
  { value: 'albums', label: 'Albums', icon: 'folder' },
  { value: 'search', label: 'Search', icon: 'search' },
  { value: 'cloud', label: 'Sources', icon: 'cloud' }
]} />
```

- Float it 12–16px above the bottom edge with side margins; it must blur the photos scrolling under it.
- Below ~340px (folded Galaxy Z Fold) pass `iconOnly`.
