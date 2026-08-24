import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

export function StorageMeter({
  total = 100, used, segments = [], unit = ' GB', label = 'Storage', showLegend = true,
  className = '', style, ...rest
}) {
  const sum = segments.reduce((n, s) => n + s.value, 0);
  const consumed = used != null ? used : sum;
  const fmt = n => (Math.round(n * 10) / 10) + unit;
  return (
    <div className={cx('lm-meter', className)} style={style} {...rest}>
      <div className="lm-meter__head">
        <span>{label}</span>
        <span className="lm-meter__value">{fmt(consumed)} / {fmt(total)}</span>
      </div>
      <div className="lm-meter__track">
        {segments.map(s => (
          <span key={s.label} className="lm-meter__seg"
            style={{ width: (s.value / total) * 100 + '%', background: s.color || 'var(--accent)' }} />
        ))}
      </div>
      {showLegend && segments.length ? (
        <div className="lm-meter__legend">
          {segments.map(s => (
            <span key={s.label} className="lm-meter__key">
              <span className="lm-meter__swatch" style={{ background: s.color || 'var(--accent)' }} />
              {s.label} {fmt(s.value)}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
