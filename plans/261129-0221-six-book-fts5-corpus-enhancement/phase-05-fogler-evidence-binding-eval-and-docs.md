---
phase: 5
title: "Fogler Evidence Binding, Grounding Audit & Docs Sync"
status: completed
effort: "0.75d"
depends_on: [3, 4]
---

# Phase 05: Fogler Evidence Binding, Grounding Audit & Docs Sync

## Context

`HypothesisTroubleshootingBoard` (`src/components/shell/hypothesis-troubleshooting-board.tsx`) guides students through Fogler & LeBlanc's 6-stage creative problem-solving workflow across all 24 real-life plant problems (`WB1`–`WB6`), including Stage 3 (*Fundamental Theory*) and Stage 4 (*Applicable Handbook*). Binding Stages 3–4 to live 6-book FTS5 verification closes the loop between plant troubleshooting and primary textbook evidence. Finally, this phase runs an empirical grounding quality audit and executes the full `ai4UCheE` release verification gate.

## Requirements

### Functional
1. **1-Click 6-Book Evidence Verification in Fogler Studio:**
   - Create `src/components/shell/stage-corpus-evidence-popover.tsx` (`< 120` LOC): given a problem's `handbookCitation` / theory keywords, queries `searchMultiBookCorpusWithFallback(query, 'all')` on click and displays top 3 corroborated textbook passages + citations inline in Stage 4 (*Applicable Handbook*) without cluttering the initial view.
   - Mount `<StageCorpusEvidencePopover />` inside `src/components/shell/hypothesis-troubleshooting-board.tsx` (`data-testid="verify-6book-evidence-btn"`), keeping `hypothesis-troubleshooting-board.tsx` `< 200` LOC.
2. **20-Prompt Offline Grounding Quality Audit (Optional `ai4unow` Trial Credit Use `< $1`):**
   - Create `scripts/eval-copilot-grounding.py` (or `.ts`) testing 20 representative ChE prompts across all 6 books (`psig/psia`, `f_D = 4*f_F`, DIPPR Eq. 101/106, McCabe-Thiele, Fair flooding, Levenspiel CSTR/PFR, Thiele modulus, Semenov runaway, API 520 relief, Crowl flammability LOC).
   - Measures citation presence, page-grounding hit rate, and (optionally) calls Discovery Engine `Check Grounding` (`BFE9-7E43-9B31` on `ai4unow`, `< $0.05` of remaining trial credit) to score factual support against the retrieved FTS5 snippets.
   - Saves report to `plans/reports/261129-che-corpus-rag-grounding-eval.md`.
3. **End-to-End Test Suite & Modularity Gate:**
   - Create `src/__tests__/phase22-corpus-rag-explorer.test.tsx` testing:
     - `WB5` FTS5 badge, book facet filter, `Tables Only` toggle, and Crop / Ask Co-Pilot buttons (mocked sidecar + offline fallback)
     - `HypothesisTroubleshootingBoard` `verify-6book-evidence-btn` inline 6-book corroboration
     - Bilingual `en` / `vi` labels on new corpus explorer controls
   - Run full Pytest suite, full Vitest suite, `npm run build`, and repository-wide `< 200` LOC check across `src/` and `services/perry-engine/`.
4. **Documentation Sync:**
   - Update `docs/project-roadmap.md`, `docs/system-architecture.md`, and `docs/codebase-summary.md` to document the 10,760-chunk local FTS5 corpus, table index, fail-open Tier-2 RAG, and `WB5` / Fogler Studio integration.

### Non-Functional
- **Zero regression on existing tests:** Do not modify `phase17-problem-library-catalog.test.tsx` or `phase19-vietnamese-locale.test.tsx`.
- **Clean git hygiene:** Verify `out/textbook-corpus/` and `*.sqlite` remain untracked/gitignored (`git status`).

## Files to Create / Modify

| Action | File | Notes |
|---|---|---|
| Create | `src/components/shell/stage-corpus-evidence-popover.tsx` | On-demand Stage-4 6-book verification panel (`< 120` LOC) |
| Modify | `src/components/shell/hypothesis-troubleshooting-board.tsx` | Mount `<StageCorpusEvidencePopover />` in Stage 4 (`< 200` LOC) |
| Create | `src/__tests__/phase22-corpus-rag-explorer.test.tsx` | E2E Vitest suite for WB5 FTS5/table explorer + Fogler Stage-4 binding |
| Create | `scripts/eval-copilot-grounding.py` | 20-prompt grounding & citation accuracy benchmark |
| Modify | `docs/project-roadmap.md` | Append completed Six-Book FTS5 Corpus Enhancement milestone |
| Modify | `docs/system-architecture.md` | Document FTS5 sidecar retrieval + 250 ms fail-open Tier-2 RAG flow |
| Modify | `docs/codebase-summary.md` | Register new `perry-engine` & `src/` corpus modules |

## Todo Checklist

- [x] Build `stage-corpus-evidence-popover.tsx` and mount in `hypothesis-troubleshooting-board.tsx`
- [x] Write `src/__tests__/phase22-corpus-rag-explorer.test.tsx`
- [x] Run 20-prompt grounding eval (`scripts/eval-copilot-grounding.py`) and save summary report
- [x] Run full Pytest suite (`services/perry-engine/.venv/bin/pytest -q`)
- [x] Run full Vitest suite (`npx vitest run`) and `npm run build`
- [x] Run repository-wide `< 200` LOC check across `src/` and `services/perry-engine/`
- [x] Sync `docs/project-roadmap.md`, `docs/system-architecture.md`, and `docs/codebase-summary.md`

## Verification & Success Criteria

- [x] Full Pytest suite passes (`50+` tests, `0` failures)
- [x] Full Vitest suite passes (`102+` tests, `0` failures) and `npm run build` exits `0`
- [x] Repository-wide `< 200` LOC check passes on every `.py`, `.ts`, `.tsx` source file
- [x] `git status` confirms `out/textbook-corpus/textbooks-fts.sqlite` and raw PDFs/EPUBs are gitignored
- [x] `./docs/` updated and accurately reflects implemented architecture

## Risks & Mitigations

- **Risk:** `hypothesis-troubleshooting-board.tsx` is close to 200 LOC.  
  **Mitigation:** Keep all popover state, fetch logic, and JSX inside `stage-corpus-evidence-popover.tsx` so `hypothesis-troubleshooting-board.tsx` adds only 1 import + 1 JSX line (`+2` LOC).
