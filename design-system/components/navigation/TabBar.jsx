import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function TabBar({
  items = [], value, onChange, iconOnly = false, className = '', style, ...rest
}) {
  return (
    <nav className={cx('lm-glass', 'lm-glass--strong', 'lm-tabbar', iconOnly && 'lm-tabbar--iconOnly', className)}
      style={style} {...rest}>
      {items.map(it => (
        <button
          key={it.value}
          type="button"
          aria-current={it.value === value ? 'page' : undefined}
          aria-label={it.label}
          className={cx('lm-tabbar__item', it.value === value && 'is-active')}
          onClick={() => onChange && onChange(it.value)}
        >
          <Icon name={it.value === value && it.activeIcon ? it.activeIcon : it.icon} size={21} />
          <span className="lm-tabbar__label">{it.label}</span>
        </button>
      ))}
    </nav>
  );
}
