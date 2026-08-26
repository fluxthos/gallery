import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function NavItem({
  icon, label, count, active = false, collapsed = false, indent = false,
  endSlot, onClick, className = '', style, ...rest
}) {
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={cx('lm-nav', collapsed && 'lm-nav--collapsed', indent && 'lm-nav--indent',
        active && 'is-active', className)}
      onClick={onClick}
      style={style}
      {...rest}
    >
      {icon ? <Icon name={icon} size={collapsed ? 20 : 17} /> : null}
      {collapsed ? null : <span className="lm-nav__label">{label}</span>}
      {!collapsed && count != null ? <span className="lm-nav__end">{count}</span> : null}
      {!collapsed ? endSlot : null}
    </button>
  );
}
