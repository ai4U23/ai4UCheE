---
phase: 2
title: "Structured Table Index & Citations"
status: completed
effort: "0.75d"
depends_on: [1]
---

# Phase 02: Structured Table Index & Citations

## Context

Discovery Engine Layout Parser tagged structured tables across the 5 PDF textbooks with `_START_OF_TABLE_ / TABLE_IN_MARKDOWN: / _END_OF_TABLE_` blocks (including physical property tables in *Perry's* Sec 2, pipe/valve schedules in Sec 10, tray/packing tables in *Seader* Ch. 14, and flammability/toxicity tables in *Crowl & Louvar* Ch. 6–7). Today, students and engineers cannot search *specifically* by table number, table title, or column header/units (e.g., `"Table 2-8"`, `"LFL"`, `"packing factor"`, `"NPSH"`), nor jump directly from a table hit into `WB1` calibrated page cropping.

## Requirements

### Functional
1. Build an offline deterministic indexer script `scripts/build-textbook-table-index.py` (run locally on Mac Studio against `out/textbook-corpus/textbooks-fts.sqlite`):
   - Scans `chunks` where `content LIKE '%TABLE_IN_MARKDOWN:%'`.
   - Extracts per table: `table_ref` (regex match for `TABLE \d+[-.]\d+` / `Table \d+[-.]\d+`, if present), `title` (nearest ancestor `#` heading or caption line), `columns_json` (parsed Markdown header row cells), `row_count`, `book_id`, `short_title`, `page_start`, `page_end`, `sec_page` (for `perry-9e`), and `chunk_id`.
   - Writes a `table_index` + `table_index_fts` table inside `out/textbook-corpus/textbooks-fts.sqlite` (stays gitignored).
   - Optionally emits a compact, **copyright-safe metadata-only** summary (`out/textbook-corpus/table-index-summary.json` — table numbers, titles, page numbers, and column headers only; zero body rows).
2. Add `services/perry-engine/pdf/textbook_table_index.py` (`< 160` LOC) exposing:
   - `search_textbook_tables(query: str, book_id: str | None = None, max_results: int = 12) -> dict`
   - Falls back cleanly to a curated built-in 12-table key reference list (DIPPR `Table 2-8`, `Table 2-69`, `Table 10-22`, `Table 14-13`, Crowl flammability limits, Seader packing factors) when `table_index` or SQLite DB is absent on VPS.
3. Expose `GET /api/v1/kinetics/textbooks/tables?q=...&book_id=...&max_results=12` on `kinetics_router.py`.

### Non-Functional
- **Zero-cost local build:** Runs 100% locally in `< 10 s` on `textbooks-fts.sqlite` (zero GCP/API calls).
- **Copyright safety:** API returns table metadata (ID, title, book, page, `sec_page`, column headers, row count) plus at most 3 preview rows (`<= 320` chars total) — never full copyrighted handbook tables.

## Architecture & Data Flow

```text
out/textbook-corpus/textbooks-fts.sqlite (chunks)
  └─> scripts/build-textbook-table-index.py (local offline)
        └─> populates table_index + table_index_fts in textbooks-fts.sqlite
              └─> GET /api/v1/kinetics/textbooks/tables
                    ├─ [table_index exists] -> BM25 search over table_ref, title, columns
                    └─ [VPS fallback]       -> curated 12-table reference catalog
```

## Files to Create / Modify

| Action | File | Notes |
|---|---|---|
| Create | `scripts/build-textbook-table-index.py` | Offline Markdown-table parser populating `table_index` + `table_index_fts` (`< 180` LOC) |
| Create | `services/perry-engine/pdf/textbook_table_index.py` | Read-only FTS5 table search + VPS built-in table fallback (`< 160` LOC) |
| Modify | `services/perry-engine/routers/kinetics_router.py` | Register `GET /api/v1/kinetics/textbooks/tables` |
| Modify | `services/perry-engine/tests/test_phase9_corpus_fts_api.py` | Add tests for `/textbooks/tables` (FTS5 + fallback + 3-row preview cap) |

## Todo Checklist

- [x] Write `scripts/build-textbook-table-index.py` and run it against `out/textbook-corpus/textbooks-fts.sqlite`
- [x] Verify indexed table counts across `perry-9e`, `crowl-4e`, `seader-4e`, `bsl-2e`, `svna-9e`
- [x] Implement `services/perry-engine/pdf/textbook_table_index.py` with `search_textbook_tables` and VPS fallback
- [x] Wire `GET /api/v1/kinetics/textbooks/tables` in `kinetics_router.py`
- [x] Add pytest coverage for `/textbooks/tables` in both FTS5 and fallback modes
- [x] Verify `< 200` LOC across all touched Python files

## Verification & Success Criteria

- [x] `scripts/build-textbook-table-index.py` executes cleanly and indexes `> 500` structured tables in `table_index`
- [x] `GET /api/v1/kinetics/textbooks/tables?q=vapor+pressure&book_id=perry-9e` returns ranked table hits with `sec_page`, `columns`, and `row_count`
- [x] `GET /api/v1/kinetics/textbooks/tables?q=flammability&book_id=crowl-4e` returns Crowl & Louvar flammability table hits
- [x] `pytest tests/test_phase9_corpus_fts_api.py -q` passes 100%

## Risks & Mitigations

- **Risk:** Layout Parser Markdown headers sometimes span 2 rows or contain LaTeX (`Km^{2}`).  
  **Mitigation:** Clean Markdown pipe cells conservatively (strip LaTeX braces for FTS indexing while keeping original header strings in `columns_json`) and skip degenerate `< 2`-column blocks.
