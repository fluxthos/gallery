import React from 'react';
import { Icon } from '../core/Icon.jsx';
import { Badge } from '../core/Badge.jsx';
import { Checkbox } from '../forms/Checkbox.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function PhotoTile({
  src, alt = '', ratio = 'square', selected = false, selectable = false,
  onToggleSelect, onOpen, favorite = false, badges = [], meta, duration,
  className = '', style, ...rest
}) {
  return (
    <div
      className={cx('lm-tile', ratio !== 'square' && 'lm-tile--' + ratio, selected && 'is-selected', className)}
      role="button"
      tabIndex={0}
      aria-label={alt || 'Photo'}
      onClick={onOpen}
      onKeyDown={e => { if (e.key === 'Enter' && onOpen) onOpen(e); }}
      style={style}
      {...rest}
    >
      {src
        ? <img className="lm-tile__img" src={src} alt={alt} loading="lazy" />
        : <div className="lm-tile__img" style={{ background: 'var(--checker)' }} />}
      <span className="lm-tile__scrim" />
      {selectable ? (
        <span className="lm-tile__corner" style={selected ? { opacity: 1 } : undefined}
          onClick={e => { e.stopPropagation(); if (onToggleSelect) onToggleSelect(e); }}>
          <Checkbox round onMedia checked={selected} onChange={() => {}} />
        </span>
      ) : null}
      {badges.length || duration || favorite ? (
        <span className="lm-tile__badges">
          {duration ? <Badge tone="onMedia" pill>{duration}</Badge> : null}
          {badges.map(b => <Badge key={b} tone="onMedia" pill>{b}</Badge>)}
          {favorite ? <Icon name="star" size={16} title="Favourite" style={{ color: '#fff', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.5))' }} /> : null}
        </span>
      ) : null}
      {meta ? <span className="lm-tile__meta">{meta}</span> : null}
    </div>
  );
}
