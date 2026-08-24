const { Toolbar, IconButton, Button, Badge, SearchField, SegmentedControl, PhotoTile, AlbumCard,
  TabBar, GlassPanel, CloudSourceRow, StorageMeter, Switch, ProgressBar, Icon } = window.LuminaDesignSystem_f3b91c;
const { useState } = React;

/* ---------- device frame ---------- */
function Device({ width, height = 780, label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
      <div style={{ width: width, height: height, flex: 'none', position: 'relative', borderRadius: 34,
        background: 'var(--gray-900)', padding: 7, boxShadow: 'var(--shadow-xl)' }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: 27,
          background: 'var(--bg-canvas)', backgroundImage: 'var(--bg-mesh)', display: 'flex', flexDirection: 'column' }}>
          {children}
        </div>
      </div>
      <span style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>{label}</span>
    </div>
  );
}

function StatusBar({ dark }) {
  const c = dark ? 'var(--text-on-media)' : 'var(--text-primary)';
  return (
    <div style={{ flex: 'none', height: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 16px', color: c, font: 'var(--type-label-sm)' }}>
      <span>9:41</span>
      <span style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
        <Icon name="signal" size={13} /><Icon name="wifi" size={13} /><Icon name="battery-full" size={15} />
      </span>
    </div>
  );
}

/* ---------- screens ---------- */
function MobileLibrary({ photos, narrow, selection, onSelect, onOpen, query, onQuery, scope, onScope }) {
  const sel = Object.keys(selection).length;
  return (
    <>
      <GlassPanel level="strong" padding="none" radius="0"
        style={{ flex: 'none', borderLeft: 0, borderRight: 0, borderTop: 0, padding: narrow ? '6px 10px 10px' : '6px 14px 12px',
          display: 'flex', flexDirection: 'column', gap: 10, boxShadow: 'none', zIndex: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ font: narrow ? 'var(--type-title-sm)' : 'var(--type-title-md)', letterSpacing: 'var(--tracking-title)' }}>Photos</span>
          <Badge tone="neutral">{photos.length}</Badge>
          <span style={{ flex: 1 }} />
          <IconButton icon="cloud-upload" label="Back up now" size="lg" />
          <IconButton icon="more-horizontal" label="More" size="lg" />
        </div>
        <SearchField value={query} onChange={e => onQuery(e.target.value)} onClear={() => onQuery('')}
          placeholder={narrow ? 'Search' : 'Search photos, people, places'} />
        <SegmentedControl value={scope} onChange={onScope} style={{ alignSelf: 'flex-start' }}
          items={narrow
            ? [{ value: 'all', label: 'All' }, { value: 'fav', label: 'Fav' }]
            : [{ value: 'all', label: 'All photos' }, { value: 'fav', label: 'Favourites' }, { value: 'cloud', label: 'Cloud' }]} />
      </GlassPanel>

      <div className="lm-scroll" style={{ flex: 1, minHeight: 0, padding: narrow ? '10px 10px 96px' : '12px 14px 104px' }}>
        <div style={{ font: 'var(--type-label-sm)', color: 'var(--text-muted)', margin: '2px 0 8px' }}>July 2026</div>
        <div className="lm-photogrid" style={{ '--tile-min': narrow ? '84px' : '104px', gap: 'var(--grid-gap-tight)' }}>
          {photos.map(p => (
            <PhotoTile key={p.id} src={p.src} alt={p.place} selectable selected={!!selection[p.id]}
              onToggleSelect={() => onSelect(p.id)} onOpen={() => onOpen(p.id)}
              favorite={p.favorite} duration={p.video ? p.duration : undefined}
              badges={p.raw ? ['RAW'] : []} />
          ))}
        </div>
      </div>

      {sel ? (
        <GlassPanel level="strong" padding="none" radius="var(--radius-pill)"
          style={{ position: 'absolute', left: 12, right: 12, bottom: 84, display: 'flex', alignItems: 'center',
            gap: 2, padding: '6px 8px 6px 14px', zIndex: 6 }}>
          <span style={{ font: 'var(--type-label-sm)' }}>{sel}</span>
          <span style={{ flex: 1 }} />
          <IconButton icon="star" label="Favourite" size="lg" />
          <IconButton icon="share-2" label="Share" size="lg" />
          <IconButton icon="folder-plus" label="Add to album" size="lg" />
          <IconButton icon="trash-2" label="Delete" size="lg" />
        </GlassPanel>
      ) : null}
    </>
  );
}

function MobileAlbums({ albums, narrow }) {
  return (
    <>
      <GlassPanel level="strong" padding="none" radius="0"
        style={{ flex: 'none', borderLeft: 0, borderRight: 0, borderTop: 0, padding: '8px 14px 12px',
          display: 'flex', alignItems: 'center', gap: 8, boxShadow: 'none' }}>
        <span style={{ font: 'var(--type-title-md)', letterSpacing: 'var(--tracking-title)' }}>Albums</span>
        <span style={{ flex: 1 }} />
        <IconButton icon="plus" label="New album" size="lg" />
      </GlassPanel>
      <div className="lm-scroll" style={{ flex: 1, minHeight: 0, padding: '12px 14px 104px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '1fr 1fr', gap: 14 }}>
          {albums.map(a => <AlbumCard key={a.title} cover={a.cover} title={a.title} count={a.count} chip={a.chip || undefined} layout="overlay" />)}
        </div>
      </div>
    </>
  );
}

function MobileSources({ narrow }) {
  const [auto, setAuto] = useState(true);
  const [mobile, setMobile] = useState(false);
  return (
    <>
      <GlassPanel level="strong" padding="none" radius="0"
        style={{ flex: 'none', borderLeft: 0, borderRight: 0, borderTop: 0, padding: '8px 14px 12px',
          display: 'flex', alignItems: 'center', gap: 8, boxShadow: 'none' }}>
        <span style={{ font: 'var(--type-title-md)', letterSpacing: 'var(--tracking-title)' }}>Sources</span>
        <span style={{ flex: 1 }} />
        <IconButton icon="refresh-cw" label="Sync all" size="lg" />
      </GlassPanel>
      <div className="lm-scroll" style={{ flex: 1, minHeight: 0, padding: '12px 14px 104px',
        display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ProgressBar label="Backing up to OneDrive" valueLabel="18 of 42" value={43} tone="var(--provider-onedrive)" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <CloudSourceRow provider="device" name="This device" meta={narrow ? '8 214 photos' : '8 214 photos · 3 folders'} status="connected" statusLabel="Indexed" />
          <CloudSourceRow provider="onedrive" name="OneDrive" meta={narrow ? '12 480 photos' : 'ana@outlook.com · 12 480 photos'} status="connected" />
          <CloudSourceRow provider="gdrive" name="Google Drive" meta="Uploading 18 of 42" status="syncing" />
          <CloudSourceRow provider="dropbox" name="Dropbox" meta="Last synced 6 days ago" status="error"
            action={<Button variant="soft" size="sm">Fix</Button>} />
          <CloudSourceRow provider="icloud" name="iCloud Photos" status="off"
            action={<Button variant="secondary" size="sm" icon="plus">Add</Button>} />
        </div>
        <GlassPanel level="flat" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <StorageMeter label="OneDrive" total={1024} showLegend={!narrow}
            segments={[{ label: 'Photos', value: 412, color: 'var(--provider-onedrive)' },
              { label: 'Videos', value: 180, color: 'var(--azure-300)' }]} />
          <Switch label="Back up automatically" checked={auto} onChange={() => setAuto(!auto)} />
          <Switch label="Use mobile data" description="Uses your data plan off Wi-Fi" checked={mobile} onChange={() => setMobile(!mobile)} />
        </GlassPanel>
      </div>
    </>
  );
}
Object.assign(window, { Device, StatusBar, MobileLibrary, MobileAlbums, MobileSources });
