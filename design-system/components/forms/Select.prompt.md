One-line: Single-choice picker for 4+ options; use SegmentedControl for 2–3.

```jsx
<Select label="Sort by" options={[{value:'new',label:'Newest first'},{value:'old',label:'Oldest first'}]} />
<Select label="Upload quality" icon="image" options={qualities} hint="Originals use more cloud storage" />
```
