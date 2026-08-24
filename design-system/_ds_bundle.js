/* @ds-bundle: {"format":4,"namespace":"LuminaDesignSystem_f3b91c","components":[{"name":"CloudSourceRow","sourcePath":"components/cloud/CloudSourceRow.jsx"},{"name":"StorageMeter","sourcePath":"components/cloud/StorageMeter.jsx"},{"name":"Badge","sourcePath":"components/core/Badge.jsx"},{"name":"Button","sourcePath":"components/core/Button.jsx"},{"name":"GlassPanel","sourcePath":"components/core/GlassPanel.jsx"},{"name":"Icon","sourcePath":"components/core/Icon.jsx"},{"name":"IconButton","sourcePath":"components/core/IconButton.jsx"},{"name":"ProgressBar","sourcePath":"components/feedback/ProgressBar.jsx"},{"name":"Toast","sourcePath":"components/feedback/Toast.jsx"},{"name":"Checkbox","sourcePath":"components/forms/Checkbox.jsx"},{"name":"Input","sourcePath":"components/forms/Input.jsx"},{"name":"SearchField","sourcePath":"components/forms/SearchField.jsx"},{"name":"SegmentedControl","sourcePath":"components/forms/SegmentedControl.jsx"},{"name":"Select","sourcePath":"components/forms/Select.jsx"},{"name":"Slider","sourcePath":"components/forms/Slider.jsx"},{"name":"Switch","sourcePath":"components/forms/Switch.jsx"},{"name":"AlbumCard","sourcePath":"components/media/AlbumCard.jsx"},{"name":"PhotoTile","sourcePath":"components/media/PhotoTile.jsx"},{"name":"NavItem","sourcePath":"components/navigation/NavItem.jsx"},{"name":"TabBar","sourcePath":"components/navigation/TabBar.jsx"},{"name":"Toolbar","sourcePath":"components/navigation/Toolbar.jsx"}],"sourceHashes":{"components/cloud/CloudSourceRow.jsx":"caac82cd830e","components/cloud/StorageMeter.jsx":"f1ec1c15d41a","components/core/Badge.jsx":"e89827445242","components/core/Button.jsx":"64ffbcc8d474","components/core/GlassPanel.jsx":"85be9f27439b","components/core/Icon.jsx":"af7413a90393","components/core/IconButton.jsx":"7a88f4dd34e8","components/feedback/ProgressBar.jsx":"745d80626e3e","components/feedback/Toast.jsx":"2cf44b5a407a","components/forms/Checkbox.jsx":"b416d26db7dd","components/forms/Input.jsx":"efbfee83e060","components/forms/SearchField.jsx":"0c0780136362","components/forms/SegmentedControl.jsx":"d9a554e99bfa","components/forms/Select.jsx":"71feaff5195c","components/forms/Slider.jsx":"3d40634f9568","components/forms/Switch.jsx":"a1e66098248a","components/media/AlbumCard.jsx":"1fd38202d975","components/media/PhotoTile.jsx":"fc1d7dd2f9aa","components/navigation/NavItem.jsx":"51a05d3c5c1e","components/navigation/TabBar.jsx":"2fc8757b4f63","components/navigation/Toolbar.jsx":"b61af94b27ed","ui_kits/gallery-desktop/EditorScreen.jsx":"4adde7ae2a24","ui_kits/gallery-desktop/LibraryScreen.jsx":"3920a1b5191d","ui_kits/gallery-desktop/Sidebar.jsx":"fc32a7462f41","ui_kits/gallery-desktop/SourcesScreen.jsx":"7514209c3aa6","ui_kits/gallery-desktop/ViewerScreen.jsx":"447800957263","ui_kits/gallery-desktop/data.js":"a1e7147bcacb","ui_kits/gallery-mobile/MobileApp.jsx":"b124633b8571","ui_kits/gallery-mobile/MobileViewer.jsx":"a939a4a91f5c"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.LuminaDesignSystem_f3b91c = window.LuminaDesignSystem_f3b91c || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/cloud/StorageMeter.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function StorageMeter({
  total = 100,
  used,
  segments = [],
  unit = ' GB',
  label = 'Storage',
  showLegend = true,
  className = '',
  style,
  ...rest
}) {
  const sum = segments.reduce((n, s) => n + s.value, 0);
  const consumed = used != null ? used : sum;
  const fmt = n => Math.round(n * 10) / 10 + unit;
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-meter', className),
    style: style
  }, rest), /*#__PURE__*/React.createElement("div", {
    className: "lm-meter__head"
  }, /*#__PURE__*/React.createElement("span", null, label), /*#__PURE__*/React.createElement("span", {
    className: "lm-meter__value"
  }, fmt(consumed), " / ", fmt(total))), /*#__PURE__*/React.createElement("div", {
    className: "lm-meter__track"
  }, segments.map(s => /*#__PURE__*/React.createElement("span", {
    key: s.label,
    className: "lm-meter__seg",
    style: {
      width: s.value / total * 100 + '%',
      background: s.color || 'var(--accent)'
    }
  }))), showLegend && segments.length ? /*#__PURE__*/React.createElement("div", {
    className: "lm-meter__legend"
  }, segments.map(s => /*#__PURE__*/React.createElement("span", {
    key: s.label,
    className: "lm-meter__key"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-meter__swatch",
    style: {
      background: s.color || 'var(--accent)'
    }
  }), s.label, " ", fmt(s.value)))) : null);
}
Object.assign(__ds_scope, { StorageMeter });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cloud/StorageMeter.jsx", error: String((e && e.message) || e) }); }

// components/core/GlassPanel.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function GlassPanel({
  children,
  level = 'default',
  padding = 'default',
  radius,
  as = 'div',
  className = '',
  style = {},
  ...rest
}) {
  const Tag = as;
  const flat = level === 'flat';
  return /*#__PURE__*/React.createElement(Tag, _extends({
    className: cx(!flat && 'lm-glass', !flat && level !== 'default' && 'lm-glass--' + level, 'lm-panel', flat && 'lm-panel--flat', padding === 'none' ? 'lm-panel--bare' : padding === 'tight' ? 'lm-panel--tight' : null, className),
    style: radius ? {
      borderRadius: radius,
      ...style
    } : style
  }, rest), children);
}
Object.assign(__ds_scope, { GlassPanel });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/GlassPanel.jsx", error: String((e && e.message) || e) }); }

// components/core/Icon.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const CDN = 'https://unpkg.com/lucide-static@0.469.0/icons/';

/* Lucide (static SVG, 2px stroke) rendered as a CSS mask so the glyph inherits currentColor. */
function Icon({
  name,
  size = 16,
  title,
  className = '',
  style = {},
  ...rest
}) {
  const url = 'url("' + CDN + name + '.svg")';
  return /*#__PURE__*/React.createElement("span", _extends({
    className: ('lm-icon ' + className).trim(),
    role: title ? 'img' : 'presentation',
    "aria-label": title || undefined,
    "aria-hidden": title ? undefined : 'true',
    style: {
      width: size,
      height: size,
      WebkitMaskImage: url,
      maskImage: url,
      ...style
    }
  }, rest));
}
Object.assign(__ds_scope, { Icon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Icon.jsx", error: String((e && e.message) || e) }); }

// components/core/Badge.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Badge({
  children,
  tone = 'neutral',
  variant = 'label',
  icon,
  pill = false,
  className = '',
  style,
  ...rest
}) {
  const cls = cx('lm-badge', 'lm-badge--' + tone, variant !== 'label' && 'lm-badge--' + variant, pill && 'lm-badge--pill', className);
  if (variant === 'dot') return /*#__PURE__*/React.createElement("span", _extends({
    className: cls,
    style: style
  }, rest));
  return /*#__PURE__*/React.createElement("span", _extends({
    className: cls,
    style: style
  }, rest), icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 12
  }) : null, children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Badge.jsx", error: String((e && e.message) || e) }); }

// components/cloud/CloudSourceRow.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
const MARKS = {
  onedrive: {
    icon: 'cloud',
    color: 'var(--provider-onedrive)',
    label: 'OneDrive'
  },
  gdrive: {
    icon: 'hard-drive',
    color: 'var(--provider-gdrive)',
    label: 'Google Drive'
  },
  dropbox: {
    icon: 'box',
    color: 'var(--provider-dropbox)',
    label: 'Dropbox'
  },
  icloud: {
    icon: 'cloud',
    color: 'var(--provider-icloud)',
    label: 'iCloud Photos'
  },
  device: {
    icon: 'smartphone',
    color: 'var(--provider-device)',
    label: 'This device'
  }
};
const STATUS = {
  connected: {
    tone: 'success',
    icon: 'cloud-check',
    label: 'Synced'
  },
  syncing: {
    tone: 'accent',
    icon: 'refresh-cw',
    label: 'Syncing'
  },
  paused: {
    tone: 'neutral',
    icon: 'pause',
    label: 'Paused'
  },
  error: {
    tone: 'danger',
    icon: 'cloud-off',
    label: 'Needs attention'
  },
  off: {
    tone: 'neutral',
    icon: 'plus',
    label: 'Not connected'
  }
};
function CloudSourceRow({
  provider = 'device',
  name,
  meta,
  status,
  statusLabel,
  action,
  glass = false,
  onClick,
  className = '',
  style,
  ...rest
}) {
  const mark = MARKS[provider] || MARKS.device;
  const st = status ? STATUS[status] : null;
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-source', glass && 'lm-source--glass', className),
    role: onClick ? 'button' : undefined,
    tabIndex: onClick ? 0 : undefined,
    onClick: onClick,
    style: style
  }, rest), /*#__PURE__*/React.createElement("span", {
    className: "lm-source__mark",
    style: {
      background: mark.color
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: mark.icon,
    size: 18
  })), /*#__PURE__*/React.createElement("span", {
    className: "lm-source__body"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-source__name"
  }, name || mark.label), meta ? /*#__PURE__*/React.createElement("span", {
    className: "lm-source__meta"
  }, meta) : null), /*#__PURE__*/React.createElement("span", {
    className: "lm-source__end"
  }, st ? /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: st.tone,
    icon: st.icon
  }, statusLabel || st.label) : null, action));
}
Object.assign(__ds_scope, { CloudSourceRow });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cloud/CloudSourceRow.jsx", error: String((e && e.message) || e) }); }

