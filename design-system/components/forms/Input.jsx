import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Input({
  label, hint, error, icon, endSlot, size = 'md', glass = false, pill = false,
  disabled = false, id, className = '', style, ...rest
}) {
  const fid = id || (label ? 'lm-in-' + label.replace(/\s+/g, '-').toLowerCase() : undefined);
  return (
    <div className={cx('lm-field', className)} style={style}>
      {label ? <label className="lm-field__label" htmlFor={fid}>{label}</label> : null}
      <div className={cx('lm-inputwrap', size === 'lg' && 'lm-inputwrap--lg',
        glass && 'lm-inputwrap--glass', pill && 'lm-inputwrap--pill',
        error && 'is-invalid', disabled && 'is-disabled')}>
        {icon ? <Icon name={icon} size={16} /> : null}
        <input id={fid} className="lm-input" disabled={disabled} {...rest} />
        {endSlot}
      </div>
      {error ? <span className="lm-field__hint lm-field__hint--error">{error}</span>
        : hint ? <span className="lm-field__hint">{hint}</span> : null}
    </div>
  );
}
