import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

/**
 * Curated "gallery wall" layout: children distributed round-robin into N column wrappers,
 * each column offset further down the page than the last — an asymmetric stagger where items
 * do not align into rows. A pure layout wrapper: children render unmodified, exactly as
 * passed, with no props injected. Implementation note (deliberate choice, see .prompt.md):
 * real column wrappers + translateY, not CSS multi-column — multicol rebalances content
 * between columns on every size change and breaks visual reading order for tall items.
 */
export function WallGrid({
  children, columns = 3, stagger = 'var(--space-8)',
  className = '', style = {}, ...rest
}) {
  const cols = Math.max(1, Math.floor(columns) || 1);
  const buckets = Array.from({ length: cols }, () => []);
  React.Children.forEach(children, (child, i) => {
    if (React.isValidElement(child) || child != null) buckets[i % cols].push(child);
  });
  return (
    <div className={cx('lm-wall-grid', className)} style={style} {...rest}>
      {buckets
        .filter((bucket) => bucket.length > 0)
        .map((bucket, i) => (
          <div
            className="lm-wall-grid__col"
            key={i}
            style={{ '--wall-offset': `calc(${i} * ${stagger})` }}
          >
            {bucket.map((child, j) => (
              <div className="lm-wall-grid__item" key={j}>{child}</div>
            ))}
          </div>
        ))}
    </div>
  );
}
