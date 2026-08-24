import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Select({
  label, hint, options = [], size = 'md', glass = false, icon,
  disabled = false, id, className = '', style, ...rest
}) {
  const fid = id || (label ? 'lm-sel-' + label.replace(/\s+/g, '-').toLowerCase() : undefined);
  return (
    <div className={cx('lm-field', className)} style={style}>
      {label ? <label className="lm-field__label" htmlFor={fid}>{label}</label> : null}
      <div className={cx('lm-inputwrap', size === 'lg' && 'lm-inputwrap--lg',
        glass && 'lm-inputwrap--glass', disabled && 'is-disabled')}>
        {icon ? <Icon name={icon} size={16} /> : null}
        <select id={fid} className="lm-select" disabled={disabled} {...rest}>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <Icon name="chevron-down" size={15} />
      </div>
      {hint ? <span className="lm-field__hint">{hint}</span> : null}
    </div>
  );
}
