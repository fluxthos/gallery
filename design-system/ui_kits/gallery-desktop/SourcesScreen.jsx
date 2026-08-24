const { Toolbar, IconButton, Button, CloudSourceRow, StorageMeter, Switch, Select, GlassPanel, Icon, Badge } = window.LuminaDesignSystem_f3b91c;
const { useState } = React;

function SourcesScreen({ onToggleSidebar, onConnect }) {
  const [auto, setAuto] = useState(true);
  const [mobile, setMobile] = useState(false);
  const [faces, setFaces] = useState(true);
  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <Toolbar flush>
        <Toolbar.Group><IconButton icon="panel-left" label="Toggle sidebar" onClick={onToggleSidebar} /></Toolbar.Group>
        <span className="lm-toolbar__title">Sources</span>
        <Toolbar.Spacer />
        <Button variant="secondary" icon="refresh-cw">Sync all</Button>
      </Toolbar>
      <div className="lm-scroll" style={{ flex: 1, padding: 'var(--space-5) var(--gutter-desktop) 48px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 24, maxWidth: 1180 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section>
              <div className="lm-sectionhead"><span className="lm-sectionhead__title">Connected</span>
                <span className="lm-sectionhead__meta">4 sources · 24 680 photos</span></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <CloudSourceRow provider="device" name="This device" meta="8 214 photos · 3 folders watched"
                  status="connected" statusLabel="Indexed" action={<IconButton icon="more-horizontal" label="Source options" />} />
                <CloudSourceRow provider="onedrive" name="OneDrive" meta="ana@outlook.com · 12 480 photos"
                  status="connected" action={<IconButton icon="more-horizontal" label="Source options" />} />
                <CloudSourceRow provider="gdrive" name="Google Drive" meta="Uploading 18 of 42 · 3 906 photos"
                  status="syncing" action={<IconButton icon="pause" label="Pause sync" />} />
                <CloudSourceRow provider="dropbox" name="Dropbox" meta="Last synced 6 days ago"
                  status="error" action={<Button variant="soft" size="sm">Reconnect</Button>} />
              </div>
            </section>
            <section>
              <div className="lm-sectionhead"><span className="lm-sectionhead__title">Add a source</span></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <CloudSourceRow provider="icloud" name="iCloud Photos" meta="Sign in with your Apple account"
                  status="off" action={<Button variant="secondary" size="sm" icon="plus" onClick={onConnect}>Connect</Button>} />
                <CloudSourceRow provider="device" name="Add a local folder" meta="Watch any folder on this computer"
                  action={<Button variant="secondary" size="sm" icon="folder" onClick={onConnect}>Choose folder</Button>} />
              </div>
            </section>
            <section>
              <div className="lm-sectionhead"><span className="lm-sectionhead__title">Backup</span></div>
              <GlassPanel level="flat" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <Switch label="Back up new photos automatically" description="Photos are uploaded to OneDrive as soon as they are added" checked={auto} onChange={() => setAuto(!auto)} />
                <Switch label="Back up over mobile data" description="Uses your data plan when Wi-Fi is unavailable" checked={mobile} onChange={() => setMobile(!mobile)} />
                <Switch label="Group photos by person" description="Faces are matched on this device only" checked={faces} onChange={() => setFaces(!faces)} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <Select label="Upload quality" options={[{ value: 'orig', label: 'Original files' }, { value: 'hq', label: 'High quality (saves space)' }]} />
                  <Select label="Delete behaviour" options={[{ value: 'bin', label: 'Move to Recently deleted' }, { value: 'now', label: 'Delete everywhere' }]} />
                </div>
              </GlassPanel>
            </section>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <GlassPanel level="flat" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <StorageMeter label="OneDrive" total={1024}
                segments={[{ label: 'Photos', value: 412, color: 'var(--provider-onedrive)' },
                  { label: 'Videos', value: 180, color: 'var(--azure-300)' },
                  { label: 'Other', value: 64, color: 'var(--gray-300)' }]} />
              <StorageMeter label="Google Drive" total={200}
                segments={[{ label: 'Photos', value: 86, color: 'var(--provider-gdrive)' },
                  { label: 'Other', value: 32, color: 'var(--gray-300)' }]} />
              <StorageMeter label="This device" total={256}
                segments={[{ label: 'Photos', value: 98, color: 'var(--provider-device)' },
                  { label: 'Cache', value: 22, color: 'var(--gray-300)' }]} />
            </GlassPanel>
            <GlassPanel level="flat" style={{ display: 'flex', gap: 12 }}>
              <span style={{ width: 32, height: 32, flex: 'none', borderRadius: 'var(--radius-md)',
                background: 'var(--accent-soft)', color: 'var(--text-accent)', display: 'grid', placeItems: 'center' }}>
                <Icon name="shield-check" size={17} />
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ font: 'var(--type-label-md)' }}>Your originals stay yours</span>
                <span style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
                  Lumina reads from each source and never deletes a file you did not ask it to.
                </span>
                <Badge tone="success" icon="lock">Local-first indexing</Badge>
              </div>
            </GlassPanel>
          </div>
        </div>
      </div>
    </div>
  );
}
Object.assign(window, { SourcesScreen });
