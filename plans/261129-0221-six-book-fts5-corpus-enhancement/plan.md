---
title: "Six-Book FTS5 Textbook Corpus Enhancement for ai4UCheE"
description: "Enhance ai4UCheE with the 10,760-chunk 6-textbook SQLite FTS5 corpus (Discovery Engine Layout Parser + Fogler EPUB) across perry-engine retrieval, structured table lookup, grounded Tier-2 Copilot RAG, WB5 6-Book Explorer UI, and 6-Stage Fogler evidence binding."
status: completed
priority: P1
effort: "3-4 days"
tags: [ai4UCheE, corpus, fts5, rag, copilot, wb5, perry-engine]
created: 2026-11-29
---

# Six-Book FTS5 Textbook Corpus Enhancement (`ai4UCheE`)

## Overview

`ai4UCheE` now has a local, gitignored **10,760-chunk SQLite FTS5 corpus** (`out/textbook-corpus/textbooks-fts.sqlite`, `44.49 MB`) covering all **6 canonical Chemical Engineering textbooks** (*Perry's 9th Ed.* `6,022`, *Fogler 7th Ed.* `2,141`, *BSL 2nd Ed.* `984`, *Seader 4th Ed.* `982`, *Crowl & Louvar 4th Ed.* `589`, *SVNA 9th Ed.* `42`) with Layout Parser Markdown tables and exact PDF page spans.

This plan turns that raw local index into first-class capabilities across `perry-engine`, Tier-2 `gemini-4-argon-low` Co-Pilot RAG, `WB5` 6-Book Explorer, and the 6-Stage Fogler & LeBlanc troubleshooting studio — while strictly preserving:
- **Zero-regression VPS fallback** (when `out/textbook-corpus/textbooks-fts.sqlite` is absent on public VPS)
- **Copyright boundary** (gitignored SQLite on Mac Studio; API snippets capped at `<= 320` chars + citations, never bulk verbatim textbook dumps)
- **Strict `< 200` LOC modularity gate** across every `.py`, `.ts`, and `.tsx` source file

## Goals

| # | Goal | Priority |
|---|---|---|
| 1 | Modularize `perry-engine` corpus retrieval (`< 200` LOC/file) with rich FTS5 search, `Sec-Page` resolution, table indicators, and corpus telemetry | P1 |
| 2 | Extract a structured, copyright-safe table catalog (`table_index`) from Layout Parser `TABLE_IN_MARKDOWN:` blocks for 1-click table lookup & WB1 cropping | P1 |
| 3 | Ground Tier-2 `gemini-4-argon-low` Co-Pilot responses with `< 250 ms` fail-open 6-book `<textbook-evidence>` RAG injection and clickable citations | P1 |
| 4 | Upgrade `WB5` (`PerryAtlasPdfExplorer`) with live FTS5 telemetry, book facet chips, `Tables Only` filter, highlighted snippets, and 1-click WB1 Crop / Ask Co-Pilot | P1 |
| 5 | Bind 6-Stage Fogler Studio (Stages 3–4) to 1-click 6-book verification, run a 20-prompt grounding audit, and pass full Vitest + Pytest + `< 200` LOC + `./docs/` sync | P2 |

## Phases

| # | Phase | Effort | Status |
|---|---|---|---|
| 1 | [Phase 01: Corpus Retrieval API & Modularization](./phase-01-corpus-retrieval-api-and-modularization.md) | 0.5d | Completed |
| 2 | [Phase 02: Structured Table Index & Citations](./phase-02-structured-table-index-and-citations.md) | 0.75d | Completed |
| 3 | [Phase 03: Grounded Tier-2 Copilot RAG Integration](./phase-03-grounded-copilot-rag-integration.md) | 0.75d | Completed |
| 4 | [Phase 04: WB5 6-Book Explorer UI Upgrade](./phase-04-wb5-six-book-explorer-ui-upgrade.md) | 0.75d | Completed |
| 5 | [Phase 05: Fogler Evidence Binding, Grounding Audit & Docs Sync](./phase-05-fogler-evidence-binding-eval-and-docs.md) | 0.75d | Completed |

## Dependencies & Invariants

- **Data Prerequisite (Completed):** `out/textbook-corpus/textbooks-fts.sqlite` (`10,760` chunks) + `out/textbook-corpus/chunks/*.jsonl`.
- **VPS / Copyright Invariant:** `out/` and `*.sqlite` remain in `.gitignore`. All new endpoints degrade cleanly to `source_mode: "toc_fallback"` when `textbooks-fts.sqlite` is missing.
- **Modularity Invariant:** Every touched `.py`, `.ts`, and `.tsx` file under `src/` and `services/perry-engine/` MUST remain `< 200` LOC (verified in Phase 01 and Phase 05).
- **Extension Trace:** If a 7th textbook (e.g., *Fogler & LeBlanc 2e* or full *SVNA 9th Ed.*) is later added to `textbooks-fts.sqlite`, only `TEXTBOOK_CATALOG` (`textbook_catalog.py`) and the re-index script change; `textbook_fts_engine.py`, `copilot-corpus-rag.ts`, and `WB5` facet rendering remain unchanged.

## Success Criteria

- [x] All 5 phases implemented with zero regressions in existing Pytest (`46+` tests) and Vitest (`98+` tests) suites
- [x] `GET /api/v1/kinetics/textbooks/search`, `/stats`, `/tables`, and `/chunk/{book_id}/{chunk_id}` pass in both FTS5 and fallback modes
- [x] Tier-2 Co-Pilot injects `<textbook-evidence>` in `< 250 ms` when sidecar is reachable and falls back cleanly in `0 ms` penalty when offline
- [x] `WB5` renders live corpus mode, per-book facets, `Tables Only` filter, and 1-click WB1 Crop / Ask Co-Pilot chips in EN & VI
- [x] Repository-wide `< 200` LOC gate, `npm run build`, and `./docs/` sync pass cleanly

<!-- slug: six-book-fts5-corpus-enhancement -->
