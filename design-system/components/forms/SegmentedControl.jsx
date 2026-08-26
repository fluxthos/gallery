import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function SegmentedControl({
  items = [], value, onChange, glass = false, pill = false, iconOnly = false,
  ariaLabel, describedBy,
  className = '', style, ...rest
}) {
  // Radiogroup semantics (settings-screen a11y checklist / ux-design §9; the approved mockup
  // markup uses the same): mutually exclusive options where arrow keys move BOTH focus and
  // selection — the standard radio pattern, unlike tabs where arrows move focus alone.
  const activeIndex = Math.max(0, items.findIndex((it) => it.value === value));

  function handleKeyDown(event) {
    const count = items.length;
    if (count < 2) return;
    let nextIndex = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (activeIndex + 1) % count;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (activeIndex - 1 + count) % count;
    if (nextIndex === null) return;
    event.preventDefault();
    const next = items[nextIndex];
    if (!next || next.value === value) return;
    if (onChange) onChange(next.value);
    // Focus follows selection (roving tabindex makes every option reachable by Tab as one stop).
    const buttons = event.currentTarget.querySelectorAll('button');
    buttons[nextIndex]?.focus();
  }

  return (
    <div className={cx('lm-seg', glass && 'lm-seg--glass', pill && 'lm-seg--pill', className)}
      role="radiogroup" aria-label={ariaLabel} aria-describedby={describedBy}
      onKeyDown={handleKeyDown} style={style} {...rest}>
      {items.map((it, index) => (
        <button
          key={it.value}
          type="button"
          role="radio"
          aria-checked={it.value === value}
          tabIndex={index === activeIndex ? 0 : -1}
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
