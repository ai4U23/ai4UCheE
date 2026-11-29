---
phase: 1
title: "Corpus Retrieval API & Modularization"
status: completed
effort: "0.5d"
depends_on: []
---

# Phase 01: Corpus Retrieval API & Modularization (`perry-engine`)

## Context

`services/perry-engine/pdf/textbook_corpus.py` was wired to `out/textbook-corpus/textbooks-fts.sqlite` (`10,760` chunks), which pushed the file to ~258 LOC — above `ai4UCheE`'s strict `< 200` LOC modularity gate. At the same time, callers currently lack `perry-9e` `Sec-Page` reverse-resolution on FTS hits, `has_table` filtering, chunk detail retrieval, and corpus coverage telemetry (e.g., transparently reporting that `svna-9e` currently has 42 chunks / 37 PDF pages on disk).

## Requirements

### Functional
1. Split `services/perry-engine/pdf/textbook_corpus.py` into 3 cohesive modules, each strictly `< 200` LOC:
   - `services/perry-engine/pdf/textbook_catalog.py` — `TEXTBOOK_CATALOG`, `FOGLER_SECTIONS`, `PDF_TOC_INDEX`, `list_textbooks()`.
   - `services/perry-engine/pdf/textbook_fts_engine.py` — read-only SQLite FTS5 connection helper, safe query builder (`_build_fts_query`), BM25 search with `book_id` / `tables_only` filters, `perry-9e` `resolve_pdf_page_to_sec_page` enrichment, `get_corpus_stats()`, and `get_chunk_detail(book_id, chunk_id)` (excerpt-capped at `<= 600` chars for copyright safety).
   - `services/perry-engine/pdf/textbook_corpus.py` — backward-compatible facade exporting `list_textbooks`, `search_fogler_epub`, `search_pdf_textbook_toc`, `search_textbook_corpus`, `get_corpus_stats`, `get_chunk_detail`.
2. Upgrade `services/perry-engine/routers/kinetics_router.py`:
   - `GET /api/v1/kinetics/textbooks/search`: add optional `tables_only: bool = False`, return `source_mode: "fts5" | "toc_fallback"`, `has_table: bool`, `sec_page: str | None` (for `perry-9e`), and `chunk_id` on each hit.
   - `GET /api/v1/kinetics/textbooks/stats`: return `source_mode`, `total_chunks`, `table_chunks`, and per-book breakdown (`book_id`, `short_title`, `chunk_count`, `table_count`, `coverage_note`).
   - `GET /api/v1/kinetics/textbooks/chunk/{book_id}/{chunk_id}`: return single chunk metadata + copyright-capped excerpt (`<= 600` chars) + `has_table` + `sec_page` (`404` when absent or in fallback mode).

### Non-Functional
- **Latency:** FTS5 queries complete in `< 25 ms` p95 on Mac Studio.
- **VPS Fallback:** When `CHE_TEXTBOOK_FTS_DB` / `out/textbook-corpus/textbooks-fts.sqlite` does not exist, `/search` returns `source_mode: "toc_fallback"` with zero exceptions, and `/stats` returns `source_mode: "toc_fallback"`, `total_chunks: 0`.
- **Modularity:** Every `.py` file touched or created is `< 200` LOC.

## Architecture & Data Flow

```text
GET /api/v1/kinetics/textbooks/search?q=DIPPR&book_id=perry-9e&tables_only=true
  └─> textbook_corpus.search_textbook_corpus()
        ├─ [FTS5 DB exists] ─> textbook_fts_engine.search_fts()
        │     ├─ SQLite URI mode=ro (chunks_fts MATCH + optional content LIKE '%TABLE_IN_MARKDOWN:%')
        │     └─ Enrich perry-9e hits with section_map.resolve_pdf_page_to_sec_page(page_start)
        └─ [FTS5 DB absent] ─> TOC / EPUB fallback (source_mode="toc_fallback")
```

## Files to Create / Modify

| Action | File | Notes |
|---|---|---|
| Create | `services/perry-engine/pdf/textbook_catalog.py` | Move catalog constants + `list_textbooks()` (`< 120` LOC) |
| Create | `services/perry-engine/pdf/textbook_fts_engine.py` | FTS5 search, `has_table`, `sec_page` enrichment, stats, chunk detail (`< 180` LOC) |
| Modify | `services/perry-engine/pdf/textbook_corpus.py` | Slim facade + EPUB/TOC fallback (`< 110` LOC) |
| Modify | `services/perry-engine/routers/kinetics_router.py` | Add `tables_only`, `source_mode`, `/stats`, `/chunk/{book_id}/{chunk_id}` (`< 120` LOC) |
| Create | `services/perry-engine/tests/test_phase9_corpus_fts_api.py` | Unit + FastAPI TestClient tests for FTS5 mode, `tables_only`, `sec_page`, and VPS fallback |

## Todo Checklist

- [x] Extract `textbook_catalog.py` from `textbook_corpus.py` preserving all public exports
- [x] Create `textbook_fts_engine.py` with `search_fts`, `get_corpus_stats`, `get_chunk_detail`, and `perry-9e` `sec_page` mapping
- [x] Refactor `textbook_corpus.py` as `< 110` LOC facade with backward-compatible signatures
- [x] Add `tables_only`, `source_mode`, `/textbooks/stats`, and `/textbooks/chunk/{book_id}/{chunk_id}` to `kinetics_router.py`
- [x] Write `test_phase9_corpus_fts_api.py` covering FTS5 hits, `tables_only`, `svna-9e` coverage note, and `CHE_TEXTBOOK_FTS_DB=/nonexistent` fallback
- [x] Verify `wc -l` `< 200` LOC on all modified/created Python files and run `pytest`

## Verification & Success Criteria

- [x] `.venv/bin/pytest tests/test_phase8_kinetics_corpus.py tests/test_phase9_corpus_fts_api.py -q` passes 100%
- [x] All 4 Python source files (`textbook_catalog.py`, `textbook_fts_engine.py`, `textbook_corpus.py`, `kinetics_router.py`) are `< 200` LOC
- [x] `GET /api/v1/kinetics/textbooks/search?q=DIPPR&book_id=perry-9e&tables_only=true` returns `source_mode: "fts5"`, `has_table: true`, and valid `sec_page` (e.g. `2-53`)
- [x] With `CHE_TEXTBOOK_FTS_DB=/nonexistent`, `/search` and `/stats` return HTTP `200` with `source_mode: "toc_fallback"`

## Risks & Mitigations

- **Risk:** `resolve_pdf_page_to_sec_page` fails if raw `Perry's` PDF is missing while FTS5 DB is present.  
  **Mitigation:** Wrap `resolve_pdf_page_to_sec_page` in `try/except`; `section_offsets_cache.json` already resolves offsets without needing the raw PDF, and fallback returns `sec_page: None`.