// components/core/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Button({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  iconEnd,
  pill = false,
  block = false,
  disabled = false,
  href,
  className = '',
  style,
  ...rest
}) {
  const cls = cx('lm-btn', 'lm-btn--' + variant, size !== 'md' && 'lm-btn--' + size, pill && 'lm-btn--pill', block && 'lm-btn--block', disabled && 'is-disabled', className);
  const glyph = size === 'lg' ? 18 : size === 'sm' ? 14 : 16;
  const inner = /*#__PURE__*/React.createElement(React.Fragment, null, icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: glyph
  }) : null, children ? /*#__PURE__*/React.createElement("span", null, children) : null, iconEnd ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: iconEnd,
    size: glyph
  }) : null);
  if (href) return /*#__PURE__*/React.createElement("a", _extends({
    className: cls,
    href: href,
    style: style
  }, rest), inner);
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    className: cls,
    disabled: disabled,
    style: style
  }, rest), inner);
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Button.jsx", error: String((e && e.message) || e) }); }

// components/core/IconButton.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function IconButton({
  icon,
  label,
  size = 'md',
  variant = 'ghost',
  round = false,
  active = false,
  disabled = false,
  className = '',
  style,
  ...rest
}) {
  const glyph = size === 'lg' ? 20 : size === 'sm' ? 14 : 17;
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    "aria-label": label,
    title: label,
    "aria-pressed": active || undefined,
    disabled: disabled,
    className: cx('lm-iconbtn', size !== 'md' && 'lm-iconbtn--' + size, variant !== 'ghost' && 'lm-iconbtn--' + variant, round && 'lm-iconbtn--round', active && 'is-active', disabled && 'is-disabled', className),
    style: style
  }, rest), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: glyph
  }));
}
Object.assign(__ds_scope, { IconButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/IconButton.jsx", error: String((e && e.message) || e) }); }

// components/feedback/ProgressBar.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function ProgressBar({
  value = 0,
  label,
  valueLabel,
  indeterminate = false,
  tone,
  className = '',
  style,
  ...rest
}) {
  const pct = Math.max(0, Math.min(100, value));
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-progress', indeterminate && 'lm-progress--indeterminate', className),
    style: style
  }, rest), label || valueLabel ? /*#__PURE__*/React.createElement("div", {
    className: "lm-progress__head"
  }, /*#__PURE__*/React.createElement("span", null, label), valueLabel ? /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-mono-sm)',
      color: 'var(--text-primary)'
    }
  }, valueLabel) : null) : null, /*#__PURE__*/React.createElement("div", {
    className: "lm-progress__track",
    role: "progressbar",
    "aria-valuenow": indeterminate ? undefined : pct,
    "aria-valuemin": 0,
    "aria-valuemax": 100
  }, /*#__PURE__*/React.createElement("div", {
    className: "lm-progress__fill",
    style: {
      width: indeterminate ? undefined : pct + '%',
      background: tone
    }
  })));
}
Object.assign(__ds_scope, { ProgressBar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/ProgressBar.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Toast.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
const ICONS = {
  info: 'info',
  success: 'check',
  warning: 'triangle-alert',
  danger: 'cloud-off'
};
function Toast({
  tone = 'info',
  title,
  description,
  icon,
  action,
  onDismiss,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    role: "status",
    className: cx('lm-glass', 'lm-glass--strong', 'lm-toast', 'lm-toast--' + tone, className),
    style: style
  }, rest), /*#__PURE__*/React.createElement("span", {
    className: "lm-toast__icon"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon || ICONS[tone],
    size: 14
  })), /*#__PURE__*/React.createElement("span", {
    className: "lm-toast__body"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-toast__title"
  }, title), description ? /*#__PURE__*/React.createElement("span", {
    className: "lm-toast__desc"
  }, description) : null), action, onDismiss ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "lm-iconbtn lm-iconbtn--sm",
    "aria-label": "Dismiss",
    onClick: onDismiss
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "x",
    size: 14
  })) : null);
}
Object.assign(__ds_scope, { Toast });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Toast.jsx", error: String((e && e.message) || e) }); }

// components/forms/Checkbox.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Checkbox({
  checked = false,
  indeterminate = false,
  onChange,
  label,
  round = false,
  onMedia = false,
  disabled = false,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", {
    className: cx('lm-check', round && 'lm-check--round', onMedia && 'lm-check--onMedia', checked && 'is-checked', indeterminate && !checked && 'is-indeterminate', disabled && 'is-disabled', className),
    style: style
  }, /*#__PURE__*/React.createElement("input", _extends({
    type: "checkbox",
    checked: checked,
    onChange: onChange,
    disabled: disabled
  }, rest)), /*#__PURE__*/React.createElement("span", {
    className: "lm-check__box"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: indeterminate && !checked ? 'minus' : 'check',
    size: 13
  })), label ? /*#__PURE__*/React.createElement("span", null, label) : null);
}
Object.assign(__ds_scope, { Checkbox });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Checkbox.jsx", error: String((e && e.message) || e) }); }

// components/forms/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Input({
  label,
  hint,
  error,
  icon,
  endSlot,
  size = 'md',
  glass = false,
  pill = false,
  disabled = false,
  id,
  className = '',
  style,
  ...rest
}) {
  const fid = id || (label ? 'lm-in-' + label.replace(/\s+/g, '-').toLowerCase() : undefined);
  return /*#__PURE__*/React.createElement("div", {
    className: cx('lm-field', className),
    style: style
  }, label ? /*#__PURE__*/React.createElement("label", {
    className: "lm-field__label",
    htmlFor: fid
  }, label) : null, /*#__PURE__*/React.createElement("div", {
    className: cx('lm-inputwrap', size === 'lg' && 'lm-inputwrap--lg', glass && 'lm-inputwrap--glass', pill && 'lm-inputwrap--pill', error && 'is-invalid', disabled && 'is-disabled')
  }, icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 16
  }) : null, /*#__PURE__*/React.createElement("input", _extends({
    id: fid,
    className: "lm-input",
    disabled: disabled
  }, rest)), endSlot), error ? /*#__PURE__*/React.createElement("span", {
    className: "lm-field__hint lm-field__hint--error"
  }, error) : hint ? /*#__PURE__*/React.createElement("span", {
    className: "lm-field__hint"
  }, hint) : null);
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Input.jsx", error: String((e && e.message) || e) }); }

// components/forms/SearchField.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function SearchField({
  value = '',
  onChange,
  onClear,
  placeholder = 'Search photos, people, places',
  glass = true,
  size = 'md',
  shortcut,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: cx('lm-inputwrap', 'lm-inputwrap--pill', size === 'lg' && 'lm-inputwrap--lg', glass && 'lm-inputwrap--glass', className),
    style: style
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "search",
    size: 16
  }), /*#__PURE__*/React.createElement("input", _extends({
    className: "lm-input",
    type: "search",
    value: value,
    placeholder: placeholder,
    onChange: onChange,
    "aria-label": "Search"
  }, rest)), value ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "lm-iconbtn lm-iconbtn--sm",
    "aria-label": "Clear search",
    onClick: onClear
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "x",
    size: 14
  })) : shortcut ? /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-mono-sm)',
      color: 'var(--text-faint)'
    }
  }, shortcut) : null);
}
Object.assign(__ds_scope, { SearchField });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/SearchField.jsx", error: String((e && e.message) || e) }); }

// components/forms/SegmentedControl.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function SegmentedControl({
  items = [],
  value,
  onChange,
  glass = false,
  pill = false,
  iconOnly = false,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-seg', glass && 'lm-seg--glass', pill && 'lm-seg--pill', className),
    role: "tablist",
    style: style
  }, rest), items.map(it => /*#__PURE__*/React.createElement("button", {
    key: it.value,
    type: "button",
    role: "tab",
    "aria-selected": it.value === value,
    "aria-label": iconOnly ? it.label : undefined,
    title: iconOnly ? it.label : undefined,
    className: cx('lm-seg__item', it.value === value && 'is-active'),
    onClick: () => onChange && onChange(it.value)
  }, it.icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: it.icon,
    size: 15
  }) : null, iconOnly ? null : /*#__PURE__*/React.createElement("span", null, it.label))));
}
Object.assign(__ds_scope, { SegmentedControl });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/SegmentedControl.jsx", error: String((e && e.message) || e) }); }

