// Barrel entry point for consuming design-system/ as ES modules (Vite/Node resolution).
// This is what _adherence.oxlintrc.json's "Import design-system components from 'index.js',
// not component internals" rule already assumes exists. The click-through prototypes
// (ui_kits/, _ds_bundle.js) use a separate CDN/Babel-standalone global-namespace mechanism —
// this file is for a real bundler consuming the same 21 source files directly.

export { CloudSourceRow } from './components/cloud/CloudSourceRow';
export { StorageMeter } from './components/cloud/StorageMeter';
export { Badge } from './components/core/Badge';
export { Button } from './components/core/Button';
export { GlassPanel } from './components/core/GlassPanel';
export { Icon } from './components/core/Icon';
export { IconButton } from './components/core/IconButton';
export { SpecSheet } from './components/core/SpecSheet';
export { useRevealOnScroll } from './components/core/useRevealOnScroll';
export { ProgressBar } from './components/feedback/ProgressBar';
export { Toast } from './components/feedback/Toast';
export { Checkbox } from './components/forms/Checkbox';
export { Input } from './components/forms/Input';
export { SearchField } from './components/forms/SearchField';
export { SegmentedControl } from './components/forms/SegmentedControl';
export { Select } from './components/forms/Select';
export { Slider } from './components/forms/Slider';
export { Switch } from './components/forms/Switch';
export { AlbumCard } from './components/media/AlbumCard';
export { PhotoTile } from './components/media/PhotoTile';
export { WallGrid } from './components/media/WallGrid';
export { NavItem } from './components/navigation/NavItem';
export { TabBar } from './components/navigation/TabBar';
export { Toolbar } from './components/navigation/Toolbar';
