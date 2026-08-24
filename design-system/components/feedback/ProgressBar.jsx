import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

export function ProgressBar({
  value = 0, label, valueLabel, indeterminate = false, tone, className = '', style, ...rest
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cx('lm-progress', indeterminate && 'lm-progress--indeterminate', className)}
      style={style} {...rest}>
      {label || valueLabel ? (
        <div className="lm-progress__head">
          <span>{label}</span>
          {valueLabel ? <span style={{ font: 'var(--type-mono-sm)', color: 'var(--text-primary)' }}>{valueLabel}</span> : null}
        </div>
      ) : null}
      <div className="lm-progress__track" role="progressbar"
        aria-valuenow={indeterminate ? undefined : pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="lm-progress__fill"
          style={{ width: indeterminate ? undefined : pct + '%', background: tone }} />
      </div>
    </div>
  );
}