// components/forms/Select.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Select({
  label,
  hint,
  options = [],
  size = 'md',
  glass = false,
  icon,
  disabled = false,
  id,
  className = '',
  style,
  ...rest
}) {
  const fid = id || (label ? 'lm-sel-' + label.replace(/\s+/g, '-').toLowerCase() : undefined);
  return /*#__PURE__*/React.createElement("div", {
    className: cx('lm-field', className),
    style: style
  }, label ? /*#__PURE__*/React.createElement("label", {
    className: "lm-field__label",
    htmlFor: fid
  }, label) : null, /*#__PURE__*/React.createElement("div", {
    className: cx('lm-inputwrap', size === 'lg' && 'lm-inputwrap--lg', glass && 'lm-inputwrap--glass', disabled && 'is-disabled')
  }, icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 16
  }) : null, /*#__PURE__*/React.createElement("select", _extends({
    id: fid,
    className: "lm-select",
    disabled: disabled
  }, rest), options.map(o => /*#__PURE__*/React.createElement("option", {
    key: o.value,
    value: o.value
  }, o.label))), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "chevron-down",
    size: 15
  })), hint ? /*#__PURE__*/React.createElement("span", {
    className: "lm-field__hint"
  }, hint) : null);
}
Object.assign(__ds_scope, { Select });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Select.jsx", error: String((e && e.message) || e) }); }

// components/forms/Slider.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Slider({
  label,
  value = 0,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  unit = '',
  showValue = true,
  bipolar = false,
  onMedia = false,
  className = '',
  style,
  ...rest
}) {
  const pct = (value - min) / (max - min) * 100;
  const accent = 'var(--accent)';
  const rest_ = 'var(--surface-sunken)';
  const zero = (0 - min) / (max - min) * 100;
  const track = bipolar ? 'linear-gradient(90deg,' + rest_ + ' 0 ' + Math.min(zero, pct) + '%,' + accent + ' ' + Math.min(zero, pct) + '% ' + Math.max(zero, pct) + '%,' + rest_ + ' ' + Math.max(zero, pct) + '% 100%)' : 'linear-gradient(90deg,' + accent + ' 0 ' + pct + '%,' + rest_ + ' ' + pct + '% 100%)';
  const display = (value > 0 && bipolar ? '+' : '') + value + unit;
  return /*#__PURE__*/React.createElement("div", {
    className: cx('lm-slider', onMedia && 'lm-slider--onMedia', className),
    style: style
  }, label || showValue ? /*#__PURE__*/React.createElement("div", {
    className: "lm-slider__head"
  }, label ? /*#__PURE__*/React.createElement("span", {
    className: "lm-slider__label"
  }, label) : /*#__PURE__*/React.createElement("span", null), showValue ? /*#__PURE__*/React.createElement("span", {
    className: "lm-slider__value"
  }, display) : null) : null, /*#__PURE__*/React.createElement("input", _extends({
    className: "lm-slider__input",
    type: "range",
    min: min,
    max: max,
    step: step,
    value: value,
    onChange: onChange,
    "aria-label": label,
    style: {
      '--track': track
    }
  }, rest)));
}
Object.assign(__ds_scope, { Slider });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Slider.jsx", error: String((e && e.message) || e) }); }

// components/forms/Switch.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Switch({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", {
    className: cx('lm-switch', checked && 'is-on', disabled && 'is-disabled', className),
    style: {
      ...(description ? {
        alignItems: 'flex-start'
      } : null),
      ...style
    }
  }, /*#__PURE__*/React.createElement("input", _extends({
    type: "checkbox",
    role: "switch",
    checked: checked,
    onChange: onChange,
    disabled: disabled
  }, rest)), /*#__PURE__*/React.createElement("span", {
    className: "lm-switch__track",
    style: description ? {
      marginTop: 2
    } : undefined
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-switch__knob"
  })), label || description ? /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2
    }
  }, label ? /*#__PURE__*/React.createElement("span", null, label) : null, description ? /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-caption)',
      color: 'var(--text-muted)'
    }
  }, description) : null) : null);
}
Object.assign(__ds_scope, { Switch });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Switch.jsx", error: String((e && e.message) || e) }); }

// components/media/AlbumCard.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function AlbumCard({
  cover,
  title,
  count,
  subtitle,
  layout = 'below',
  chip,
  onClick,
  className = '',
  style,
  ...rest
}) {
  const sub = subtitle || (count != null ? count + (count === 1 ? ' item' : ' items') : null);
  const body = /*#__PURE__*/React.createElement("span", {
    className: "lm-album__body"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-album__title"
  }, title), sub ? /*#__PURE__*/React.createElement("span", {
    className: "lm-album__sub"
  }, sub) : null);
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-album', layout === 'overlay' && 'lm-album--overlay', className),
    role: "button",
    tabIndex: 0,
    onClick: onClick,
    style: style
  }, rest), /*#__PURE__*/React.createElement("span", {
    className: "lm-album__stack"
  }, cover ? /*#__PURE__*/React.createElement("img", {
    className: "lm-album__img",
    src: cover,
    alt: "",
    loading: "lazy"
  }) : /*#__PURE__*/React.createElement("span", {
    className: "lm-album__img",
    style: {
      display: 'block',
      background: 'var(--checker)'
    }
  }), chip ? /*#__PURE__*/React.createElement("span", {
    className: "lm-album__chip"
  }, /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: "onMedia",
    pill: true
  }, chip)) : null, layout === 'overlay' ? body : null), layout === 'below' ? body : null);
}
Object.assign(__ds_scope, { AlbumCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/media/AlbumCard.jsx", error: String((e && e.message) || e) }); }

// components/media/PhotoTile.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function PhotoTile({
  src,
  alt = '',
  ratio = 'square',
  selected = false,
  selectable = false,
  onToggleSelect,
  onOpen,
  favorite = false,
  badges = [],
  meta,
  duration,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-tile', ratio !== 'square' && 'lm-tile--' + ratio, selected && 'is-selected', className),
    role: "button",
    tabIndex: 0,
    "aria-label": alt || 'Photo',
    onClick: onOpen,
    onKeyDown: e => {
      if (e.key === 'Enter' && onOpen) onOpen(e);
    },
    style: style
  }, rest), src ? /*#__PURE__*/React.createElement("img", {
    className: "lm-tile__img",
    src: src,
    alt: alt,
    loading: "lazy"
  }) : /*#__PURE__*/React.createElement("div", {
    className: "lm-tile__img",
    style: {
      background: 'var(--checker)'
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "lm-tile__scrim"
  }), selectable ? /*#__PURE__*/React.createElement("span", {
    className: "lm-tile__corner",
    style: selected ? {
      opacity: 1
    } : undefined,
    onClick: e => {
      e.stopPropagation();
      if (onToggleSelect) onToggleSelect(e);
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Checkbox, {
    round: true,
    onMedia: true,
    checked: selected,
    onChange: () => {}
  })) : null, badges.length || duration || favorite ? /*#__PURE__*/React.createElement("span", {
    className: "lm-tile__badges"
  }, duration ? /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    tone: "onMedia",
    pill: true
  }, duration) : null, badges.map(b => /*#__PURE__*/React.createElement(__ds_scope.Badge, {
    key: b,
    tone: "onMedia",
    pill: true
  }, b)), favorite ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "star",
    size: 16,
    title: "Favourite",
    style: {
      color: '#fff',
      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.5))'
    }
  }) : null) : null, meta ? /*#__PURE__*/React.createElement("span", {
    className: "lm-tile__meta"
  }, meta) : null);
}
Object.assign(__ds_scope, { PhotoTile });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/media/PhotoTile.jsx", error: String((e && e.message) || e) }); }

// components/navigation/NavItem.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function NavItem({
  icon,
  label,
  count,
  active = false,
  collapsed = false,
  indent = false,
  endSlot,
  onClick,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    "aria-current": active ? 'page' : undefined,
    "aria-label": collapsed ? label : undefined,
    title: collapsed ? label : undefined,
    className: cx('lm-nav', collapsed && 'lm-nav--collapsed', indent && 'lm-nav--indent', active && 'is-active', className),
    onClick: onClick,
    style: style
  }, rest), icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 17
  }) : null, collapsed ? null : /*#__PURE__*/React.createElement("span", {
    className: "lm-nav__label"
  }, label), !collapsed && count != null ? /*#__PURE__*/React.createElement("span", {
    className: "lm-nav__end"
  }, count) : null, !collapsed ? endSlot : null);
}
Object.assign(__ds_scope, { NavItem });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/NavItem.jsx", error: String((e && e.message) || e) }); }

