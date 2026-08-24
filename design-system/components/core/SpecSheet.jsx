import React from 'react';

const cx = (...a) => a.filter(Boolean).join(' ');

/**
 * Museum-wall-label metadata: a vertical stack of label/value rows separated by full-width
 * --stroke-hairline rules. No background, no shadow, no radius — the content is separated by
 * the hairlines alone ("spec sheet, not card"). The editorial-theme counterpart to GlassPanel
 * metadata cards; equally legible in any theme (the ink hairline token adapts per scope).
 */
export function SpecSheet({
  rows, title,
  className = '', style = {}, ...rest
}) {
  return (
    <dl className={cx('lm-spec-sheet', className)} style={style} {...rest}>
      {title ? <div className="lm-spec-sheet__title">{title}</div> : null}
      {rows.map((row, i) => (
        // Rows are static data, never reordered — index keys are correct here.
        <div className="lm-spec-sheet__row" key={i}>
          <dt className="lm-spec-sheet__label">{row.label}</dt>
          <dd className="lm-spec-sheet__value">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
