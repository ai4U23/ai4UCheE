// Stage 3-4 inline collapsible 6-book textbook verification panel for Fogler 6-Stage Studio (< 120 LOC).
import React, { useState } from 'react';
import {
  searchMultiBookCorpusWithFallback,
  type MultiBookSearchHit,
} from '../../actions/search-textbook-corpus';
import { getCorpusExplorerCopy } from '../../lib/i18n/vi-corpus-explorer';
import type { LocaleCode } from '../../lib/i18n/locale-types';

export interface StageCorpusEvidencePopoverProps {
  queryHint: string;
  workbenchId: string;
  locale: LocaleCode;
}

const WB_FALLBACK_TERMS: Record<string, string> = {
  'wb1-visual-verifier': 'Fanning Darcy Moody',
  'wb2-thermo-dippr': 'DIPPR vapor pressure',
  'wb3-hydraulics': 'NPSH cavitation',
  'wb4-distillation': 'McCabe Thiele flooding',
  'wb5-handbook-atlas': 'Perry Table',
  'wb6-kinetics-reactors': 'Levenspiel Thiele',
};

const STOP_WORDS = new Set([
  'with', 'from', 'that', 'this', 'into', 'over', 'and', 'for', 'the', 'equation',
  'method', 'rule', 'criterion', 'law', 'sizing', 'analysis', 'flow', 'line',
]);

export function sanitizeStageEvidenceQuery(queryHint: string, workbenchId: string): string {
  const asciiTokens = (queryHint.match(/[A-Za-z][A-Za-z0-9]{2,}/g) ?? [])
    .filter((t) => !STOP_WORDS.has(t.toLowerCase()));
  const unique = Array.from(new Set(asciiTokens)).slice(0, 3);
  if (unique.length >= 1) return unique.join(' ');
  return WB_FALLBACK_TERMS[workbenchId] ?? 'Perry';
}

export const StageCorpusEvidencePopover: React.FC<StageCorpusEvidencePopoverProps> = ({
  queryHint,
  workbenchId,
  locale,
}) => {
  const [open, setOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [hits, setHits] = useState<MultiBookSearchHit[]>([]);
  const copy = getCorpusExplorerCopy(locale);
  const btnLabel = locale === 'vi' ? 'Đối chiếu Kho 6 Giáo trình' : 'Verify in 6-Book Corpus';

  const handleToggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next || hits.length > 0) return;
    setLoading(true);
    try {
      const cleanQ = sanitizeStageEvidenceQuery(queryHint, workbenchId);
      const res = await searchMultiBookCorpusWithFallback(cleanQ, 'all', false);
      setHits(res.slice(0, 3));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'inline-block', marginTop: '6px', marginLeft: '6px', maxWidth: '100%' }}>
      <button
        type="button"
        data-testid="verify-6book-evidence-btn"
        onClick={() => void handleToggle()}
      >
        {open ? `▾ ${btnLabel}` : `▸ ${btnLabel}`}
      </button>
      {open && (
        <div
          className="wb-panel"
          data-testid="stage4-corpus-evidence-panel"
          style={{ marginTop: '6px', padding: '6px 8px', fontSize: '12px', overflowX: 'hidden' }}
        >
          {loading && <span>...</span>}
          {!loading && hits.length === 0 && <span>{copy.noPassageHits}</span>}
          {hits.map((h, i) => (
            <div
              key={`${h.book_id}-${h.chunk_id ?? i}`}
              data-testid="stage4-corpus-evidence-hit"
              style={{ padding: '3px 0', borderBottom: '1px solid var(--border-grid)', overflowWrap: 'anywhere' }}
            >
              <strong>{h.citation}</strong>
              {h.has_table && <span style={{ marginLeft: '4px' }}>{copy.tableBadge}</span>}
              <div>{h.snippet ?? h.title}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