// components/navigation/TabBar.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function TabBar({
  items = [],
  value,
  onChange,
  iconOnly = false,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("nav", _extends({
    className: cx('lm-glass', 'lm-glass--strong', 'lm-tabbar', iconOnly && 'lm-tabbar--iconOnly', className),
    style: style
  }, rest), items.map(it => /*#__PURE__*/React.createElement("button", {
    key: it.value,
    type: "button",
    "aria-current": it.value === value ? 'page' : undefined,
    "aria-label": it.label,
    className: cx('lm-tabbar__item', it.value === value && 'is-active'),
    onClick: () => onChange && onChange(it.value)
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: it.value === value && it.activeIcon ? it.activeIcon : it.icon,
    size: 21
  }), /*#__PURE__*/React.createElement("span", {
    className: "lm-tabbar__label"
  }, it.label))));
}
Object.assign(__ds_scope, { TabBar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/TabBar.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Toolbar.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const cx = (...a) => a.filter(Boolean).join(' ');
function Toolbar({
  children,
  variant = 'strong',
  flush = false,
  title,
  className = '',
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-glass', variant !== 'default' && 'lm-glass--' + variant, 'lm-toolbar', flush && 'lm-toolbar--flush', className),
    style: style
  }, rest), title ? /*#__PURE__*/React.createElement("span", {
    className: "lm-toolbar__title"
  }, title) : null, children);
}
Toolbar.Group = function ToolbarGroup({
  children,
  className = '',
  ...rest
}) {
  return /*#__PURE__*/React.createElement("div", _extends({
    className: cx('lm-toolbar__group', className)
  }, rest), children);
};
Toolbar.Spacer = function ToolbarSpacer() {
  return /*#__PURE__*/React.createElement("div", {
    className: "lm-toolbar__spacer"
  });
};
Toolbar.Divider = function ToolbarDivider() {
  return /*#__PURE__*/React.createElement("div", {
    className: "lm-toolbar__divider"
  });
};
Object.assign(__ds_scope, { Toolbar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Toolbar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gallery-desktop/EditorScreen.jsx
try { (() => {
const {
  Toolbar,
  IconButton,
  Button,
  Slider,
  SegmentedControl,
  GlassPanel,
  Icon
} = window.LuminaDesignSystem_f3b91c;
const {
  useState
} = React;
const ADJUST = [['Exposure', 'exposure'], ['Contrast', 'contrast'], ['Highlights', 'highlights'], ['Shadows', 'shadows'], ['Saturation', 'saturation'], ['Warmth', 'warmth'], ['Sharpness', 'sharpness']];
const FILTERS = ['Original', 'Lumen', 'Vivid', 'Faded', 'Mono', 'Portra'];
function EditorScreen({
  photo,
  onClose,
  onDone
}) {
  const [tool, setTool] = useState('adjust');
  const [vals, setVals] = useState({
    exposure: 18,
    contrast: 6,
    highlights: -12,
    shadows: 24,
    saturation: 0,
    warmth: -8,
    sharpness: 10
  });
  const [filter, setFilter] = useState('Lumen');
  const set = (k, v) => setVals(s => ({
    ...s,
    [k]: v
  }));
  const css = 'brightness(' + (1 + vals.exposure / 260) + ') contrast(' + (1 + vals.contrast / 200) + ') saturate(' + (1 + vals.saturation / 160) + ') sepia(' + Math.max(0, vals.warmth) / 400 + ')';
  return /*#__PURE__*/React.createElement("div", {
    "data-theme": "dark",
    style: {
      position: 'absolute',
      inset: 0,
      background: 'var(--surface-media)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 25
    }
  }, /*#__PURE__*/React.createElement(Toolbar, {
    variant: "dim",
    flush: true,
    style: {
      background: 'var(--glass-dim)'
    }
  }, /*#__PURE__*/React.createElement(Toolbar.Group, null, /*#__PURE__*/React.createElement(IconButton, {
    icon: "x",
    label: "Discard changes",
    variant: "onMedia",
    onClick: onClose
  })), /*#__PURE__*/React.createElement("span", {
    className: "lm-toolbar__title",
    style: {
      color: 'var(--text-on-media)'
    }
  }, "Editing \xB7 ", photo.date), /*#__PURE__*/React.createElement(Toolbar.Spacer, null), /*#__PURE__*/React.createElement(IconButton, {
    icon: "undo-2",
    label: "Undo",
    variant: "onMedia"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "redo-2",
    label: "Redo",
    variant: "onMedia"
  }), /*#__PURE__*/React.createElement(Toolbar.Divider, null), /*#__PURE__*/React.createElement(Button, {
    variant: "onMedia",
    onClick: onClose
  }, "Cancel"), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    icon: "check",
    onClick: onDone
  }, "Save a copy")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minHeight: 0,
      display: 'flex'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 56,
      flex: 'none',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 4,
      padding: '12px 0',
      background: 'var(--glass-dim)',
      borderRight: '1px solid var(--stroke-on-media)'
    }
  }, [['sliders-horizontal', 'adjust', 'Adjust'], ['wand-sparkles', 'filters', 'Filters'], ['crop', 'crop', 'Crop'], ['sun', 'light', 'Light'], ['palette', 'colour', 'Colour'], ['eraser', 'retouch', 'Retouch']].map(([ic, k, l]) => /*#__PURE__*/React.createElement(IconButton, {
    key: k,
    icon: ic,
    label: l,
    variant: "onMedia",
    active: tool === k,
    onClick: () => setTool(k)
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      display: 'grid',
      placeItems: 'center',
      padding: 32,
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: photo.src,
    alt: "",
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      filter: css,
      borderRadius: 'var(--radius-md)',
      boxShadow: 'var(--shadow-media)'
    }
  }), /*#__PURE__*/React.createElement(GlassPanel, {
    level: "dim",
    padding: "none",
    radius: "var(--radius-pill)",
    style: {
      position: 'absolute',
      bottom: 18,
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '6px 14px'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "eye",
    size: 14,
    style: {
      color: 'var(--text-on-media-muted)'
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-label-sm)',
      color: 'var(--text-on-media)'
    }
  }, "Hold to compare with original"))), /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    style: {
      width: 320,
      flex: 'none',
      borderRadius: 0,
      borderTop: 0,
      borderBottom: 0,
      borderRight: 0,
      padding: 18,
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
      overflow: 'auto'
    }
  }, /*#__PURE__*/React.createElement(SegmentedControl, {
    value: tool === 'filters' ? 'filters' : 'adjust',
    onChange: setTool,
    items: [{
      value: 'adjust',
      label: 'Adjust'
    }, {
      value: 'filters',
      label: 'Filters'
    }],
    style: {
      width: '100%'
    }
  }), tool === 'filters' ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr 1fr',
      gap: 10
    }
  }, FILTERS.map(nm => /*#__PURE__*/React.createElement("button", {
    key: nm,
    onClick: () => setFilter(nm),
    style: {
      border: 0,
      padding: 0,
      background: 'none',
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: photo.src,
    alt: "",
    style: {
      width: '100%',
      aspectRatio: '1',
      objectFit: 'cover',
      borderRadius: 'var(--radius-sm)',
      outline: filter === nm ? '2px solid var(--accent)' : '1px solid var(--stroke)',
      outlineOffset: 1,
      filter: nm === 'Mono' ? 'grayscale(1)' : nm === 'Vivid' ? 'saturate(1.5)' : nm === 'Faded' ? 'contrast(.85) saturate(.8)' : 'none'
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'block',
      font: 'var(--type-label-sm)',
      color: filter === nm ? 'var(--text-accent)' : 'var(--text-secondary)',
      marginTop: 5
    }
  }, nm)))) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }
  }, ADJUST.map(([label, key]) => /*#__PURE__*/React.createElement(Slider, {
    key: key,
    label: label,
    bipolar: true,
    min: -100,
    max: 100,
    value: vals[key],
    onChange: e => set(key, +e.target.value)
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "ghost",
    size: "sm",
    icon: "rotate-ccw",
    onClick: () => setVals({
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      saturation: 0,
      warmth: 0,
      sharpness: 0
    })
  }, "Reset all"), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    size: "sm",
    icon: "copy"
  }, "Copy edits")))));
}
Object.assign(window, {
  EditorScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-desktop/EditorScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gallery-desktop/LibraryScreen.jsx
try { (() => {
const {
  Toolbar,
  IconButton,
  Button,
  SearchField,
  SegmentedControl,
  PhotoTile,
  Badge,
  AlbumCard,
  GlassPanel
} = window.LuminaDesignSystem_f3b91c;
function LibraryScreen({
  photos,
  months,
  title,
  onOpen,
  onToggleSidebar,
  selection,
  onSelect,
  onClearSelection,
  query,
  onQuery,
  density,
  onDensity
}) {
  const tile = {
    s: '112px',
    m: '156px',
    l: '220px'
  }[density];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column'
    }
  }, /*#__PURE__*/React.createElement(Toolbar, {
    flush: true,
    style: {
      position: 'sticky',
      top: 0,
      zIndex: 3
    }
  }, /*#__PURE__*/React.createElement(Toolbar.Group, null, /*#__PURE__*/React.createElement(IconButton, {
    icon: "panel-left",
    label: "Toggle sidebar",
    onClick: onToggleSidebar
  })), /*#__PURE__*/React.createElement("span", {
    className: "lm-toolbar__title"
  }, title), /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, photos.length.toLocaleString('en-GB').replace(/,/g, ' ')), /*#__PURE__*/React.createElement(Toolbar.Spacer, null), /*#__PURE__*/React.createElement(SearchField, {
    style: {
      width: 300
    },
    value: query,
    onChange: e => onQuery(e.target.value),
    onClear: () => onQuery(''),
    shortcut: "Ctrl K"
  }), /*#__PURE__*/React.createElement(Toolbar.Divider, null), /*#__PURE__*/React.createElement(SegmentedControl, {
    iconOnly: true,
    glass: true,
    value: density,
    onChange: onDensity,
    items: [{
      value: 's',
      label: 'Small tiles',
      icon: 'grid-3x3'
    }, {
      value: 'm',
      label: 'Medium tiles',
      icon: 'grid-2x2'
    }, {
      value: 'l',
      label: 'Large tiles',
      icon: 'square'
    }]
  }), /*#__PURE__*/React.createElement(Toolbar.Divider, null), /*#__PURE__*/React.createElement(IconButton, {
    icon: "upload",
    label: "Import photos"
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    icon: "cloud-upload"
  }, "Back up now")), /*#__PURE__*/React.createElement("div", {
    className: "lm-scroll",
    style: {
      flex: 1,
      padding: '8px var(--gutter-desktop) 96px'
    }
  }, months.map(m => {
    const rows = photos.filter(p => p.month === m.label);
    if (!rows.length) return null;
    return /*#__PURE__*/React.createElement("section", {
      key: m.label,
      style: {
        marginBottom: 28
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "lm-sectionhead",
      style: {
        position: 'sticky',
        top: 0,
        zIndex: 2,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)'
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "lm-sectionhead__title"
    }, m.label), /*#__PURE__*/React.createElement("span", {
      className: "lm-sectionhead__meta"
    }, rows.length, " photos \xB7 ", rows[0].place)), /*#__PURE__*/React.createElement("div", {
      className: "lm-photogrid",
      style: {
        '--tile-min': tile
      }
    }, rows.map(p => /*#__PURE__*/React.createElement(PhotoTile, {
      key: p.id,
      src: p.src,
      alt: p.place + ', ' + p.date,
      selectable: true,
      selected: !!selection[p.id],
      onToggleSelect: () => onSelect(p.id),
      onOpen: () => onOpen(p.id),
      favorite: p.favorite,
      duration: p.video ? p.duration : undefined,
      badges: [p.raw ? 'RAW' : null, p.heic ? 'HEIC' : null].filter(Boolean),
      meta: p.date
    }))));
  })), Object.keys(selection).length ? /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    radius: "var(--radius-pill)",
    style: {
      position: 'absolute',
      left: '50%',
      bottom: 24,
      transform: 'translateX(-50%)',
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      padding: '8px 10px 8px 16px',
      zIndex: 5
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-label-md)'
    }
  }, Object.keys(selection).length, " selected"), /*#__PURE__*/React.createElement("span", {
    style: {
      width: 1,
      height: 20,
      background: 'var(--stroke)',
      margin: '0 6px'
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "star",
    label: "Favourite"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "cloud-upload",
    label: "Back up"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "share-2",
    label: "Share"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "folder-plus",
    label: "Add to album"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "trash-2",
    label: "Delete"
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "ghost",
    size: "sm",
    onClick: onClearSelection
  }, "Done")) : null);
}
function AlbumsScreen({
  albums,
  onToggleSidebar,
  onOpenAlbum
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column'
    }
  }, /*#__PURE__*/React.createElement(Toolbar, {
    flush: true
  }, /*#__PURE__*/React.createElement(Toolbar.Group, null, /*#__PURE__*/React.createElement(IconButton, {
    icon: "panel-left",
    label: "Toggle sidebar",
    onClick: onToggleSidebar
  })), /*#__PURE__*/React.createElement("span", {
    className: "lm-toolbar__title"
  }, "Albums"), /*#__PURE__*/React.createElement(Toolbar.Spacer, null), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: "plus"
  }, "New album")), /*#__PURE__*/React.createElement("div", {
    className: "lm-scroll",
    style: {
      flex: 1,
      padding: 'var(--space-4) var(--gutter-desktop) 48px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))',
      gap: 'var(--grid-gap-loose)'
    }
  }, albums.map(a => /*#__PURE__*/React.createElement(AlbumCard, {
    key: a.title,
    cover: a.cover,
    title: a.title,
    count: a.count,
    chip: a.chip || undefined,
    onClick: onOpenAlbum
  })))));
}
Object.assign(window, {
  LibraryScreen,
  AlbumsScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-desktop/LibraryScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gallery-desktop/Sidebar.jsx
try { (() => {
const {
  NavItem,
  StorageMeter,
  ProgressBar,
  Icon,
  IconButton,
  GlassPanel
} = window.LuminaDesignSystem_f3b91c;
function Sidebar({
  route,
  onRoute,
  collapsed,
  photoCount
}) {
  const item = (key, icon, label, count) => /*#__PURE__*/React.createElement(NavItem, {
    key: key,
    icon: icon,
    label: label,
    count: collapsed ? undefined : count,
    collapsed: collapsed,
    active: route === key,
    onClick: () => onRoute(key)
  });
  return /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    style: {
      width: collapsed ? 'var(--sidebar-w-collapsed)' : 'var(--sidebar-w)',
      flex: 'none',
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      padding: 8,
      borderRadius: 0,
      borderTop: 0,
      borderBottom: 0,
      borderLeft: 0,
      boxShadow: 'none'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2
    }
  }, item('library', 'images', 'All photos', photoCount.toLocaleString('en-GB').replace(/,/g, ' ')), item('favourites', 'star', 'Favourites', 318), item('albums', 'folder', 'Albums', 24), item('people', 'users', 'People', 12)), collapsed ? null : /*#__PURE__*/React.createElement("div", {
    className: "lm-overline",
    style: {
      padding: '14px 8px 4px'
    }
  }, "Sources"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2
    }
  }, item('sources', 'cloud', 'OneDrive', '12 480'), /*#__PURE__*/React.createElement(NavItem, {
    icon: "hard-drive",
    label: "Google Drive",
    count: collapsed ? undefined : '3 906',
    collapsed: collapsed,
    onClick: () => onRoute('sources')
  }), /*#__PURE__*/React.createElement(NavItem, {
    icon: "smartphone",
    label: "This device",
    count: collapsed ? undefined : '8 214',
    collapsed: collapsed,
    onClick: () => onRoute('sources')
  }), collapsed ? null : /*#__PURE__*/React.createElement(NavItem, {
    icon: "plus",
    label: "Add a source",
    onClick: () => onRoute('sources'),
    style: {
      color: 'var(--text-accent)'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), collapsed ? /*#__PURE__*/React.createElement(NavItem, {
    icon: "settings",
    label: "Settings",
    collapsed: true,
    onClick: () => onRoute('sources')
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      padding: '12px 8px 6px',
      borderTop: '1px solid var(--stroke-hairline)'
    }
  }, /*#__PURE__*/React.createElement(ProgressBar, {
    label: "Backing up to OneDrive",
    valueLabel: "18 of 42",
    value: 43,
    tone: "var(--provider-onedrive)"
  }), /*#__PURE__*/React.createElement(StorageMeter, {
    label: "OneDrive",
    total: 1024,
    showLegend: false,
    segments: [{
      label: 'Photos',
      value: 412,
      color: 'var(--provider-onedrive)'
    }, {
      label: 'Videos',
      value: 180,
      color: 'var(--azure-300)'
    }]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 26,
      height: 26,
      borderRadius: 'var(--radius-pill)',
      background: 'var(--azure-100)',
      display: 'grid',
      placeItems: 'center',
      color: 'var(--text-accent)',
      font: 'var(--type-label-sm)'
    }
  }, "A"), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-label-sm)'
    }
  }, "Ana Ferreira"), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-caption)',
      color: 'var(--text-muted)'
    }
  }, "ana@outlook.com")), /*#__PURE__*/React.createElement(IconButton, {
    icon: "settings",
    label: "Settings",
    size: "sm",
    onClick: () => onRoute('sources')
  }))));
}
Object.assign(window, {
  Sidebar
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-desktop/Sidebar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gallery-desktop/SourcesScreen.jsx
try { (() => {
const {
  Toolbar,
  IconButton,
  Button,
  CloudSourceRow,
  StorageMeter,
  Switch,
  Select,
  GlassPanel,
  Icon,
  Badge
} = window.LuminaDesignSystem_f3b91c;
const {
  useState
} = React;
function SourcesScreen({
  onToggleSidebar,
  onConnect
}) {
  const [auto, setAuto] = useState(true);
  const [mobile, setMobile] = useState(false);
  const [faces, setFaces] = useState(true);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column'
    }
  }, /*#__PURE__*/React.createElement(Toolbar, {
    flush: true
  }, /*#__PURE__*/React.createElement(Toolbar.Group, null, /*#__PURE__*/React.createElement(IconButton, {
    icon: "panel-left",
    label: "Toggle sidebar",
    onClick: onToggleSidebar
  })), /*#__PURE__*/React.createElement("span", {
    className: "lm-toolbar__title"
  }, "Sources"), /*#__PURE__*/React.createElement(Toolbar.Spacer, null), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    icon: "refresh-cw"
  }, "Sync all")), /*#__PURE__*/React.createElement("div", {
    className: "lm-scroll",
    style: {
      flex: 1,
      padding: 'var(--space-5) var(--gutter-desktop) 48px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'minmax(0,1fr) 320px',
      gap: 24,
      maxWidth: 1180
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 20
    }
  }, /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("div", {
    className: "lm-sectionhead"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-sectionhead__title"
  }, "Connected"), /*#__PURE__*/React.createElement("span", {
    className: "lm-sectionhead__meta"
  }, "4 sources \xB7 24 680 photos")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "device",
    name: "This device",
    meta: "8 214 photos \xB7 3 folders watched",
    status: "connected",
    statusLabel: "Indexed",
    action: /*#__PURE__*/React.createElement(IconButton, {
      icon: "more-horizontal",
      label: "Source options"
    })
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "onedrive",
    name: "OneDrive",
    meta: "ana@outlook.com \xB7 12 480 photos",
    status: "connected",
    action: /*#__PURE__*/React.createElement(IconButton, {
      icon: "more-horizontal",
      label: "Source options"
    })
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "gdrive",
    name: "Google Drive",
    meta: "Uploading 18 of 42 \xB7 3 906 photos",
    status: "syncing",
    action: /*#__PURE__*/React.createElement(IconButton, {
      icon: "pause",
      label: "Pause sync"
    })
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "dropbox",
    name: "Dropbox",
    meta: "Last synced 6 days ago",
    status: "error",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "soft",
      size: "sm"
    }, "Reconnect")
  }))), /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("div", {
    className: "lm-sectionhead"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-sectionhead__title"
  }, "Add a source")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "icloud",
    name: "iCloud Photos",
    meta: "Sign in with your Apple account",
    status: "off",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "sm",
      icon: "plus",
      onClick: onConnect
    }, "Connect")
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "device",
    name: "Add a local folder",
    meta: "Watch any folder on this computer",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "sm",
      icon: "folder",
      onClick: onConnect
    }, "Choose folder")
  }))), /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("div", {
    className: "lm-sectionhead"
  }, /*#__PURE__*/React.createElement("span", {
    className: "lm-sectionhead__title"
  }, "Backup")), /*#__PURE__*/React.createElement(GlassPanel, {
    level: "flat",
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(Switch, {
    label: "Back up new photos automatically",
    description: "Photos are uploaded to OneDrive as soon as they are added",
    checked: auto,
    onChange: () => setAuto(!auto)
  }), /*#__PURE__*/React.createElement(Switch, {
    label: "Back up over mobile data",
    description: "Uses your data plan when Wi-Fi is unavailable",
    checked: mobile,
    onChange: () => setMobile(!mobile)
  }), /*#__PURE__*/React.createElement(Switch, {
    label: "Group photos by person",
    description: "Faces are matched on this device only",
    checked: faces,
    onChange: () => setFaces(!faces)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(Select, {
    label: "Upload quality",
    options: [{
      value: 'orig',
      label: 'Original files'
    }, {
      value: 'hq',
      label: 'High quality (saves space)'
    }]
  }), /*#__PURE__*/React.createElement(Select, {
    label: "Delete behaviour",
    options: [{
      value: 'bin',
      label: 'Move to Recently deleted'
    }, {
      value: 'now',
      label: 'Delete everywhere'
    }]
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(GlassPanel, {
    level: "flat",
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 20
    }
  }, /*#__PURE__*/React.createElement(StorageMeter, {
    label: "OneDrive",
    total: 1024,
    segments: [{
      label: 'Photos',
      value: 412,
      color: 'var(--provider-onedrive)'
    }, {
      label: 'Videos',
      value: 180,
      color: 'var(--azure-300)'
    }, {
      label: 'Other',
      value: 64,
      color: 'var(--gray-300)'
    }]
  }), /*#__PURE__*/React.createElement(StorageMeter, {
    label: "Google Drive",
    total: 200,
    segments: [{
      label: 'Photos',
      value: 86,
      color: 'var(--provider-gdrive)'
    }, {
      label: 'Other',
      value: 32,
      color: 'var(--gray-300)'
    }]
  }), /*#__PURE__*/React.createElement(StorageMeter, {
    label: "This device",
    total: 256,
    segments: [{
      label: 'Photos',
      value: 98,
      color: 'var(--provider-device)'
    }, {
      label: 'Cache',
      value: 22,
      color: 'var(--gray-300)'
    }]
  })), /*#__PURE__*/React.createElement(GlassPanel, {
    level: "flat",
    style: {
      display: 'flex',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 32,
      height: 32,
      flex: 'none',
      borderRadius: 'var(--radius-md)',
      background: 'var(--accent-soft)',
      color: 'var(--text-accent)',
      display: 'grid',
      placeItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "shield-check",
    size: 17
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-label-md)'
    }
  }, "Your originals stay yours"), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-caption)',
      color: 'var(--text-muted)'
    }
  }, "Lumina reads from each source and never deletes a file you did not ask it to."), /*#__PURE__*/React.createElement(Badge, {
    tone: "success",
    icon: "lock"
  }, "Local-first indexing")))))));
}
Object.assign(window, {
  SourcesScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-desktop/SourcesScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gallery-desktop/ViewerScreen.jsx
try { (() => {
const {
  Toolbar,
  IconButton,
  Button,
  Badge,
  GlassPanel
} = window.LuminaDesignSystem_f3b91c;
function ViewerScreen({
  photo,
  photos,
  onClose,
  onEdit,
  onStep,
  info,
  onToggleInfo
}) {
  const row = (k, v) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: 12,
      padding: '7px 0',
      borderBottom: '1px solid var(--stroke-hairline)'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-body-sm)',
      color: 'var(--text-muted)'
    }
  }, k), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-mono-sm)',
      color: 'var(--text-primary)'
    }
  }, v));
  return /*#__PURE__*/React.createElement("div", {
    "data-theme": "dark",
    style: {
      position: 'absolute',
      inset: 0,
      background: 'var(--surface-media)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 20
    }
  }, /*#__PURE__*/React.createElement(Toolbar, {
    variant: "dim",
    flush: true,
    style: {
      background: 'var(--glass-dim)'
    }
  }, /*#__PURE__*/React.createElement(Toolbar.Group, null, /*#__PURE__*/React.createElement(IconButton, {
    icon: "arrow-left",
    label: "Back to library",
    variant: "onMedia",
    onClick: onClose
  })), /*#__PURE__*/React.createElement("span", {
    className: "lm-toolbar__title",
    style: {
      color: 'var(--text-on-media)'
    }
  }, photo.date), /*#__PURE__*/React.createElement(Badge, {
    tone: "onMedia",
    pill: true
  }, photo.place), photo.raw ? /*#__PURE__*/React.createElement(Badge, {
    tone: "onMedia",
    pill: true
  }, "RAW") : null, /*#__PURE__*/React.createElement(Toolbar.Spacer, null), /*#__PURE__*/React.createElement(IconButton, {
    icon: "star",
    label: "Favourite",
    variant: "onMedia",
    active: photo.favorite
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "share-2",
    label: "Share",
    variant: "onMedia"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "download",
    label: "Download original",
    variant: "onMedia"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "info",
    label: "Photo info",
    variant: "onMedia",
    active: info,
    onClick: onToggleInfo
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "trash-2",
    label: "Delete",
    variant: "onMedia"
  }), /*#__PURE__*/React.createElement(Toolbar.Divider, null), /*#__PURE__*/React.createElement(Button, {
    variant: "onMedia",
    icon: "sliders-horizontal",
    onClick: onEdit
  }, "Edit")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minHeight: 0,
      display: 'flex'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      padding: 28
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: photo.src,
    alt: photo.place,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      borderRadius: 'var(--radius-md)',
      boxShadow: 'var(--shadow-media)'
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "chevron-left",
    label: "Previous photo",
    variant: "onMedia",
    size: "lg",
    round: true,
    onClick: () => onStep(-1),
    style: {
      position: 'absolute',
      left: 20,
      top: '50%',
      marginTop: -22
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "chevron-right",
    label: "Next photo",
    variant: "onMedia",
    size: "lg",
    round: true,
    onClick: () => onStep(1),
    style: {
      position: 'absolute',
      right: 20,
      top: '50%',
      marginTop: -22
    }
  }), /*#__PURE__*/React.createElement(GlassPanel, {
    level: "dim",
    padding: "none",
    radius: "var(--radius-pill)",
    style: {
      position: 'absolute',
      bottom: 16,
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      padding: 6
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "zoom-out",
    label: "Zoom out",
    variant: "onMedia",
    size: "sm"
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-mono-sm)',
      color: 'var(--text-on-media)',
      padding: '0 6px'
    }
  }, "100%"), /*#__PURE__*/React.createElement(IconButton, {
    icon: "zoom-in",
    label: "Zoom in",
    variant: "onMedia",
    size: "sm"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "rotate-cw",
    label: "Rotate",
    variant: "onMedia",
    size: "sm"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "maximize",
    label: "Full screen",
    variant: "onMedia",
    size: "sm"
  }))), info ? /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    style: {
      width: 'var(--inspector-w)',
      flex: 'none',
      borderRadius: 0,
      borderTop: 0,
      borderBottom: 0,
      borderRight: 0,
      padding: 20,
      overflow: 'auto'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      font: 'var(--type-title-sm)',
      marginBottom: 4
    }
  }, "Photo info"), /*#__PURE__*/React.createElement("div", {
    style: {
      font: 'var(--type-caption)',
      color: 'var(--text-muted)',
      marginBottom: 14
    }
  }, photo.exif.camera, " \xB7 ", photo.exif.dim), row('Lens', photo.exif.lens), row('Aperture', photo.exif.aperture), row('Shutter', photo.exif.shutter), row('ISO', photo.exif.iso), row('File size', photo.exif.size), row('Source', photo.source === 'onedrive' ? 'OneDrive' : photo.source === 'gdrive' ? 'Google Drive' : 'This device'), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 18,
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
      height: 120,
      background: 'var(--surface-sunken)',
      display: 'grid',
      placeItems: 'center',
      font: 'var(--type-caption)',
      color: 'var(--text-muted)'
    }
  }, "Map placeholder \xB7 ", photo.place)) : null), /*#__PURE__*/React.createElement("div", {
    className: "lm-scroll",
    style: {
      flex: 'none',
      display: 'flex',
      gap: 4,
      padding: '10px 16px',
      background: 'var(--glass-dim)',
      backdropFilter: 'blur(var(--blur-md))',
      WebkitBackdropFilter: 'blur(var(--blur-md))',
      borderTop: '1px solid var(--stroke-on-media)'
    }
  }, photos.slice(0, 26).map(p => /*#__PURE__*/React.createElement("img", {
    key: p.id,
    src: p.src,
    alt: "",
    onClick: () => onStep(0, p.id),
    style: {
      width: 52,
      height: 52,
      flex: 'none',
      objectFit: 'cover',
      borderRadius: 'var(--radius-sm)',
      cursor: 'pointer',
      opacity: p.id === photo.id ? 1 : .55,
      outline: p.id === photo.id ? '2px solid var(--accent)' : 'none',
      outlineOffset: 1
    }
  }))));
}
Object.assign(window, {
  ViewerScreen
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-desktop/ViewerScreen.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gallery-desktop/data.js
try { (() => {
/* Fake library data. Imagery is placeholder photography from picsum.photos —
   swap for real product imagery when available. */
(function () {
  const seed = n => 'https://picsum.photos/seed/lumina-' + n + '/900/900';
  const SOURCES = ['device', 'onedrive', 'gdrive', 'device', 'onedrive'];
  const PLACES = ['Lisbon, Portugal', 'Alentejo', 'Porto', 'Home', 'Serra da Estrela'];
  const MONTHS = [{
    label: 'July 2026',
    count: 18
  }, {
    label: 'June 2026',
    count: 18
  }, {
    label: 'May 2026',
    count: 12
  }];
  let id = 0;
  const PHOTOS = MONTHS.flatMap((m, mi) => Array.from({
    length: m.count
  }, (_, i) => {
    id += 1;
    return {
      id: id,
      src: seed(id),
      month: m.label,
      day: i % 27 + 1,
      date: i % 27 + 1 + ' ' + m.label,
      place: PLACES[id % PLACES.length],
      source: SOURCES[id % SOURCES.length],
      raw: id % 9 === 0,
      heic: id % 7 === 0,
      video: id % 11 === 0,
      duration: '0:' + (12 + id % 40),
      favorite: id % 6 === 0,
      exif: {
        camera: id % 3 ? 'Pixel 9 Pro' : 'Fujifilm X-T5',
        lens: id % 3 ? '24 mm' : '35 mm f/1.4',
        aperture: id % 3 ? 'f/1.7' : 'f/2.0',
        shutter: '1/' + (125 + id % 5 * 125) + 's',
        iso: 'ISO ' + 100 * (1 + id % 4),
        size: (2.4 + id % 9 / 10).toFixed(1) + ' MB',
        dim: '4032 × 3024'
      }
    };
  }));
  const ALBUMS = [{
    title: 'Summer in Lisbon',
    count: 128,
    cover: seed(3),
    chip: 'OneDrive'
  }, {
    title: 'Ana & Mira',
    count: 412,
    cover: seed(9),
    chip: null
  }, {
    title: 'Serra da Estrela',
    count: 64,
    cover: seed(14),
    chip: 'Google Drive'
  }, {
    title: 'Screenshots',
    count: 4210,
    cover: seed(21),
    chip: 'Local'
  }, {
    title: 'Film scans',
    count: 96,
    cover: seed(27),
    chip: 'Dropbox'
  }, {
    title: 'Favourites',
    count: 318,
    cover: seed(33),
    chip: null
  }];
  window.LM_DATA = {
    PHOTOS: PHOTOS,
    ALBUMS: ALBUMS,
    MONTHS: MONTHS
  };
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-desktop/data.js", error: String((e && e.message) || e) }); }

// ui_kits/gallery-mobile/MobileApp.jsx
try { (() => {
const {
  Toolbar,
  IconButton,
  Button,
  Badge,
  SearchField,
  SegmentedControl,
  PhotoTile,
  AlbumCard,
  TabBar,
  GlassPanel,
  CloudSourceRow,
  StorageMeter,
  Switch,
  ProgressBar,
  Icon
} = window.LuminaDesignSystem_f3b91c;
const {
  useState
} = React;

/* ---------- device frame ---------- */
function Device({
  width,
  height = 780,
  label,
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: width,
      height: height,
      flex: 'none',
      position: 'relative',
      borderRadius: 34,
      background: 'var(--gray-900)',
      padding: 7,
      boxShadow: 'var(--shadow-xl)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      borderRadius: 27,
      background: 'var(--bg-canvas)',
      backgroundImage: 'var(--bg-mesh)',
      display: 'flex',
      flexDirection: 'column'
    }
  }, children)), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-caption)',
      color: 'var(--text-muted)'
    }
  }, label));
}
function StatusBar({
  dark
}) {
  const c = dark ? 'var(--text-on-media)' : 'var(--text-primary)';
  return /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 'none',
      height: 28,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 16px',
      color: c,
      font: 'var(--type-label-sm)'
    }
  }, /*#__PURE__*/React.createElement("span", null, "9:41"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'flex',
      gap: 5,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "signal",
    size: 13
  }), /*#__PURE__*/React.createElement(Icon, {
    name: "wifi",
    size: 13
  }), /*#__PURE__*/React.createElement(Icon, {
    name: "battery-full",
    size: 15
  })));
}

