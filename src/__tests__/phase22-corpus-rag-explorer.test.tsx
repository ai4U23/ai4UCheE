// Phase 22 Vitest suite: WB5 6-book FTS5/Table Explorer, Stage 3-4 Fogler Evidence & EN/VI copy (< 160 LOC).
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PersonaThemeProvider } from '../context/persona-theme-context';
import { resetLocaleForTests } from '../lib/i18n/locale-types';
import { resetProblemSolvingStore } from '../lib/hypothesis-verification-engine';
import { PerryAtlasPdfExplorer } from '../components/workbenches/perry-atlas-pdf-explorer';
import { HypothesisTroubleshootingBoard } from '../components/shell/hypothesis-troubleshooting-board';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  resetLocaleForTests('en');
  resetProblemSolvingStore();
});

function mockSidecarFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/v1/textbooks/stats')) {
      return new Response(JSON.stringify({
        source_mode: 'fts5', total_chunks: 10760, table_chunks: 2073,
        books: [{ book_id: 'svna-9e', short_title: 'SVNA 9th Ed.', chunk_count: 42, table_count: 13, coverage_note: 'Excerpt on disk (37 pages)' }],
      }), { status: 200 });
    }
    if (url.includes('/api/v1/textbooks/tables')) {
      return new Response(JSON.stringify({
        source_mode: 'fts5', query: 'vapor', book_id: 'all',
        results: [{
          book_id: 'perry-9e', short_title: "Perry's 9th Ed.", table_ref: 'TABLE 2-8',
          title: 'Vapor Pressure of Inorganic and Organic Liquids', columns: ['Compound', 'T_{min} (^{\\circ}C)', 'A \\cdot B'],
          row_count: 12, pdf_page: 88, page_end: 88, sec_page: '2-53', chunk_id: 'perry-9e-s0004:c12',
          preview: 'Water | -40 | 73.6', citation: "[Perry's 9th Ed., TABLE 2-8, Sec-Page 2-53 (PDF p. 88)]",
        }],
      }), { status: 200 });
    }
    if (url.includes('/api/v1/textbooks/search')) {
      return new Response(JSON.stringify({
        source_mode: 'fts5',
        results: [
          { book_id: 'perry-9e', short_title: "Perry's 9th Ed.", sec_page: '2-53', pdf_page: 88, has_table: true, chunk_id: 'perry-9e-s0004:c12', citation: "[Perry's 9th Ed., 'DIPPR Eq. 101', PDF p. 88]", snippet: 'Vapor pressure correlation coefficients Table 2-8' },
          { book_id: 'seader-4e', short_title: 'Seader 4th Ed.', sec_page: null, pdf_page: 219, has_table: false, chunk_id: 'seader-4e-s0011:c3', citation: "[Seader 4th Ed., 'McCabe-Thiele', PDF p. 219]", snippet: 'Graphical stage stepping and q-line feed thermal condition' },
        ],
      }), { status: 200 });
    }
    return new Response(JSON.stringify({ results: [] }), { status: 200 });
  });
}

describe('Phase 22 — 6-Book FTS5 Explorer & Fogler Stage 3-4 Evidence Binding', () => {
  it('renders live FTS5 stats, per-book facets, Perry-only Crop gating, and Structured Tables view', async () => {
    vi.stubGlobal('fetch', mockSidecarFetch());
    render(
      <PersonaThemeProvider>
        <PerryAtlasPdfExplorer activeSecNum={2} activeSecPage="2-53" activePdfPage={88} onSelectSecPage={vi.fn()} />
      </PersonaThemeProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('corpus-source-mode-badge').textContent).toMatch(/10,760/));
    expect(screen.getAllByTestId('corpus-book-filter')[0].querySelectorAll('option')).toHaveLength(7);
    const hits = await screen.findAllByTestId('multi-book-corpus-hit');
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByTestId(/^corpus-hit-crop-/)).toHaveLength(1);
    expect(screen.getByTestId('corpus-hit-crop-2-53')).toBeTruthy();

    fireEvent.click(screen.getByTestId('corpus-facet-svna-9e'));
    await waitFor(() => expect(screen.getByTestId('corpus-svna-excerpt-badge').textContent).toMatch(/37 pages/));

    fireEvent.click(screen.getByTestId('corpus-facet-all'));
    fireEvent.click(screen.getByTestId('corpus-view-tables-btn'));
    await waitFor(() => expect(screen.getByTestId('corpus-table-hit').textContent).toMatch(/TABLE 2-8/));
  });

  it('shows Fogler prose-only note in Tables tab and degrades gracefully offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    render(
      <PersonaThemeProvider>
        <PerryAtlasPdfExplorer activeSecNum={6} activeSecPage="6-10" activePdfPage={429} onSelectSecPage={vi.fn()} />
      </PersonaThemeProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('corpus-source-mode-badge').textContent).toMatch(/Built-In Index/i));
    fireEvent.click(screen.getByTestId('corpus-facet-fogler-7e'));
    fireEvent.click(screen.getByTestId('corpus-view-tables-btn'));
    await waitFor(() => expect(screen.getByTestId('corpus-fogler-tables-note')).toBeTruthy());
  });

  it('opens inline 6-Book Stage 3-4 verification inside HypothesisTroubleshootingBoard in VI & EN', async () => {
    vi.stubGlobal('fetch', mockSidecarFetch());
    render(
      <PersonaThemeProvider initialLocale="vi">
        <HypothesisTroubleshootingBoard workbenchId="wb3-hydraulics" />
      </PersonaThemeProvider>,
    );
    const btn = screen.getByTestId('verify-6book-evidence-btn');
    expect(btn.textContent).toMatch(/Đối chiếu Kho 6 Giáo trình/);
    fireEvent.click(btn);
    await waitFor(() => expect(screen.getAllByTestId('stage4-corpus-evidence-hit').length).toBeGreaterThanOrEqual(1));

    cleanup();
    render(
      <PersonaThemeProvider initialLocale="en">
        <HypothesisTroubleshootingBoard workbenchId="wb3-hydraulics" />
      </PersonaThemeProvider>,
    );
    expect(screen.getByTestId('verify-6book-evidence-btn').textContent).toMatch(/Verify in 6-Book Corpus/);
  });
});
