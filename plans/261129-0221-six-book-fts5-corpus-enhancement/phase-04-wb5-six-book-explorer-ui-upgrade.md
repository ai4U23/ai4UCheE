---
phase: 4
title: "WB5 6-Book Explorer UI Upgrade"
status: completed
effort: "0.75d"
depends_on: [1, 2]
---

# Phase 04: WB5 6-Book Explorer UI Upgrade

## Context

`src/components/workbenches/perry-atlas-pdf-explorer.tsx` (currently 179 LOC) already renders the `WB5` Perry Back-of-Book Index + a basic 6-book `<select>` filter, calling `searchMultiBookCorpusWithFallback()` in `src/actions/search-perry-pdf.ts`. With the 10,760-chunk FTS5 corpus and `table_index` live, `WB5` can now become a genuinely rich 6-book research explorer without breaching the `< 200` LOC limit by decomposing the results and table preview into focused subcomponents.

## Requirements

### Functional
1. Extend `src/actions/search-perry-pdf.ts` (or split corpus actions into `src/actions/search-textbook-corpus.ts`, `< 150` LOC, re-exported for backward compatibility):
   - Add `fetchCorpusStatsWithFallback()` (`GET /api/v1/kinetics/textbooks/stats` → offline fallback `{ source_mode: 'toc_fallback', total_chunks: 0, books: [] }`).
   - Add `searchTextbookTablesWithFallback(query, bookFilter)` (`GET /api/v1/kinetics/textbooks/tables` → offline fallback).
   - Upgrade `MultiBookSearchHit` to include optional `has_table?: boolean`, `sec_page?: string | null`, `chunk_id?: string`, `source_mode?: 'fts5' | 'toc_fallback'`.
2. Create modular UI subcomponents (each `< 160` LOC):
   - `src/components/workbenches/corpus-search-results-panel.tsx`:
     - Renders live corpus status badge (`6-Book FTS5 · 10,760 chunks` vs `Built-In Index`) + `Tables Only` toggle + interactive per-book facet pills (`All`, `Perry's`, `Fogler`, `BSL`, `Seader`, `Crowl`, `SVNA`).
     - Renders rich result cards with book badge, `📊 Table` pill when `has_table`, exact citation (`[Perry's 9th Ed., ..., PDF p. ...]`), concise snippet, 1-click **"Crop Page"** button (for `perry-9e` hits with `sec_page` → triggers `onSelectSecPage` + `handleLoadCrop`), and 1-click **"Ask Co-Pilot"** (`useAgentSelectable` chip).
   - `src/components/workbenches/corpus-table-results-panel.tsx`:
     - Compact toggleable view for `Tables Only` / `/textbooks/tables` hits displaying table ID/title, parsed column header chips, row count, and 1-click WB1 crop button.
3. Refactor `src/components/workbenches/perry-atlas-pdf-explorer.tsx` (`< 160` LOC) to compose `CorpusSearchResultsPanel` + `CorpusTableResultsPanel` while preserving all existing `data-testid` attributes (`perry-atlas-pdf-explorer`, `corpus-book-filter`, `perry-index-search-input`, `perry-index-search-btn`, `perry-index-results-list`) so `phase11` / `phase12` tests pass untouched.
4. Add bilingual EN/VI labels in `src/lib/i18n/vi-ui-subcomponents.ts` for all new badges, toggles, and buttons.

### Non-Functional
- **Responsive layout:** No horizontal overflow at `375×812`, `768×1024`, or `1440×900` (existing `wb-actions-row` flex-wrap + `theme-tokens.css` variables).
- **Dual theme:** Works cleanly in both `☀️ EPC Paper` and `🌙 Control Room Blueprint`.
- **Zero test regressions:** Existing `phase11-whole-perry-handbook.test.tsx`, `phase12-subject-first-corpus.test.tsx`, and `phase19-vietnamese-locale.test.tsx` pass without modifying legacy assertions.

## Architecture & Data Flow

```text
PerryAtlasPdfExplorer (WB5)
  ├─> searchPerryIndexWithFallback(query)          [Perry pp. 2244-2274 Index]
  ├─> searchMultiBookCorpusWithFallback(q, book, tablesOnly)
  │     └─> CorpusSearchResultsPanel
  │           ├─ [Crop Page] -> onSelectSecPage(secNum, secPage) + cropPerryPageAction
  │           └─ [Ask Co-Pilot] -> useAgentSelectable chip into AgentChatDrawer
  └─> [when Tables tab active] searchTextbookTablesWithFallback(q, book)
        └─> CorpusTableResultsPanel
```

## Files to Create / Modify

| Action | File | Notes |
|---|---|---|
| Create | `src/actions/search-textbook-corpus.ts` | `fetchCorpusStatsWithFallback`, `searchTextbookTablesWithFallback`, upgraded `MultiBookSearchHit` (`< 140` LOC) |
| Modify | `src/actions/search-perry-pdf.ts` | Re-export corpus helpers & keep `< 180` LOC |
| Create | `src/components/workbenches/corpus-search-results-panel.tsx` | Facet pills, `Tables Only` toggle, rich hit cards, Crop & Ask Co-Pilot actions (`< 160` LOC) |
| Create | `src/components/workbenches/corpus-table-results-panel.tsx` | Structured table hit cards with column header badges (`< 120` LOC) |
| Modify | `src/components/workbenches/perry-atlas-pdf-explorer.tsx` | Compose new panels while preserving all existing `data-testid`s (`< 160` LOC) |
| Modify | `src/lib/i18n/vi-ui-subcomponents.ts` | Add EN/VI strings for FTS5 mode badge, `Tables Only`, `Crop Page`, `Ask Co-Pilot` |

## Todo Checklist

- [x] Create `src/actions/search-textbook-corpus.ts` and wire fallback payloads for JSDOM/VPS
- [x] Build `corpus-search-results-panel.tsx` and `corpus-table-results-panel.tsx` (`< 160` LOC each)
- [x] Refactor `perry-atlas-pdf-explorer.tsx` (`< 160` LOC) preserving all existing `data-testid` attributes
- [x] Add EN/VI translations in `src/lib/i18n/vi-ui-subcomponents.ts`
- [x] Run `phase11`, `phase12`, `phase19` Vitest suites and verify `npm run build`

## Verification & Success Criteria

- [x] `npx vitest run src/__tests__/phase11-whole-perry-handbook.test.tsx src/__tests__/phase12-subject-first-corpus.test.tsx src/__tests__/phase19-vietnamese-locale.test.tsx` passes 100%
- [x] Searching `"McCabe-Thiele"` or `"DIPPR"` in `WB5` displays FTS5 badge, book facets, table indicator, and clickable Crop / Ask Co-Pilot controls
- [x] Every modified/created `.ts` and `.tsx` file is `< 200` LOC

## Risks & Mitigations

- **Risk:** `vi-ui-subcomponents.ts` approaches 200 LOC.  
  **Mitigation:** Check line count before editing; if adding keys would exceed 190 LOC, place new corpus explorer copy in a dedicated `src/lib/i18n/vi-corpus-explorer.ts` helper (`< 80` LOC).
