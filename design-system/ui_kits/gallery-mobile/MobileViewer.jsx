const { IconButton, Button, Badge, GlassPanel, Slider, SegmentedControl, Icon } = window.LuminaDesignSystem_f3b91c;
const { useState } = React;

function MobileViewer({ photo, onClose, onStep, narrow }) {
  const [sheet, setSheet] = useState(null); /* null | 'info' | 'edit' */
  const [vals, setVals] = useState({ exposure: 14, contrast: 8, warmth: -6 });
  const set = (k, v) => setVals(s => ({ ...s, [k]: v }));
  const css = 'brightness(' + (1 + vals.exposure / 260) + ') contrast(' + (1 + vals.contrast / 200) + ')';
  return (
    <div data-theme="dark" style={{ position: 'absolute', inset: 0, background: 'var(--surface-media)',
      display: 'flex', flexDirection: 'column', zIndex: 20 }}>
      <StatusBar dark />
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px 8px' }}>
        <IconButton icon="chevron-left" label="Back" variant="onMedia" size="lg" onClick={onClose} />
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
          <span style={{ font: 'var(--type-label-md)', color: 'var(--text-on-media)' }}>{photo.date}</span>
          <span style={{ font: 'var(--type-caption)', color: 'var(--text-on-media-muted)' }}>{photo.place}</span>
        </span>
        {narrow ? null : <Badge tone="onMedia" pill>{photo.raw ? 'RAW' : 'HEIC'}</Badge>}
        <IconButton icon="more-vertical" label="More" variant="onMedia" size="lg" />
      </div>

      <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'grid', placeItems: 'center', padding: 8 }}>
        <img src={photo.src} alt="" style={{ maxWidth: '100%', maxHeight: '100%', filter: sheet === 'edit' ? css : 'none' }} />
        {sheet ? null : (
          <>
            <IconButton icon="chevron-left" label="Previous" variant="onMedia" size="lg" round
              onClick={() => onStep(-1)} style={{ position: 'absolute', left: 8, top: '50%', marginTop: -22 }} />
            <IconButton icon="chevron-right" label="Next" variant="onMedia" size="lg" round
              onClick={() => onStep(1)} style={{ position: 'absolute', right: 8, top: '50%', marginTop: -22 }} />
          </>
        )}
      </div>

      {sheet === 'info' ? (
        <GlassPanel level="strong" padding="none" radius="var(--radius-sheet)"
          style={{ position: 'absolute', left: 8, right: 8, bottom: 8, padding: 16, zIndex: 8,
            display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ font: 'var(--type-title-sm)', flex: 1 }}>Photo info</span>
            <IconButton icon="x" label="Close info" onClick={() => setSheet(null)} />
          </div>
          {[['Camera', photo.exif.camera], ['Lens', photo.exif.lens], ['Aperture', photo.exif.aperture],
            ['Shutter', photo.exif.shutter], ['ISO', photo.exif.iso], ['Size', photo.exif.size + ' · ' + photo.exif.dim]].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ font: 'var(--type-body-sm)', color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ font: 'var(--type-mono-sm)' }}>{v}</span>
            </div>
          ))}
        </GlassPanel>
      ) : null}

      {sheet === 'edit' ? (
        <GlassPanel level="strong" padding="none" radius="var(--radius-sheet)"
          style={{ position: 'absolute', left: 8, right: 8, bottom: 8, padding: 16, zIndex: 8,
            display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SegmentedControl value="adjust" onChange={() => {}} items={[{ value: 'adjust', label: 'Adjust' }, { value: 'filters', label: 'Filters' }, { value: 'crop', label: 'Crop' }]} />
            <span style={{ flex: 1 }} />
            <Button variant="primary" size="sm" icon="check" onClick={() => setSheet(null)}>Save</Button>
          </div>
          <Slider label="Exposure" bipolar min={-100} max={100} value={vals.exposure} onChange={e => set('exposure', +e.target.value)} />
          <Slider label="Contrast" bipolar min={-100} max={100} value={vals.contrast} onChange={e => set('contrast', +e.target.value)} />
          <Slider label="Warmth" bipolar min={-100} max={100} value={vals.warmth} onChange={e => set('warmth', +e.target.value)} />
        </GlassPanel>
      ) : null}

      {sheet ? null : (
        <GlassPanel level="dim" padding="none" radius="var(--radius-pill)"
          style={{ position: 'absolute', left: 12, right: 12, bottom: 14, display: 'flex',
            justifyContent: 'space-around', padding: 6, zIndex: 6 }}>
          <IconButton icon="share-2" label="Share" variant="onMedia" size="lg" />
          <IconButton icon="star" label="Favourite" variant="onMedia" size="lg" active={photo.favorite} />
          <IconButton icon="sliders-horizontal" label="Edit" variant="onMedia" size="lg" onClick={() => setSheet('edit')} />
          <IconButton icon="info" label="Info" variant="onMedia" size="lg" onClick={() => setSheet('info')} />
          <IconButton icon="trash-2" label="Delete" variant="onMedia" size="lg" />
        </GlassPanel>
      )}
    </div>
  );
}
Object.assign(window, { MobileViewer });
