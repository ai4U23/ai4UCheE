// Full-Book Perry's 9th Ed. Back-of-Book Index (pp. 2244..2274) + 6-Book FTS5 Corpus & Table Explorer (< 165 LOC).
import React, { useCallback, useEffect, useState } from 'react';
import {
  cropPerryPageAction, fetchCorpusStatsWithFallback, searchMultiBookCorpusWithFallback,
  searchPerryIndexWithFallback, searchTextbookTablesWithFallback,
  type CorpusStatsResponse, type MultiBookSearchHit, type PerryIndexHit, type TextbookTableHit,
} from '../../actions/search-perry-pdf';
import { usePersonaTheme } from '../../context/persona-theme-context';
import { useAgentSelectable } from '../../hooks/use-agent-selectable';
import { getCorpusExplorerCopy } from '../../lib/i18n/vi-corpus-explorer';
import { getUiSubcomponentCopy } from '../../lib/i18n/vi-ui-subcomponents';
import { TEXTBOOK_CORPUS_CATALOG } from '../../lib/textbook-corpus-registry';
import { CorpusSearchResultsPanel } from './corpus-search-results-panel';
import { CorpusTableResultsPanel } from './corpus-table-results-panel';

export interface PerryAtlasPdfExplorerProps {
  activeSecNum: number; activeSecPage: string; activePdfPage: number;
  onSelectSecPage: (secNum: number, secPage: string) => void;
}

