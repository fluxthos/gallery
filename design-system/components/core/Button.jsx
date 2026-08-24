import React from 'react';
import { Icon } from './Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Button({
  children, variant = 'secondary', size = 'md', icon, iconEnd,
  pill = false, block = false, disabled = false, href, className = '', style, ...rest
}) {
  const cls = cx(
    'lm-btn', 'lm-btn--' + variant,
    size !== 'md' && 'lm-btn--' + size,
    pill && 'lm-btn--pill', block && 'lm-btn--block',
    disabled && 'is-disabled', className
  );
  const glyph = size === 'lg' ? 18 : size === 'sm' ? 14 : 16;
  const inner = (
    <>
      {icon ? <Icon name={icon} size={glyph} /> : null}
      {children ? <span>{children}</span> : null}
      {iconEnd ? <Icon name={iconEnd} size={glyph} /> : null}
    </>
  );
  if (href) return <a className={cls} href={href} style={style} {...rest}>{inner}</a>;
  return <button type="button" className={cls} disabled={disabled} style={style} {...rest}>{inner}</button>;
}
