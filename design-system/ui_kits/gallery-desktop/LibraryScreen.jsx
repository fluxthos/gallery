const { Toolbar, IconButton, Button, SearchField, SegmentedControl, PhotoTile, Badge, AlbumCard, GlassPanel } = window.LuminaDesignSystem_f3b91c;

function LibraryScreen({ photos, months, title, onOpen, onToggleSidebar, selection, onSelect, onClearSelection, query, onQuery, density, onDensity }) {
  const tile = { s: '112px', m: '156px', l: '220px' }[density];
  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <Toolbar flush style={{ position: 'sticky', top: 0, zIndex: 3 }}>
        <Toolbar.Group>
          <IconButton icon="panel-left" label="Toggle sidebar" onClick={onToggleSidebar} />
        </Toolbar.Group>
        <span className="lm-toolbar__title">{title}</span>
        <Badge tone="neutral">{photos.length.toLocaleString('en-GB').replace(/,/g, ' ')}</Badge>
        <Toolbar.Spacer />
        <SearchField style={{ width: 300 }} value={query} onChange={e => onQuery(e.target.value)} onClear={() => onQuery('')} shortcut="Ctrl K" />
        <Toolbar.Divider />
        <SegmentedControl iconOnly glass value={density} onChange={onDensity}
          items={[{ value: 's', label: 'Small tiles', icon: 'grid-3x3' }, { value: 'm', label: 'Medium tiles', icon: 'grid-2x2' }, { value: 'l', label: 'Large tiles', icon: 'square' }]} />
        <Toolbar.Divider />
        <IconButton icon="upload" label="Import photos" />
        <Button variant="primary" icon="cloud-upload">Back up now</Button>
      </Toolbar>

      <div className="lm-scroll" style={{ flex: 1, padding: '8px var(--gutter-desktop) 96px' }}>
        {months.map(m => {
          const rows = photos.filter(p => p.month === m.label);
          if (!rows.length) return null;
          return (
            <section key={m.label} style={{ marginBottom: 28 }}>
              <div className="lm-sectionhead" style={{ position: 'sticky', top: 0, zIndex: 2,
                backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
                <span className="lm-sectionhead__title">{m.label}</span>
                <span className="lm-sectionhead__meta">{rows.length} photos · {rows[0].place}</span>
              </div>
              <div className="lm-photogrid" style={{ '--tile-min': tile }}>
                {rows.map(p => (
                  <PhotoTile key={p.id} src={p.src} alt={p.place + ', ' + p.date} selectable
                    selected={!!selection[p.id]} onToggleSelect={() => onSelect(p.id)} onOpen={() => onOpen(p.id)}
                    favorite={p.favorite} duration={p.video ? p.duration : undefined}
                    badges={[p.raw ? 'RAW' : null, p.heic ? 'HEIC' : null].filter(Boolean)}
                    meta={p.date} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {Object.keys(selection).length ? (
        <GlassPanel level="strong" padding="none" radius="var(--radius-pill)"
          style={{ position: 'absolute', left: '50%', bottom: 24, transform: 'translateX(-50%)',
            display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px 8px 16px', zIndex: 5 }}>
          <span style={{ font: 'var(--type-label-md)' }}>{Object.keys(selection).length} selected</span>
          <span style={{ width: 1, height: 20, background: 'var(--stroke)', margin: '0 6px' }} />
          <IconButton icon="star" label="Favourite" />
          <IconButton icon="cloud-upload" label="Back up" />
          <IconButton icon="share-2" label="Share" />
          <IconButton icon="folder-plus" label="Add to album" />
          <IconButton icon="trash-2" label="Delete" />
          <Button variant="ghost" size="sm" onClick={onClearSelection}>Done</Button>
        </GlassPanel>
      ) : null}
    </div>
  );
}

function AlbumsScreen({ albums, onToggleSidebar, onOpenAlbum }) {
  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <Toolbar flush>
        <Toolbar.Group><IconButton icon="panel-left" label="Toggle sidebar" onClick={onToggleSidebar} /></Toolbar.Group>
        <span className="lm-toolbar__title">Albums</span>
        <Toolbar.Spacer />
        <Button variant="secondary" icon="plus">New album</Button>
      </Toolbar>
      <div className="lm-scroll" style={{ flex: 1, padding: 'var(--space-4) var(--gutter-desktop) 48px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 'var(--grid-gap-loose)' }}>
          {albums.map(a => (
            <AlbumCard key={a.title} cover={a.cover} title={a.title} count={a.count} chip={a.chip || undefined}
              onClick={onOpenAlbum} />
          ))}
        </div>
      </div>
    </div>
  );
}
Object.assign(window, { LibraryScreen, AlbumsScreen });
