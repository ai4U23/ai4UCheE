// Phase 23 — Phone Tools Disclosure (R8 ak-fix masthead round):
// The shell header's tertiary tools (Charts verifier, Calc Sheet, Guide, Share) collapse
// behind one ▾ pill on phone viewports (≤767px matchMedia) so the masthead honors the
// DESIGN.md "compact 36px header buttons" intent and the REVIEW.md ≤165px gate. In jsdom
// (no matchMedia) the same nodes render inline — desktop DOM and existing testid-clicking
// tests are untouched. Nodes are never duplicated across the breakpoint.
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ShellToolsDisclosure } from '../components/shell/tools-disclosure';

function mountTools(): void {
  render(
    <ShellToolsDisclosure toggleLabel="Tools">
      <button type="button" data-testid="export-calc-sheet-btn">Calc Sheet</button>
      <button type="button" data-testid="open-showcase-guide-btn">Guide</button>
    </ShellToolsDisclosure>,
  );
}

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  if (originalMatchMedia) window.matchMedia = originalMatchMedia;
  else delete (window as { matchMedia?: unknown }).matchMedia;
});

describe('Phase 23 — ShellToolsDisclosure', () => {
  it('Test 1 (jsdom / desktop default): children render inline, no toggle, single instance per testid', () => {
    delete (window as { matchMedia?: unknown }).matchMedia; // jsdom default: no matchMedia
    mountTools();
    expect(screen.queryByTestId('shell-tools-toggle-btn')).toBeNull();
    expect(screen.getAllByTestId('export-calc-sheet-btn')).toHaveLength(1);
    expect(screen.getByTestId('export-calc-sheet-btn').textContent).toBe('Calc Sheet');
  });

  it('Test 2 (phone matchMedia): disclosure replaces the inline row, aria-expanded toggles, children stay mounted in one instance', () => {
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 767px)',
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    mountTools();
    const toggle = screen.getByTestId('shell-tools-toggle-btn');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    // Closed container uses the house zero-surface class; children exist in the DOM.
    const calc = screen.getAllByTestId('export-calc-sheet-btn');
    expect(calc).toHaveLength(1);
    expect(calc[0].closest('.studio-drawer-collapsed')).not.toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(calc[0].closest('.shell-tools-popover')).not.toBeNull();
    expect(calc[0].closest('.shell-tools-popover')!.getAttribute('role')).toBe('group');
  });

  it('Test 3 (matchMedia desktop): identical to jsdom default — inline fragment, no disclosure chrome', () => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    mountTools();
    expect(screen.queryByTestId('shell-tools-toggle-btn')).toBeNull();
    expect(screen.getAllByTestId('open-showcase-guide-btn')).toHaveLength(1);
  });

  it('Test 4 (R8 a11y ticket): Escape closes the open disclosure', () => {
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 767px)',
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    mountTools();
    const toggle = screen.getByTestId('shell-tools-toggle-btn');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent(window, new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
