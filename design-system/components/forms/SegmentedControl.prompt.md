One-line: Inline view switcher — grid vs list, day/month/year, adjust vs filter vs crop.

```jsx
<SegmentedControl value={view} onChange={setView}
  items={[{value:'grid',label:'Grid',icon:'grid-2x2'},{value:'list',label:'List',icon:'rows-3'}]} />
<SegmentedControl iconOnly glass value={density} onChange={setDensity} items={densityItems} />
```
