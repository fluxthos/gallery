import type { CSSProperties, ReactNode } from 'react';

/** Glass command bar: app header, viewer chrome, editor tool rail.
 */
export interface ToolbarProps {
  children?: ReactNode;
  /** strong (default, app chrome) | default | soft | dim (over photography). */
  variant?: 'strong' | 'default' | 'soft' | 'dim';
  /** Square the corners and drop side borders — for a bar pinned to an edge. */
  flush?: boolean;
  /** Leading title text. */
  title?: string;
  className?: string;
  style?: CSSProperties;
}
export interface ToolbarComponent {
  (props: ToolbarProps): JSX.Element;
  /** A cluster of controls with tight internal spacing, e.g. leading icon buttons. */
  Group(props: { children?: ReactNode; className?: string }): JSX.Element;
  /** Pushes everything after it to the trailing edge (`flex: 1`). */
  Spacer(): JSX.Element;
  /** 1px vertical rule between control clusters. */
  Divider(): JSX.Element;
}
// Toolbar.Group/.Spacer/.Divider are real static properties on the Toolbar.jsx function
// (`Toolbar.Group = function ToolbarGroup(...)`, etc.) — this type just declares what was
// already true at runtime but missing from this file, so `<Toolbar.Group>` typechecks (found
// while building core-photo-library's real screens; the click-through prototypes never
// typechecked this file, only ran it as plain JS).
export const Toolbar: ToolbarComponent;
