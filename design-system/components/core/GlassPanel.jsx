import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

export function GlassPanel({
  children, level = 'default', padding = 'default', radius, as = 'div',
  className = '', style = {}, ...rest
}) {
  const Tag = as;
  const flat = level === 'flat';
  return (
    <Tag
      className={cx(!flat && 'lm-glass', !flat && level !== 'default' && 'lm-glass--' + level,
        'lm-panel', flat && 'lm-panel--flat',
        padding === 'none' ? 'lm-panel--bare' : padding === 'tight' ? 'lm-panel--tight' : null,
        className)}
      style={radius ? { borderRadius: radius, ...style } : style}
      {...rest}
    >
      {children}
    </Tag>
  );
}