export const PerryAtlasPdfExplorer: React.FC<PerryAtlasPdfExplorerProps> = ({
  activeSecNum, activeSecPage, activePdfPage, onSelectSecPage,
}) => {
  const { locale } = usePersonaTheme();
  const [query, setQuery] = useState<string>('relief');
  const [bookFilter, setBookFilter] = useState<string>('all');
  const [tablesOnly, setTablesOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'passages' | 'tables'>('passages');
  const [hits, setHits] = useState<PerryIndexHit[]>([]);
  const [corpusHits, setCorpusHits] = useState<MultiBookSearchHit[]>([]);
  const [tableHits, setTableHits] = useState<TextbookTableHit[]>([]);
  const [corpusStats, setCorpusStats] = useState<CorpusStatsResponse | null>(null);
  const [cropDataUri, setCropDataUri] = useState<string | null>(null);
  const [cropStatus, setCropStatus] = useState<string>('');

  const pageSelect = useAgentSelectable(
    'figure', `perry-atlas-page-${activeSecPage}`,
    `Perry's 9th Ed. Sec ${activeSecNum} Page ${activeSecPage} (PDF p. ${activePdfPage})`,
    { secNum: activeSecNum, secPage: activeSecPage, pdfPage: activePdfPage },
  );

  useEffect(() => {
    let cancelled = false;
    fetchCorpusStatsWithFallback().then((stats) => { if (!cancelled) setCorpusStats(stats); });
    return () => { cancelled = true; };
  }, []);

  const runSearch = useCallback(async (isCancelled?: () => boolean) => {
    const indexPromise = searchPerryIndexWithFallback(query);
    if (viewMode === 'tables') {
      const [res, tRes] = await Promise.all([indexPromise, searchTextbookTablesWithFallback(query, bookFilter)]);
      if (isCancelled?.()) return;
      setHits(res);
      setTableHits(tRes.results);
      return;
    }
    const [res, cRes] = await Promise.all([indexPromise, searchMultiBookCorpusWithFallback(query, bookFilter, tablesOnly)]);
    if (isCancelled?.()) return;
    setHits(res);
    setCorpusHits(cRes);
  }, [query, bookFilter, tablesOnly, viewMode]);

  useEffect(() => {
    let cancelled = false;
    void runSearch(() => cancelled);
    return () => { cancelled = true; };
  }, [runSearch]);

  const handleLoadCrop = async (secPageToCrop: string) => {
    setCropStatus(`Cropping p. ${secPageToCrop}...`);
    try {
      const res = (await cropPerryPageAction.handler({ sec_page: secPageToCrop, dpi: 160 })) as {
        image_base64?: string; png_base64?: string; pdf_page_1based?: number;
      };
      const imgUri = res?.image_base64 ?? (res?.png_base64 ? `data:image/png;base64,${res.png_base64}` : undefined);
      setCropDataUri(imgUri ?? null);
      setCropStatus(imgUri ? `Verified PDF p. ${res.pdf_page_1based ?? activePdfPage} [Sec-Page ${secPageToCrop}]` : `Resolved Sec-Page ${secPageToCrop} (PDF p. ${activePdfPage})`);
    } catch {
      setCropStatus(`Resolved Sec-Page ${secPageToCrop} (PDF p. ${activePdfPage} · offline vector preview)`);
    }
  };

  const handleCropFromHit = (secPageToCrop: string) => {
    const secNum = Math.min(Math.max(parseInt(secPageToCrop.split('-')[0] ?? '1', 10) || 1, 1), 25);
    onSelectSecPage(secNum, secPageToCrop);
    void handleLoadCrop(secPageToCrop);
  };

  const ui = getUiSubcomponentCopy(locale);
  const copy = getCorpusExplorerCopy(locale);

  return (
    <div className="wb-panel" data-testid="perry-atlas-pdf-explorer">
      <div className="wb-toolbar">
        <div>
          <strong>{ui.atlasTitle}</strong>
          <p className="wb-subtitle">{ui.atlasActiveRef(activeSecPage, activePdfPage)}</p>
        </div>
        <div className="wb-actions-row">
          <button type="button" data-testid="perry-atlas-crop-btn" onClick={() => handleLoadCrop(activeSecPage)}>{ui.atlasCropBtn(activeSecPage)}</button>
          {cropDataUri && <button type="button" onClick={() => setCropDataUri(null)}>{ui.atlasHideCropBtn}</button>}
        </div>
      </div>

      <div className="wb-actions-row" style={{ marginBottom: '0.5rem' }}>
        <select aria-label="Filter textbook corpus" data-testid="corpus-book-filter" value={bookFilter} onChange={(e) => setBookFilter(e.target.value)} style={{ maxWidth: '100%' }}>
          <option value="all">{ui.atlasAllBooksOpt}</option>
          {TEXTBOOK_CORPUS_CATALOG.map((b) => (
            <option key={b.bookId} value={b.bookId}>{b.shortTitle} ({b.format})</option>
          ))}
        </select>
        <input
          type="text" aria-label="Search Perry Back-of-Book Index (pp. 2244-2274)" data-testid="perry-index-search-input"
          placeholder={ui.atlasSearchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)}
          style={{ flex: '1 1 160px', minWidth: 0 }}
        />
        <button type="button" data-testid="perry-index-search-btn" onClick={() => void runSearch()}>{ui.atlasSearchBtn}</button>
      </div>

      <div className="wb-actions-row" style={{ marginBottom: '0.45rem', gap: '6px' }}>
        <button type="button" data-testid="corpus-view-passages-btn" aria-pressed={viewMode === 'passages'} className={viewMode === 'passages' ? 'wb-chip active' : 'wb-chip'} onClick={() => setViewMode('passages')}>{copy.viewPassagesTab}</button>
        <button type="button" data-testid="corpus-view-tables-btn" aria-pressed={viewMode === 'tables'} className={viewMode === 'tables' ? 'wb-chip active' : 'wb-chip'} onClick={() => setViewMode('tables')}>{copy.viewTablesTab}</button>
      </div>

      {cropStatus && <p className="mono" data-testid="perry-atlas-crop-status">{cropStatus}</p>}
      {cropDataUri && (
        <div {...pageSelect.selectableProps} style={{ marginBottom: '0.5rem' }}>
          <img src={cropDataUri} alt={`Perry's 9th Ed. p. ${activeSecPage}`} data-testid="perry-atlas-crop-img" style={{ width: '100%', maxHeight: '260px', objectFit: 'contain', borderRadius: '6px' }} />
        </div>
      )}

      <div data-testid="perry-index-results-list">
        {viewMode === 'passages' && hits.slice(0, 4).map((hit, idx) => (
          <div key={`${hit.index_pdf_page}-${idx}`} className="mono" style={{ padding: '0.25rem 0', borderBottom: '1px solid var(--border-grid)', overflowWrap: 'anywhere' }}>
            <span>[Index PDF p. {hit.index_pdf_page}] {hit.line} </span>
            {hit.sec_page_refs.map((ref) => {
              const secNum = Math.min(Math.max(parseInt(ref.split('-')[0] ?? '1', 10) || 1, 1), 25);
              return (
                <button key={ref} type="button" data-testid={`index-ref-chip-${ref}`} onClick={() => onSelectSecPage(secNum, ref)} style={{ marginLeft: '0.35rem', padding: '0.1rem 0.4rem', fontSize: '0.78rem' }}>
                  {ui.atlasJumpBtn(ref, secNum)}
                </button>
              );
            })}
          </div>
        ))}
        {viewMode === 'passages' ? (
          <CorpusSearchResultsPanel hits={corpusHits} stats={corpusStats} bookFilter={bookFilter} tablesOnly={tablesOnly} onSelectBook={setBookFilter} onToggleTablesOnly={setTablesOnly} onCropSecPage={handleCropFromHit} />
        ) : (
          <CorpusTableResultsPanel hits={tableHits} bookFilter={bookFilter} onCropSecPage={handleCropFromHit} />
        )}
      </div>
    </div>
  );
};
