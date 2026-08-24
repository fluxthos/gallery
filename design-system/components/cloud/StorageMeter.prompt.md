One-line: Capacity bar used in Settings and the sidebar footer, broken down by source.

```jsx
<StorageMeter label="OneDrive" total={1024} segments={[
  { label: 'Photos', value: 412, color: 'var(--provider-onedrive)' },
  { label: 'Videos', value: 180, color: 'var(--azure-300)' },
  { label: 'Other', value: 64, color: 'var(--gray-300)' }
]} />
```

- Figures are mono and tabular. Never show more than one decimal place.
