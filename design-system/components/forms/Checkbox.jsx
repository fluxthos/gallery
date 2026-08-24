import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Checkbox({
  checked = false, indeterminate = false, onChange, label, round = false,
  onMedia = false, disabled = false, className = '', style, ...rest
}) {
  return (
    <label className={cx('lm-check', round && 'lm-check--round', onMedia && 'lm-check--onMedia',
      checked && 'is-checked', indeterminate && !checked && 'is-indeterminate',
      disabled && 'is-disabled', className)} style={style}>
      <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} {...rest} />
      <span className="lm-check__box">
        <Icon name={indeterminate && !checked ? 'minus' : 'check'} size={13} />
      </span>
      {label ? <span>{label}</span> : null}
    </label>
  );
}
