import React from 'react';
import { Icon } from './Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Badge({
  children, tone = 'neutral', variant = 'label', icon, pill = false, pulse = false,
  className = '', style, ...rest
}) {
  const cls = cx('lm-badge', 'lm-badge--' + tone,
    variant !== 'label' && 'lm-badge--' + variant,
    pill && 'lm-badge--pill',
    pulse && 'lm-badge--pulse', className);
  if (variant === 'dot') return <span className={cls} style={style} {...rest} />;
  return (
    <span className={cls} style={style} {...rest}>
      {icon ? <Icon name={icon} size={12} /> : null}
      {children}
    </span>
  );
}
