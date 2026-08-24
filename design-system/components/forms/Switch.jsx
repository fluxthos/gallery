import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Switch({ checked = false, onChange, label, description, disabled = false, className = '', style, ...rest }) {
  return (
    <label className={cx('lm-switch', checked && 'is-on', disabled && 'is-disabled', className)}
      style={{ ...(description ? { alignItems: 'flex-start' } : null), ...style }}>
      <input type="checkbox" role="switch" checked={checked} onChange={onChange} disabled={disabled} {...rest} />
      <span className="lm-switch__track" style={description ? { marginTop: 2 } : undefined}>
        <span className="lm-switch__knob" />
      </span>
      {label || description ? (
        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {label ? <span>{label}</span> : null}
          {description ? <span style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>{description}</span> : null}
        </span>
      ) : null}
    </label>
  );
}
