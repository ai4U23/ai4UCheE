// Structured 6-Book FTS5 table index results panel with column chips, sanitization, & Perry Crop (< 120 LOC).
import React from 'react';
import type { TextbookTableHit } from '../../actions/search-textbook-corpus';
import { usePersonaTheme } from '../../context/persona-theme-context';
import { getCorpusExplorerCopy } from '../../lib/i18n/vi-corpus-explorer';

const PERRY_SEC_PAGE_RE = /^\d{1,2}-\d{1,3}$/;

function sanitizeTableText(raw: string): string {
  return raw
    .replace(/(\^)?\{\s*\\{1,2}circ\s*\}/g, '°')
    .replace(/\\{1,2}circ\b/g, '°')
    .replace(/\\{1,2}cdot\b/g, '·')
    .replace(/\\{1,2}times\b/g, '×')
    .replace(/\\{1,2}pm\b/g, '±')
    .replace(/\^\{([^}]+)\}/g, '^$1')
    .replace(/\$/g, '')
    .trim();
}

export interface CorpusTableResultsPanelProps {
  hits: TextbookTableHit[];
  bookFilter: string;
  onCropSecPage: (secPage: string) => void;
}

export const CorpusTableResultsPanel: React.FC<CorpusTableResultsPanelProps> = ({
  hits,
  bookFilter,
  onCropSecPage,
}) => {
  const { locale } = usePersonaTheme();
  const copy = getCorpusExplorerCopy(locale);

  return (
    <div style={{ marginTop: '0.5rem', minWidth: 0 }}>
      {bookFilter === 'fogler-7e' && (
        <p className="wb-coaching" data-testid="corpus-fogler-tables-note" style={{ fontSize: '12px', margin: '0 0 0.5rem' }}>
          {copy.foglerTablesNote}
        </p>
      )}
      {hits.length === 0 ? (
        <p className="wb-subtitle" data-testid="corpus-no-table-hits" style={{ fontSize: '12px', margin: '0.25rem 0' }}>
          {copy.noTableHits}
        </p>
      ) : (
        hits.slice(0, 12).map((hit, idx) => {
          const secPage = hit.sec_page ?? '';
          const canCrop = hit.book_id === 'perry-9e' && PERRY_SEC_PAGE_RE.test(secPage);
          const cleanTitle = sanitizeTableText(hit.title);
          const cleanPreview = sanitizeTableText(hit.preview).slice(0, 320);
          const cleanCols = hit.columns.map(sanitizeTableText).filter(Boolean).slice(0, 12);

          return (
            <article
              key={`${hit.book_id}-${hit.chunk_id ?? idx}-${idx}`}
              data-testid="corpus-table-hit"
              style={{
                padding: '0.5rem 0.6rem',
                marginBottom: '0.45rem',
                border: '1px solid var(--border-grid)',
                borderRadius: '8px',
                background: 'var(--bg-elevated)',
                minWidth: 0,
              }}
            >
              <div className="wb-actions-row" style={{ gap: '6px', marginBottom: '0.25rem', justifyContent: 'space-between' }}>
                <div className="wb-actions-row" style={{ gap: '6px' }}>
                  <span className="dof-badge">{hit.short_title}</span>
                  {hit.table_ref && <strong className="mono" style={{ fontSize: '12px' }}>{hit.table_ref}</strong>}
                  <span className="wb-chip" style={{ fontSize: '11px', padding: '2px 6px' }}>{copy.rowsLabel(hit.row_count)}</span>
                </div>
                {canCrop && (
                  <button
                    type="button"
                    data-testid={`corpus-table-crop-${secPage}`}
                    onClick={() => onCropSecPage(secPage)}
                    style={{ fontSize: '11px', padding: '3px 8px' }}
                  >
                    {copy.cropPageBtn(secPage)}
                  </button>
                )}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 600, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                {cleanTitle}
              </div>
              {cleanCols.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', margin: '0.3rem 0', minWidth: 0 }}>
                  {cleanCols.map((col, colIdx) => (
                    <span
                      key={`${colIdx}-${col}`}
                      className="wb-chip mono"
                      style={{ fontSize: '11px', padding: '2px 6px', whiteSpace: 'normal', overflowWrap: 'anywhere', maxWidth: '100%' }}
                    >
                      {col}
                    </span>
                  ))}
                </div>
              )}
              <div className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                {cleanPreview}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
};
