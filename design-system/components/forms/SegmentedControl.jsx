import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function SegmentedControl({
  items = [], value, onChange, glass = false, pill = false, iconOnly = false,
  className = '', style, ...rest
}) {
  return (
    <div className={cx('lm-seg', glass && 'lm-seg--glass', pill && 'lm-seg--pill', className)}
      role="tablist" style={style} {...rest}>
      {items.map(it => (
        <button
          key={it.value}
          type="button"
          role="tab"
          aria-selected={it.value === value}
          aria-label={iconOnly ? it.label : undefined}
          title={iconOnly ? it.label : undefined}
          className={cx('lm-seg__item', it.value === value && 'is-active')}
          onClick={() => onChange && onChange(it.value)}
        >
          {it.icon ? <Icon name={it.icon} size={15} /> : null}
          {iconOnly ? null : <span>{it.label}</span>}
        </button>
      ))}
    </div>
  );
}
