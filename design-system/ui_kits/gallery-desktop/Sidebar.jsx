const { NavItem, StorageMeter, ProgressBar, Icon, IconButton, GlassPanel } = window.LuminaDesignSystem_f3b91c;

function Sidebar({ route, onRoute, collapsed, photoCount }) {
  const item = (key, icon, label, count) => (
    <NavItem key={key} icon={icon} label={label} count={collapsed ? undefined : count}
      collapsed={collapsed} active={route === key} onClick={() => onRoute(key)} />
  );
  return (
    <GlassPanel level="strong" padding="none"
      style={{ width: collapsed ? 'var(--sidebar-w-collapsed)' : 'var(--sidebar-w)', flex: 'none',
        display: 'flex', flexDirection: 'column', gap: 2, padding: 8, borderRadius: 0,
        borderTop: 0, borderBottom: 0, borderLeft: 0, boxShadow: 'none' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {item('library', 'images', 'All photos', photoCount.toLocaleString('en-GB').replace(/,/g, ' '))}
        {item('favourites', 'star', 'Favourites', 318)}
        {item('albums', 'folder', 'Albums', 24)}
        {item('people', 'users', 'People', 12)}
      </div>
      {collapsed ? null : <div className="lm-overline" style={{ padding: '14px 8px 4px' }}>Sources</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {item('sources', 'cloud', 'OneDrive', '12 480')}
        <NavItem icon="hard-drive" label="Google Drive" count={collapsed ? undefined : '3 906'} collapsed={collapsed} onClick={() => onRoute('sources')} />
        <NavItem icon="smartphone" label="This device" count={collapsed ? undefined : '8 214'} collapsed={collapsed} onClick={() => onRoute('sources')} />
        {collapsed ? null : <NavItem icon="plus" label="Add a source" onClick={() => onRoute('sources')} style={{ color: 'var(--text-accent)' }} />}
      </div>
      <div style={{ flex: 1 }} />
      {collapsed ? (
        <NavItem icon="settings" label="Settings" collapsed onClick={() => onRoute('sources')} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '12px 8px 6px',
          borderTop: '1px solid var(--stroke-hairline)' }}>
          <ProgressBar label="Backing up to OneDrive" valueLabel="18 of 42" value={43} tone="var(--provider-onedrive)" />
          <StorageMeter label="OneDrive" total={1024} showLegend={false}
            segments={[{ label: 'Photos', value: 412, color: 'var(--provider-onedrive)' },
              { label: 'Videos', value: 180, color: 'var(--azure-300)' }]} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 26, height: 26, borderRadius: 'var(--radius-pill)', background: 'var(--azure-100)',
              display: 'grid', placeItems: 'center', color: 'var(--text-accent)', font: 'var(--type-label-sm)' }}>A</span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <span style={{ font: 'var(--type-label-sm)' }}>Ana Ferreira</span>
              <span style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>ana@outlook.com</span>
            </span>
            <IconButton icon="settings" label="Settings" size="sm" onClick={() => onRoute('sources')} />
          </div>
        </div>
      )}
    </GlassPanel>
  );
}
Object.assign(window, { Sidebar });
