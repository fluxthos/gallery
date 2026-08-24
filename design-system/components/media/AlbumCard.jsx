import React from 'react';
import { Badge } from '../core/Badge.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

export function AlbumCard({
  cover, title, count, subtitle, layout = 'below', chip, onClick,
  className = '', style, ...rest
}) {
  const sub = subtitle || (count != null ? count + (count === 1 ? ' item' : ' items') : null);
  const body = (
    <span className="lm-album__body">
      <span className="lm-album__title">{title}</span>
      {sub ? <span className="lm-album__sub">{sub}</span> : null}
    </span>
  );
  return (
    <div className={cx('lm-album', layout === 'overlay' && 'lm-album--overlay', className)}
      role="button" tabIndex={0} onClick={onClick} style={style} {...rest}>
      <span className="lm-album__stack">
        {cover
          ? <img className="lm-album__img" src={cover} alt="" loading="lazy" />
          : <span className="lm-album__img" style={{ display: 'block', background: 'var(--checker)' }} />}
        {chip ? <span className="lm-album__chip"><Badge tone="onMedia" pill>{chip}</Badge></span> : null}
        {layout === 'overlay' ? body : null}
      </span>
      {layout === 'below' ? body : null}
    </div>
  );
}
