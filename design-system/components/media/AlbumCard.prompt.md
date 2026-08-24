One-line: Cover card for any collection — albums, folders, people, places, cloud sources.

```jsx
<AlbumCard cover={c} title="Summer in Lisbon" count={128} chip="OneDrive" />
<AlbumCard cover={c} title="Favourites" subtitle="Updated today" layout="overlay" />
```

- `layout="overlay"` for hero rows and mobile; `below` for dense grids where titles must align.
- Hover lifts the card 2px and deepens the shadow one step.
