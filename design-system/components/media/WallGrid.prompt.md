One-line: Curated wall layout — children staggered into offset columns for showcase/album moments; asymmetric on purpose, never row-aligned.

```jsx
<WallGrid columns={2}>
  <AlbumCard cover={url} title="Ocean Spray" count={24} />
  <AlbumCard cover={url} title="Winter Light" count={11} />
  <AlbumCard cover={url} title="Portraits" count={36} />
</WallGrid>
```

- For curated contexts: an album's showcase section, a favourites wall, an exhibition-style
  landing moment. Do not use it for the main library grid — utility browsing needs the
  predictable alignment of `lm-photogrid`.
- Implementation note (the build's documented call): children are distributed round-robin
  into real column wrappers (`lm-wall-grid__col`), each translated down by
  `index * stagger`. CSS multi-column was rejected — it rebalances which column an item
  lands in whenever sizes change, and tall items scramble the visual reading order. The
  wrapper approach keeps child order stable left-to-right.
- Children render unmodified — WallGrid injects no props. Any block content works, but it is
  designed around AlbumCard/PhotoTile heights.
- `columns={1}` collapses to a single straight column with zero stagger; omit empty-column
  wrappers so narrow layouts never show phantom gaps.
- Under the editorial theme this is the signature layout; in the default theme it reads as a
  softer masonry — both are correct, keep `columns` low (2-3) either way.
