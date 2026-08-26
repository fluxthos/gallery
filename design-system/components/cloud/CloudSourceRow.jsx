import React from 'react';
import { Icon } from '../core/Icon.jsx';
import { Badge } from '../core/Badge.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

const MARKS = {
  onedrive: { icon: 'cloud', color: 'var(--provider-onedrive)', label: 'OneDrive' },
  gdrive: { icon: 'hard-drive', color: 'var(--provider-gdrive)', label: 'Google Drive' },
  dropbox: { icon: 'box', color: 'var(--provider-dropbox)', label: 'Dropbox' },
  icloud: { icon: 'cloud', color: 'var(--provider-icloud)', label: 'iCloud Photos' },
  device: { icon: 'smartphone', color: 'var(--provider-device)', label: 'This device' }
};

const STATUS = {
  connected: { tone: 'success', icon: 'cloud-check', label: 'Synced' },
  syncing: { tone: 'accent', icon: 'refresh-cw', label: 'Syncing' },
  paused: { tone: 'neutral', icon: 'pause', label: 'Paused' },
  error: { tone: 'danger', icon: 'cloud-off', label: 'Needs attention' },
  off: { tone: 'neutral', icon: 'plus', label: 'Not connected' }
};

export function CloudSourceRow({
  provider = 'device', name, meta, status, statusLabel, statusIcon, action, glass = false,
  onClick, className = '', style, ...rest
}) {
  const mark = MARKS[provider] || MARKS.device;
  const st = status ? STATUS[status] : null;
  return (
    <div className={cx('lm-source', glass && 'lm-source--glass', className)}
      role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
      onClick={onClick} style={style} {...rest}>
      <span className="lm-source__mark" style={{ background: mark.color }}>
        <Icon name={mark.icon} size={18} />
      </span>
      <span className="lm-source__body">
        <span className="lm-source__name">{name || mark.label}</span>
        {meta ? <span className="lm-source__meta">{meta}</span> : null}
      </span>
      <span className="lm-source__end">
        {st ? <Badge tone={st.tone} icon={statusIcon || st.icon}>{statusLabel || st.label}</Badge> : null}
        {action}
      </span>
    </div>
  );
}
