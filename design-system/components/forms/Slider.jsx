import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Slider({
  label, value = 0, min = 0, max = 100, step = 1, onChange,
  unit = '', showValue = true, bipolar = false, onMedia = false,
  className = '', style, ...rest
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const accent = 'var(--accent)';
  const rest_ = 'var(--surface-sunken)';
  const zero = ((0 - min) / (max - min)) * 100;
  const track = bipolar
    ? 'linear-gradient(90deg,' + rest_ + ' 0 ' + Math.min(zero, pct) + '%,' + accent + ' ' + Math.min(zero, pct) + '% ' + Math.max(zero, pct) + '%,' + rest_ + ' ' + Math.max(zero, pct) + '% 100%)'
    : 'linear-gradient(90deg,' + accent + ' 0 ' + pct + '%,' + rest_ + ' ' + pct + '% 100%)';
  const display = (value > 0 && bipolar ? '+' : '') + value + unit;
  return (
    <div className={cx('lm-slider', onMedia && 'lm-slider--onMedia', className)} style={style}>
      {label || showValue ? (
        <div className="lm-slider__head">
          {label ? <span className="lm-slider__label">{label}</span> : <span />}
          {showValue ? <span className="lm-slider__value">{display}</span> : null}
        </div>
      ) : null}
      <input
        className="lm-slider__input"
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={onChange}
        aria-label={label}
        style={{ '--track': track }}
        {...rest}
      />
    </div>
  );
}
