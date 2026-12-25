import type { CSSProperties, ReactNode } from 'react';
import { SegmentedControl, SpecSheet } from 'design-system';
import { useSettings } from '../settings/SettingsContext';
import { useShellMode } from '../lib/breakpoint';
import { isRunningInTauri } from '../lib/isTauri';
import { getShellBridge } from '../photo-source/androidShellSource';

/**
 * Settings screen (settings-screen spec AC2/AC3/AC8/AC14, tech-plan D9; approved mockups
 * mockups.html §2 "SETTINGS" v2.1 — real DS markup, composed from the barrel like every other
 * screen). Three sections: Appearance (Style × Mode), Library (grid density, desktop shell only
 * — AC14 hides rather than disables it on mobile shells where density does nothing), About
 * (SpecSheet: App / Version / Channel).
 *
 * Layout mirrors the mockup's `.setcol` / `.sec-h` / `.row` rules with token values inline:
 * a 600px content column (mockups v2.1 measured value; ux-design.md's earlier 720px sketch was
 * superseded by the approved frame), horizontal label-left/control-right rows with hairline
 * rules that stack on the mobile shell. Rows and headings are app-local layout elements per the
 * UX hierarchy ("app-local layout row — NOT a new DS component"); only SegmentedControl and
 * SpecSheet come from the design system.
 *
 * Every change applies immediately through the settings context (AC4's setters — no Apply
 * button); Mode=Auto states its resolved mode in words so an apparently-ignored click isn't one.
 */

const COLUMN: CSSProperties = {
  width: '100%',
  maxWidth: 'calc(600px + 2 * var(--space-8))',
  margin: '0 auto',
  padding: 'var(--space-8)',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
};

function SectionHeading({ children, first }: { children: ReactNode; first?: boolean }) {
  // The mockup's .sec-h eyebrow: overline type, wide caps tracking, uppercase, faint ink.
  return (
    <h3
      style={{
        font: 'var(--type-overline)',
        letterSpacing: 'var(--tracking-caps)',
        textTransform: 'uppercase',
        color: 'var(--text-faint)',
        margin: first ? '0 0 4px' : '26px 0 4px',
      }}
    >
      {children}
    </h3>
  );
}

function SettingRow({
  label,
  helper,
  helperId,
  stacked,
  last,
  children,
}: {
  label: string;
  /** Secondary line under the label (the mockup's .row-help). */
  helper?: string;
  /** DOM id for the helper element, so a control can point at it via aria-describedby. */
  helperId?: string;
  /** Mobile-shell layout: label above control (the mockup's .row-stack). */
  stacked?: boolean;
  /** Drops the hairline rule on a section's final row (.row:last-of-type). */
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
        justifyContent: 'space-between',
        gap: stacked ? 'var(--space-2)' : 'var(--space-4)',
        padding: 'var(--space-3) 0',
        borderBottom: last ? 'none' : '1px solid var(--stroke-hairline)',
      }}
    >
      <span style={{ font: 'var(--type-label-md)', color: 'var(--text-primary)' }}>
        {label}
        {helper ? (
          <small
            id={helperId}
            style={{
              display: 'block',
              font: 'var(--type-caption)',
              color: 'var(--text-muted)',
              marginTop: 3,
              whiteSpace: 'pre-line',
            }}
          >
            {helper}
          </small>
        ) : null}
      </span>
      {children}
    </div>
  );
}

export function SettingsScreen() {
  const { style, mode, resolvedMode, density, setStyle, setMode, setDensity } = useSettings();
  const desktopShell = useShellMode() !== 'mobile';

  // UX §3: Auto names its resolution in words — "an apparently ignored click" must not be one.
  const modeHelper =
    mode === 'auto' ? `Auto — following your OS (${resolvedMode})` : 'Auto follows your operating system';

  return (
    <div style={{ flex: 1, minWidth: 0, overflowY: 'auto' }} data-testid="settings-screen">
      <div style={COLUMN}>
        <SectionHeading first>Appearance</SectionHeading>
        <SettingRow label="Style">
          <SegmentedControl
            ariaLabel="Style"
            value={style}
            onChange={(value) => setStyle(value as typeof style)}
            items={[
              { value: 'classic', label: 'Classic' },
              { value: 'editorial', label: 'Editorial' },
            ]}
          />
        </SettingRow>
        <SettingRow label="Mode" helper={modeHelper} helperId="settings-mode-help" last>
          <SegmentedControl
            ariaLabel="Mode"
            describedBy="settings-mode-help"
            value={mode}
            onChange={(value) => setMode(value as typeof mode)}
            items={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'auto', label: 'Auto' },
            ]}
          />
        </SettingRow>

        {desktopShell ? (
          <>
            {/* AC14: density is a desktop-shell preference — hidden entirely on the mobile shell,
             * whose tile sizes are breakpoint-fixed by design. */}
            <SectionHeading>Library</SectionHeading>
            <SettingRow label="Grid size" last>
              <SegmentedControl
                ariaLabel="Grid size"
                value={density}
                onChange={(value) => setDensity(value as typeof density)}
                items={[
                  { value: 's', label: 'S' },
                  { value: 'm', label: 'M' },
                  { value: 'l', label: 'L' },
                ]}
              />
            </SettingRow>
          </>
        ) : null}

        {/* OQ2 resolved minimal: exactly three rows — App, build version (vite define, no runtime
         * fetch), channel. */}
        <SectionHeading>About</SectionHeading>
        <SpecSheet
          rows={[
            { label: 'App', value: 'Flux Gallery' },
            {
              label: 'Version',
              value: <span style={{ font: 'var(--type-mono-sm)' }}>{__APP_VERSION__}</span>,
            },
            { label: 'Channel', value: getShellBridge() ? 'Android app' : isRunningInTauri() ? 'Tauri desktop' : 'Browser PWA' },
          ]}
        />
      </div>
    </div>
  );
}
