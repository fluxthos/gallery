const { Toolbar, IconButton, Button, Badge, GlassPanel } = window.LuminaDesignSystem_f3b91c;

function ViewerScreen({ photo, photos, onClose, onEdit, onStep, info, onToggleInfo }) {
  const row = (k, v) => (
    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0',
      borderBottom: '1px solid var(--stroke-hairline)' }}>
      <span style={{ font: 'var(--type-body-sm)', color: 'var(--text-muted)' }}>{k}</span>
      <span style={{ font: 'var(--type-mono-sm)', color: 'var(--text-primary)' }}>{v}</span>
    </div>
  );
  return (
    <div data-theme="dark" style={{ position: 'absolute', inset: 0, background: 'var(--surface-media)',
      display: 'flex', flexDirection: 'column', zIndex: 20 }}>
      <Toolbar variant="dim" flush style={{ background: 'var(--glass-dim)' }}>
        <Toolbar.Group>
          <IconButton icon="arrow-left" label="Back to library" variant="onMedia" onClick={onClose} />
        </Toolbar.Group>
        <span className="lm-toolbar__title" style={{ color: 'var(--text-on-media)' }}>{photo.date}</span>
        <Badge tone="onMedia" pill>{photo.place}</Badge>
        {photo.raw ? <Badge tone="onMedia" pill>RAW</Badge> : null}
        <Toolbar.Spacer />
        <IconButton icon="star" label="Favourite" variant="onMedia" active={photo.favorite} />
        <IconButton icon="share-2" label="Share" variant="onMedia" />
        <IconButton icon="download" label="Download original" variant="onMedia" />
        <IconButton icon="info" label="Photo info" variant="onMedia" active={info} onClick={onToggleInfo} />
        <IconButton icon="trash-2" label="Delete" variant="onMedia" />
        <Toolbar.Divider />
        <Button variant="onMedia" icon="sliders-horizontal" onClick={onEdit}>Edit</Button>
      </Toolbar>

      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <div style={{ flex: 1, minWidth: 0, position: 'relative', display: 'grid', placeItems: 'center', padding: 28 }}>
          <img src={photo.src} alt={photo.place}
            style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-media)' }} />
          <IconButton icon="chevron-left" label="Previous photo" variant="onMedia" size="lg" round
            onClick={() => onStep(-1)} style={{ position: 'absolute', left: 20, top: '50%', marginTop: -22 }} />
          <IconButton icon="chevron-right" label="Next photo" variant="onMedia" size="lg" round
            onClick={() => onStep(1)} style={{ position: 'absolute', right: 20, top: '50%', marginTop: -22 }} />
          <GlassPanel level="dim" padding="none" radius="var(--radius-pill)"
            style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
              display: 'flex', alignItems: 'center', gap: 2, padding: 6 }}>
            <IconButton icon="zoom-out" label="Zoom out" variant="onMedia" size="sm" />
            <span style={{ font: 'var(--type-mono-sm)', color: 'var(--text-on-media)', padding: '0 6px' }}>100%</span>
            <IconButton icon="zoom-in" label="Zoom in" variant="onMedia" size="sm" />
            <IconButton icon="rotate-cw" label="Rotate" variant="onMedia" size="sm" />
            <IconButton icon="maximize" label="Full screen" variant="onMedia" size="sm" />
          </GlassPanel>
        </div>

        {info ? (
          <GlassPanel level="strong" padding="none"
            style={{ width: 'var(--inspector-w)', flex: 'none', borderRadius: 0, borderTop: 0, borderBottom: 0, borderRight: 0,
              padding: 20, overflow: 'auto' }}>
            <div style={{ font: 'var(--type-title-sm)', marginBottom: 4 }}>Photo info</div>
            <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 14 }}>
              {photo.exif.camera} · {photo.exif.dim}
            </div>
            {row('Lens', photo.exif.lens)}
            {row('Aperture', photo.exif.aperture)}
            {row('Shutter', photo.exif.shutter)}
            {row('ISO', photo.exif.iso)}
            {row('File size', photo.exif.size)}
            {row('Source', photo.source === 'onedrive' ? 'OneDrive' : photo.source === 'gdrive' ? 'Google Drive' : 'This device')}
            <div style={{ marginTop: 18, borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 120,
              background: 'var(--surface-sunken)', display: 'grid', placeItems: 'center',
              font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
              Map placeholder · {photo.place}
            </div>
          </GlassPanel>
        ) : null}
      </div>

      <div className="lm-scroll" style={{ flex: 'none', display: 'flex', gap: 4, padding: '10px 16px',
        background: 'var(--glass-dim)', backdropFilter: 'blur(var(--blur-md))', WebkitBackdropFilter: 'blur(var(--blur-md))',
        borderTop: '1px solid var(--stroke-on-media)' }}>
        {photos.slice(0, 26).map(p => (
          <img key={p.id} src={p.src} alt="" onClick={() => onStep(0, p.id)}
            style={{ width: 52, height: 52, flex: 'none', objectFit: 'cover', borderRadius: 'var(--radius-sm)',
              cursor: 'pointer', opacity: p.id === photo.id ? 1 : .55,
              outline: p.id === photo.id ? '2px solid var(--accent)' : 'none', outlineOffset: 1 }} />
        ))}
      </div>
    </div>
  );
}
Object.assign(window, { ViewerScreen });
