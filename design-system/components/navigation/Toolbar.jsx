import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

export function Toolbar({
  children, variant = 'strong', flush = false, title, className = '', style, ...rest
}) {
  return (
    <div className={cx('lm-glass', variant !== 'default' && 'lm-glass--' + variant,
      'lm-toolbar', flush && 'lm-toolbar--flush', className)} style={style} {...rest}>
      {title ? <span className="lm-toolbar__title">{title}</span> : null}
      {children}
    </div>
  );
}

Toolbar.Group = function ToolbarGroup({ children, className = '', ...rest }) {
  return <div className={cx('lm-toolbar__group', className)} {...rest}>{children}</div>;
};
Toolbar.Spacer = function ToolbarSpacer() { return <div className="lm-toolbar__spacer" />; };
Toolbar.Divider = function ToolbarDivider() { return <div className="lm-toolbar__divider" />; };
