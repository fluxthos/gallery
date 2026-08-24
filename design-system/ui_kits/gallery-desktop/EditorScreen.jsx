const { Toolbar, IconButton, Button, Slider, SegmentedControl, GlassPanel, Icon } = window.LuminaDesignSystem_f3b91c;
const { useState } = React;

const ADJUST = [
  ['Exposure', 'exposure'], ['Contrast', 'contrast'], ['Highlights', 'highlights'],
  ['Shadows', 'shadows'], ['Saturation', 'saturation'], ['Warmth', 'warmth'], ['Sharpness', 'sharpness']
];
const FILTERS = ['Original', 'Lumen', 'Vivid', 'Faded', 'Mono', 'Portra'];

function EditorScreen({ photo, onClose, onDone }) {
  const [tool, setTool] = useState('adjust');
  const [vals, setVals] = useState({ exposure: 18, contrast: 6, highlights: -12, shadows: 24, saturation: 0, warmth: -8, sharpness: 10 });
  const [filter, setFilter] = useState('Lumen');
  const set = (k, v) => setVals(s => ({ ...s, [k]: v }));
  const css = 'brightness(' + (1 + vals.exposure / 260) + ') contrast(' + (1 + vals.contrast / 200)
    + ') saturate(' + (1 + vals.saturation / 160) + ') sepia(' + Math.max(0, vals.warmth) / 400 + ')';
  return (
    <div data-theme="dark" style={{ position: 'absolute', inset: 0, background: 'var(--surface-media)',
      display: 'flex', flexDirection: 'column', zIndex: 25 }}>
      <Toolbar variant="dim" flush style={{ background: 'var(--glass-dim)' }}>
        <Toolbar.Group><IconButton icon="x" label="Discard changes" variant="onMedia" onClick={onClose} /></Toolbar.Group>
        <span className="lm-toolbar__title" style={{ color: 'var(--text-on-media)' }}>Editing · {photo.date}</span>
        <Toolbar.Spacer />
        <IconButton icon="undo-2" label="Undo" variant="onMedia" />
        <IconButton icon="redo-2" label="Redo" variant="onMedia" />
        <Toolbar.Divider />
        <Button variant="onMedia" onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon="check" onClick={onDone}>Save a copy</Button>
      </Toolbar>

      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <div style={{ width: 56, flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center',
          gap: 4, padding: '12px 0', background: 'var(--glass-dim)', borderRight: '1px solid var(--stroke-on-media)' }}>
          {[['sliders-horizontal', 'adjust', 'Adjust'], ['wand-sparkles', 'filters', 'Filters'], ['crop', 'crop', 'Crop'],
            ['sun', 'light', 'Light'], ['palette', 'colour', 'Colour'], ['eraser', 'retouch', 'Retouch']].map(([ic, k, l]) => (
            <IconButton key={k} icon={ic} label={l} variant="onMedia" active={tool === k} onClick={() => setTool(k)} />
          ))}
        </div>

        <div style={{ flex: 1, minWidth: 0, display: 'grid', placeItems: 'center', padding: 32, position: 'relative' }}>
          <img src={photo.src} alt="" style={{ maxWidth: '100%', maxHeight: '100%', filter: css,
            borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-media)' }} />
          <GlassPanel level="dim" padding="none" radius="var(--radius-pill)"
            style={{ position: 'absolute', bottom: 18, display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px' }}>
            <Icon name="eye" size={14} style={{ color: 'var(--text-on-media-muted)' }} />
            <span style={{ font: 'var(--type-label-sm)', color: 'var(--text-on-media)' }}>Hold to compare with original</span>
          </GlassPanel>
        </div>

        <GlassPanel level="strong" padding="none"
          style={{ width: 320, flex: 'none', borderRadius: 0, borderTop: 0, borderBottom: 0, borderRight: 0,
            padding: 18, display: 'flex', flexDirection: 'column', gap: 16, overflow: 'auto' }}>
          <SegmentedControl value={tool === 'filters' ? 'filters' : 'adjust'} onChange={setTool}
            items={[{ value: 'adjust', label: 'Adjust' }, { value: 'filters', label: 'Filters' }]} style={{ width: '100%' }} />
          {tool === 'filters' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              {FILTERS.map(nm => (
                <button key={nm} onClick={() => setFilter(nm)} style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer' }}>
                  <img src={photo.src} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover',
                    borderRadius: 'var(--radius-sm)', outline: filter === nm ? '2px solid var(--accent)' : '1px solid var(--stroke)',
                    outlineOffset: 1, filter: nm === 'Mono' ? 'grayscale(1)' : nm === 'Vivid' ? 'saturate(1.5)' : nm === 'Faded' ? 'contrast(.85) saturate(.8)' : 'none' }} />
                  <span style={{ display: 'block', font: 'var(--type-label-sm)', color: filter === nm ? 'var(--text-accent)' : 'var(--text-secondary)', marginTop: 5 }}>{nm}</span>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {ADJUST.map(([label, key]) => (
                <Slider key={key} label={label} bipolar min={-100} max={100} value={vals[key]}
                  onChange={e => set(key, +e.target.value)} />
              ))}
            </div>
          )}
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="ghost" size="sm" icon="rotate-ccw" onClick={() => setVals({ exposure: 0, contrast: 0, highlights: 0, shadows: 0, saturation: 0, warmth: 0, sharpness: 0 })}>Reset all</Button>
            <div style={{ flex: 1 }} />
            <Button variant="secondary" size="sm" icon="copy">Copy edits</Button>
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
Object.assign(window, { EditorScreen });
