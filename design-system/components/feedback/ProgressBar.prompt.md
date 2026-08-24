One-line: Sync and upload progress — inside the sidebar footer, source rows and toasts.

```jsx
<ProgressBar label="Backing up to OneDrive" valueLabel="18 of 42" value={43} tone="var(--provider-onedrive)" />
<ProgressBar indeterminate label="Scanning device" />
```

- Never pair with a spinner; one progress signal per context.
