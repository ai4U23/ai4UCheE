// 6-Book FTS5 passage results panel: live mode pill, facets, Tables Only, Crop & Ask Co-Pilot (< 155 LOC).
import React from 'react';
import type { CorpusStatsResponse, MultiBookSearchHit } from '../../actions/search-textbook-corpus';
import { usePersonaTheme } from '../../context/persona-theme-context';
import { getCorpusExplorerCopy } from '../../lib/i18n/vi-corpus-explorer';
import { TEXTBOOK_CORPUS_CATALOG } from '../../lib/textbook-corpus-registry';

const PERRY_SEC_PAGE_RE = /^\d{1,2}-\d{1,3}$/;
const FACET_SHORT: Readonly<Record<string, string>> = {
  'perry-9e': "Perry's", 'fogler-7e': 'Fogler', 'bsl-2e': 'BSL', 'svna-9e': 'SVNA', 'seader-4e': 'Seader', 'crowl-4e': 'Crowl',
};
const chipStyle: React.CSSProperties = { fontSize: '11px', padding: '3px 8px' };
const badgeStyle: React.CSSProperties = { fontSize: '11px', padding: '2px 6px' };
const checkStyle: React.CSSProperties = { width: '16px', height: '16px', minWidth: '16px', minHeight: '16px', margin: 0 };
const cardStyle: React.CSSProperties = {
  padding: '0.5rem 0.6rem', marginBottom: '0.4rem', border: '1px solid var(--border-grid)',
  borderRadius: '8px', background: 'var(--bg-elevated)', minWidth: 0,
};

export interface CorpusSearchResultsPanelProps {
  hits: MultiBookSearchHit[];
  stats: CorpusStatsResponse | null;
  bookFilter: string;
  tablesOnly: boolean;
  onSelectBook: (bookId: string) => void;
  onToggleTablesOnly: (checked: boolean) => void;
  onCropSecPage: (secPage: string) => void;
}

export const CorpusSearchResultsPanel: React.FC<CorpusSearchResultsPanelProps> = ({
  hits, stats, bookFilter, tablesOnly, onSelectBook, onToggleTablesOnly, onCropSecPage,
}) => {
  const { locale, selectedChips, toggleChip } = usePersonaTheme();
  const copy = getCorpusExplorerCopy(locale);

  const isFts = stats?.source_mode === 'fts5' && stats.total_chunks > 0;
  const statsMap = new Map((stats?.books ?? []).map((b) => [b.book_id, b]));
  const svnaStats = statsMap.get('svna-9e');
  const showSvnaExcerpt = bookFilter === 'svna-9e' || Boolean(svnaStats && (svnaStats.chunk_count < 100 || /excerpt/i.test(svnaStats.coverage_note)));

  return (
    <div style={{ marginTop: '0.5rem', minWidth: 0 }}>
      <div className="wb-actions-row" style={{ marginBottom: '0.4rem', justifyContent: 'space-between' }}>
        <div className="wb-actions-row" style={{ gap: '6px' }}>
          <span className="dof-badge" data-testid="corpus-source-mode-badge">
            {isFts ? copy.modeFtsBadge(stats.total_chunks, stats.table_chunks) : copy.modeFallbackBadge}
          </span>
          {showSvnaExcerpt && (
            <span className="wb-chip" data-testid="corpus-svna-excerpt-badge" style={badgeStyle}>{copy.svnaExcerptBadge}</span>
          )}
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer' }}>
          <input type="checkbox" data-testid="corpus-tables-only-toggle" checked={tablesOnly} onChange={(e) => onToggleTablesOnly(e.target.checked)} style={checkStyle} />
          <span>{copy.tablesOnlyLabel}</span>
        </label>
      </div>

      <div className="wb-actions-row" style={{ marginBottom: '0.5rem', gap: '4px' }}>
        <button type="button" data-testid="corpus-facet-all" aria-pressed={bookFilter === 'all'} className={bookFilter === 'all' ? 'wb-chip active' : 'wb-chip'} onClick={() => onSelectBook('all')} style={chipStyle}>
          {copy.allBooksFacet}{isFts ? ` (${stats.total_chunks.toLocaleString('en-US')})` : ''}
        </button>
        {TEXTBOOK_CORPUS_CATALOG.map((book) => {
          const bStats = statsMap.get(book.bookId);
          const active = bookFilter === book.bookId;
          return (
            <button key={book.bookId} type="button" title={book.shortTitle} data-testid={`corpus-facet-${book.bookId}`} aria-pressed={active} className={active ? 'wb-chip active' : 'wb-chip'} onClick={() => onSelectBook(book.bookId)} style={chipStyle}>
              {FACET_SHORT[book.bookId] ?? book.shortTitle}
              {bStats && bStats.chunk_count > 0 ? ` (${bStats.chunk_count.toLocaleString('en-US')})` : ''}
            </button>
          );
        })}
      </div>

      {hits.length === 0 ? (
        <p className="wb-subtitle" data-testid="corpus-no-passage-hits" style={{ fontSize: '12px', margin: '0.25rem 0' }}>{copy.noPassageHits}</p>
      ) : (
        hits.slice(0, 8).map((hit, idx) => {
          const canCrop = hit.book_id === 'perry-9e' && PERRY_SEC_PAGE_RE.test(hit.sec_page ?? '');
          const chipRawId = hit.chunk_id || `${hit.book_id}-${hit.pdf_page ?? idx}-${idx}`;
          const isSelected = selectedChips.some((c) => c.chipId === `agent-select:corpus-hit:${chipRawId}`);
          const pageTag = canCrop ? ` · p. ${hit.sec_page}` : hit.pdf_page ? ` · PDF p. ${hit.pdf_page}` : '';
          const payload = {
            book_id: hit.book_id, citation: hit.citation, chunk_id: hit.chunk_id ?? undefined,
            sec_page: hit.sec_page ?? undefined, pdf_page: hit.pdf_page, excerpt: (hit.snippet ?? hit.title ?? '').slice(0, 280),
          };
          return (
            <article key={`${hit.book_id}-${hit.chunk_id ?? idx}-${idx}`} data-testid="multi-book-corpus-hit" style={cardStyle}>
              <div className="wb-actions-row" style={{ gap: '6px', marginBottom: '0.2rem' }}>
                <span className="dof-badge">{hit.short_title}</span>
                {hit.has_table && <span className="wb-chip" data-testid="corpus-hit-table-badge" style={badgeStyle}>{copy.tableBadge}</span>}
              </div>
              <div className="mono" style={{ fontSize: '12px', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                <strong>{hit.citation}</strong> — {hit.snippet ?? hit.title}
              </div>
              <div className="wb-actions-row" style={{ marginTop: '0.35rem', gap: '6px' }}>
                {canCrop && (
                  <button type="button" data-testid={`corpus-hit-crop-${hit.sec_page}`} onClick={() => onCropSecPage(hit.sec_page!)} style={chipStyle}>
                    {copy.cropPageBtn(hit.sec_page!)}
                  </button>
                )}
                <button
                  type="button" data-testid={`corpus-hit-ask-${idx}`} aria-pressed={isSelected}
                  className={isSelected ? 'wb-chip active' : 'wb-chip'} style={chipStyle}
                  onClick={() => toggleChip({ kind: 'corpus-hit', id: chipRawId, label: `${hit.short_title}${pageTag}`, payload })}
                >
                  {isSelected ? copy.askAddedBtn : copy.askCopilotBtn}
                </button>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
};
