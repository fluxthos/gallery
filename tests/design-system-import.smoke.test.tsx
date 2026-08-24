import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge, Button, GlassPanel } from 'design-system';

// Proves the design-system consumption architecture actually works end-to-end: the
// index.js/.d.ts barrel resolves through Vite + TypeScript, styles.css imports without
// erroring, and a real design-system component renders through the app's own import path —
// not just documented as a plan. See tech-plan.md "Design-system consumption architecture."
describe('design-system consumption (barrel import)', () => {
  it('renders a design-system component imported via the index.js/.d.ts barrel', () => {
    render(
      <GlassPanel>
        <Button variant="primary">Back up now</Button>
        <Badge tone="neutral">42</Badge>
      </GlassPanel>,
    );
    expect(screen.getByRole('button', { name: 'Back up now' })).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });
});