/* ---------- screens ---------- */
function MobileLibrary({
  photos,
  narrow,
  selection,
  onSelect,
  onOpen,
  query,
  onQuery,
  scope,
  onScope
}) {
  const sel = Object.keys(selection).length;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    radius: "0",
    style: {
      flex: 'none',
      borderLeft: 0,
      borderRight: 0,
      borderTop: 0,
      padding: narrow ? '6px 10px 10px' : '6px 14px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      boxShadow: 'none',
      zIndex: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: narrow ? 'var(--type-title-sm)' : 'var(--type-title-md)',
      letterSpacing: 'var(--tracking-title)'
    }
  }, "Photos"), /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, photos.length), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "cloud-upload",
    label: "Back up now",
    size: "lg"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "more-horizontal",
    label: "More",
    size: "lg"
  })), /*#__PURE__*/React.createElement(SearchField, {
    value: query,
    onChange: e => onQuery(e.target.value),
    onClear: () => onQuery(''),
    placeholder: narrow ? 'Search' : 'Search photos, people, places'
  }), /*#__PURE__*/React.createElement(SegmentedControl, {
    value: scope,
    onChange: onScope,
    style: {
      alignSelf: 'flex-start'
    },
    items: narrow ? [{
      value: 'all',
      label: 'All'
    }, {
      value: 'fav',
      label: 'Fav'
    }] : [{
      value: 'all',
      label: 'All photos'
    }, {
      value: 'fav',
      label: 'Favourites'
    }, {
      value: 'cloud',
      label: 'Cloud'
    }]
  })), /*#__PURE__*/React.createElement("div", {
    className: "lm-scroll",
    style: {
      flex: 1,
      minHeight: 0,
      padding: narrow ? '10px 10px 96px' : '12px 14px 104px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      font: 'var(--type-label-sm)',
      color: 'var(--text-muted)',
      margin: '2px 0 8px'
    }
  }, "July 2026"), /*#__PURE__*/React.createElement("div", {
    className: "lm-photogrid",
    style: {
      '--tile-min': narrow ? '84px' : '104px',
      gap: 'var(--grid-gap-tight)'
    }
  }, photos.map(p => /*#__PURE__*/React.createElement(PhotoTile, {
    key: p.id,
    src: p.src,
    alt: p.place,
    selectable: true,
    selected: !!selection[p.id],
    onToggleSelect: () => onSelect(p.id),
    onOpen: () => onOpen(p.id),
    favorite: p.favorite,
    duration: p.video ? p.duration : undefined,
    badges: p.raw ? ['RAW'] : []
  })))), sel ? /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    radius: "var(--radius-pill)",
    style: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 84,
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      padding: '6px 8px 6px 14px',
      zIndex: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-label-sm)'
    }
  }, sel), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "star",
    label: "Favourite",
    size: "lg"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "share-2",
    label: "Share",
    size: "lg"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "folder-plus",
    label: "Add to album",
    size: "lg"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "trash-2",
    label: "Delete",
    size: "lg"
  })) : null);
}
function MobileAlbums({
  albums,
  narrow
}) {
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    radius: "0",
    style: {
      flex: 'none',
      borderLeft: 0,
      borderRight: 0,
      borderTop: 0,
      padding: '8px 14px 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      boxShadow: 'none'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-title-md)',
      letterSpacing: 'var(--tracking-title)'
    }
  }, "Albums"), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "plus",
    label: "New album",
    size: "lg"
  })), /*#__PURE__*/React.createElement("div", {
    className: "lm-scroll",
    style: {
      flex: 1,
      minHeight: 0,
      padding: '12px 14px 104px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: narrow ? '1fr' : '1fr 1fr',
      gap: 14
    }
  }, albums.map(a => /*#__PURE__*/React.createElement(AlbumCard, {
    key: a.title,
    cover: a.cover,
    title: a.title,
    count: a.count,
    chip: a.chip || undefined,
    layout: "overlay"
  })))));
}
function MobileSources({
  narrow
}) {
  const [auto, setAuto] = useState(true);
  const [mobile, setMobile] = useState(false);
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    radius: "0",
    style: {
      flex: 'none',
      borderLeft: 0,
      borderRight: 0,
      borderTop: 0,
      padding: '8px 14px 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      boxShadow: 'none'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-title-md)',
      letterSpacing: 'var(--tracking-title)'
    }
  }, "Sources"), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "refresh-cw",
    label: "Sync all",
    size: "lg"
  })), /*#__PURE__*/React.createElement("div", {
    className: "lm-scroll",
    style: {
      flex: 1,
      minHeight: 0,
      padding: '12px 14px 104px',
      display: 'flex',
      flexDirection: 'column',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(ProgressBar, {
    label: "Backing up to OneDrive",
    valueLabel: "18 of 42",
    value: 43,
    tone: "var(--provider-onedrive)"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "device",
    name: "This device",
    meta: narrow ? '8 214 photos' : '8 214 photos · 3 folders',
    status: "connected",
    statusLabel: "Indexed"
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "onedrive",
    name: "OneDrive",
    meta: narrow ? '12 480 photos' : 'ana@outlook.com · 12 480 photos',
    status: "connected"
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "gdrive",
    name: "Google Drive",
    meta: "Uploading 18 of 42",
    status: "syncing"
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "dropbox",
    name: "Dropbox",
    meta: "Last synced 6 days ago",
    status: "error",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "soft",
      size: "sm"
    }, "Fix")
  }), /*#__PURE__*/React.createElement(CloudSourceRow, {
    provider: "icloud",
    name: "iCloud Photos",
    status: "off",
    action: /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "sm",
      icon: "plus"
    }, "Add")
  })), /*#__PURE__*/React.createElement(GlassPanel, {
    level: "flat",
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement(StorageMeter, {
    label: "OneDrive",
    total: 1024,
    showLegend: !narrow,
    segments: [{
      label: 'Photos',
      value: 412,
      color: 'var(--provider-onedrive)'
    }, {
      label: 'Videos',
      value: 180,
      color: 'var(--azure-300)'
    }]
  }), /*#__PURE__*/React.createElement(Switch, {
    label: "Back up automatically",
    checked: auto,
    onChange: () => setAuto(!auto)
  }), /*#__PURE__*/React.createElement(Switch, {
    label: "Use mobile data",
    description: "Uses your data plan off Wi-Fi",
    checked: mobile,
    onChange: () => setMobile(!mobile)
  }))));
}
Object.assign(window, {
  Device,
  StatusBar,
  MobileLibrary,
  MobileAlbums,
  MobileSources
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-mobile/MobileApp.jsx", error: String((e && e.message) || e) }); }

// ui_kits/gallery-mobile/MobileViewer.jsx
try { (() => {
const {
  IconButton,
  Button,
  Badge,
  GlassPanel,
  Slider,
  SegmentedControl,
  Icon
} = window.LuminaDesignSystem_f3b91c;
const {
  useState
} = React;
function MobileViewer({
  photo,
  onClose,
  onStep,
  narrow
}) {
  const [sheet, setSheet] = useState(null); /* null | 'info' | 'edit' */
  const [vals, setVals] = useState({
    exposure: 14,
    contrast: 8,
    warmth: -6
  });
  const set = (k, v) => setVals(s => ({
    ...s,
    [k]: v
  }));
  const css = 'brightness(' + (1 + vals.exposure / 260) + ') contrast(' + (1 + vals.contrast / 200) + ')';
  return /*#__PURE__*/React.createElement("div", {
    "data-theme": "dark",
    style: {
      position: 'absolute',
      inset: 0,
      background: 'var(--surface-media)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 20
    }
  }, /*#__PURE__*/React.createElement(StatusBar, {
    dark: true
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      padding: '4px 8px 8px'
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "chevron-left",
    label: "Back",
    variant: "onMedia",
    size: "lg",
    onClick: onClose
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-label-md)',
      color: 'var(--text-on-media)'
    }
  }, photo.date), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-caption)',
      color: 'var(--text-on-media-muted)'
    }
  }, photo.place)), narrow ? null : /*#__PURE__*/React.createElement(Badge, {
    tone: "onMedia",
    pill: true
  }, photo.raw ? 'RAW' : 'HEIC'), /*#__PURE__*/React.createElement(IconButton, {
    icon: "more-vertical",
    label: "More",
    variant: "onMedia",
    size: "lg"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minHeight: 0,
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      padding: 8
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: photo.src,
    alt: "",
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      filter: sheet === 'edit' ? css : 'none'
    }
  }), sheet ? null : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(IconButton, {
    icon: "chevron-left",
    label: "Previous",
    variant: "onMedia",
    size: "lg",
    round: true,
    onClick: () => onStep(-1),
    style: {
      position: 'absolute',
      left: 8,
      top: '50%',
      marginTop: -22
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "chevron-right",
    label: "Next",
    variant: "onMedia",
    size: "lg",
    round: true,
    onClick: () => onStep(1),
    style: {
      position: 'absolute',
      right: 8,
      top: '50%',
      marginTop: -22
    }
  }))), sheet === 'info' ? /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    radius: "var(--radius-sheet)",
    style: {
      position: 'absolute',
      left: 8,
      right: 8,
      bottom: 8,
      padding: 16,
      zIndex: 8,
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-title-sm)',
      flex: 1
    }
  }, "Photo info"), /*#__PURE__*/React.createElement(IconButton, {
    icon: "x",
    label: "Close info",
    onClick: () => setSheet(null)
  })), [['Camera', photo.exif.camera], ['Lens', photo.exif.lens], ['Aperture', photo.exif.aperture], ['Shutter', photo.exif.shutter], ['ISO', photo.exif.iso], ['Size', photo.exif.size + ' · ' + photo.exif.dim]].map(([k, v]) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-body-sm)',
      color: 'var(--text-muted)'
    }
  }, k), /*#__PURE__*/React.createElement("span", {
    style: {
      font: 'var(--type-mono-sm)'
    }
  }, v)))) : null, sheet === 'edit' ? /*#__PURE__*/React.createElement(GlassPanel, {
    level: "strong",
    padding: "none",
    radius: "var(--radius-sheet)",
    style: {
      position: 'absolute',
      left: 8,
      right: 8,
      bottom: 8,
      padding: 16,
      zIndex: 8,
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(SegmentedControl, {
    value: "adjust",
    onChange: () => {},
    items: [{
      value: 'adjust',
      label: 'Adjust'
    }, {
      value: 'filters',
      label: 'Filters'
    }, {
      value: 'crop',
      label: 'Crop'
    }]
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    size: "sm",
    icon: "check",
    onClick: () => setSheet(null)
  }, "Save")), /*#__PURE__*/React.createElement(Slider, {
    label: "Exposure",
    bipolar: true,
    min: -100,
    max: 100,
    value: vals.exposure,
    onChange: e => set('exposure', +e.target.value)
  }), /*#__PURE__*/React.createElement(Slider, {
    label: "Contrast",
    bipolar: true,
    min: -100,
    max: 100,
    value: vals.contrast,
    onChange: e => set('contrast', +e.target.value)
  }), /*#__PURE__*/React.createElement(Slider, {
    label: "Warmth",
    bipolar: true,
    min: -100,
    max: 100,
    value: vals.warmth,
    onChange: e => set('warmth', +e.target.value)
  })) : null, sheet ? null : /*#__PURE__*/React.createElement(GlassPanel, {
    level: "dim",
    padding: "none",
    radius: "var(--radius-pill)",
    style: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 14,
      display: 'flex',
      justifyContent: 'space-around',
      padding: 6,
      zIndex: 6
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "share-2",
    label: "Share",
    variant: "onMedia",
    size: "lg"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "star",
    label: "Favourite",
    variant: "onMedia",
    size: "lg",
    active: photo.favorite
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "sliders-horizontal",
    label: "Edit",
    variant: "onMedia",
    size: "lg",
    onClick: () => setSheet('edit')
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "info",
    label: "Info",
    variant: "onMedia",
    size: "lg",
    onClick: () => setSheet('info')
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "trash-2",
    label: "Delete",
    variant: "onMedia",
    size: "lg"
  })));
}
Object.assign(window, {
  MobileViewer
});
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/gallery-mobile/MobileViewer.jsx", error: String((e && e.message) || e) }); }

__ds_ns.CloudSourceRow = __ds_scope.CloudSourceRow;

__ds_ns.StorageMeter = __ds_scope.StorageMeter;

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.GlassPanel = __ds_scope.GlassPanel;

__ds_ns.Icon = __ds_scope.Icon;

__ds_ns.IconButton = __ds_scope.IconButton;

__ds_ns.ProgressBar = __ds_scope.ProgressBar;

__ds_ns.Toast = __ds_scope.Toast;

__ds_ns.Checkbox = __ds_scope.Checkbox;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.SearchField = __ds_scope.SearchField;

__ds_ns.SegmentedControl = __ds_scope.SegmentedControl;

__ds_ns.Select = __ds_scope.Select;

__ds_ns.Slider = __ds_scope.Slider;

__ds_ns.Switch = __ds_scope.Switch;

__ds_ns.AlbumCard = __ds_scope.AlbumCard;

__ds_ns.PhotoTile = __ds_scope.PhotoTile;

__ds_ns.NavItem = __ds_scope.NavItem;

__ds_ns.TabBar = __ds_scope.TabBar;

__ds_ns.Toolbar = __ds_scope.Toolbar;

})();
