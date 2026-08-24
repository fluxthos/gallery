import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function SearchField({
  value = '', onChange, onClear, placeholder = 'Search photos, people, places',
  glass = true, size = 'md', shortcut, className = '', style, ...rest
}) {
  return (
    <div className={cx('lm-inputwrap', 'lm-inputwrap--pill', size === 'lg' && 'lm-inputwrap--lg',
      glass && 'lm-inputwrap--glass', className)} style={style}>
      <Icon name="search" size={16} />
      <input
        className="lm-input"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        aria-label="Search"
        {...rest}
      />
      {value
        ? <button type="button" className="lm-iconbtn lm-iconbtn--sm" aria-label="Clear search" onClick={onClear}>
            <Icon name="x" size={14} />
          </button>
        : shortcut
          ? <span style={{ font: 'var(--type-mono-sm)', color: 'var(--text-faint)' }}>{shortcut}</span>
          : null}
    </div>
  );
}
