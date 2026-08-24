import React from 'react';
import { Icon } from './Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function IconButton({
  icon, label, size = 'md', variant = 'ghost', round = false,
  active = false, disabled = false, className = '', style, ...rest
}) {
  const glyph = size === 'lg' ? 20 : size === 'sm' ? 14 : 17;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      disabled={disabled}
      className={cx('lm-iconbtn', size !== 'md' && 'lm-iconbtn--' + size,
        variant !== 'ghost' && 'lm-iconbtn--' + variant,
        round && 'lm-iconbtn--round', active && 'is-active', disabled && 'is-disabled', className)}
      style={style}
      {...rest}
    >
      <Icon name={icon} size={glyph} />
    </button>
  );
}
