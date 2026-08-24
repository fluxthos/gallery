import React from 'react';
import { Icon } from '../core/Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');
const ICONS = { info: 'info', success: 'check', warning: 'triangle-alert', danger: 'cloud-off' };

export function Toast({
  tone = 'info', title, description, icon, action, onDismiss, className = '', style, ...rest
}) {
  return (
    <div role="status" className={cx('lm-glass', 'lm-glass--strong', 'lm-toast', 'lm-toast--' + tone, className)}
      style={style} {...rest}>
      <span className="lm-toast__icon"><Icon name={icon || ICONS[tone]} size={14} /></span>
      <span className="lm-toast__body">
        <span className="lm-toast__title">{title}</span>
        {description ? <span className="lm-toast__desc">{description}</span> : null}
      </span>
      {action}
      {onDismiss ? (
        <button type="button" className="lm-iconbtn lm-iconbtn--sm" aria-label="Dismiss" onClick={onDismiss}>
          <Icon name="x" size={14} />
        </button>
      ) : null}
    </div>
  );
}
