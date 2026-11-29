---
phase: 3
title: "Grounded Tier-2 Copilot RAG Integration"
status: completed
effort: "0.75d"
depends_on: [1, 2]
---

# Phase 03: Grounded Tier-2 Copilot RAG Integration

## Context

In `src/server/copilot-route.ts`, `callGeminiGateway()` currently sends `<current-screen>`, `<student-profile>`, live workbench inputs/metrics, selected chips, and the Tier-1 deterministic baseline to `gateway.ai4u.now` (`gemini-4-argon-low`, 4.5 s timeout). However, it does **not** retrieve actual passages from the 6-book FTS5 corpus, so open-ended ChE questions rely on LLM parametric memory rather than verified page-cited textbook passages.

## Requirements

### Functional
1. Create `src/server/copilot-corpus-rag.ts` (`< 160` LOC):
   - Exports `fetchCopilotTextbookEvidence(input: { prompt: string; activeWorkbench: string; selectedChips: string[]; maxHits?: number }): Promise<{ evidenceXml: string; citations: string[]; sourceMode: 'fts5' | 'toc_fallback' | 'offline' }>`.
   - Builds a focused query combining key ChE terms from `prompt`, `selectedChips`, and workbench domain hints (`wb2-thermo-dippr` → thermo/VLE/DIPPR, `wb3-hydraulics` → hydraulics/pump/valve/safety, `wb4-distillation` → distillation/absorption/flooding, `wb6-kinetics-reactors` → reactor/kinetics/runaway).
   - Calls `${PERRY_SIDECAR_URL || 'http://127.0.0.1:8001'}/api/v1/kinetics/textbooks/search` with a strict **`250 ms` `AbortSignal.timeout(250)`** and **fail-open** error handling (returns `{ evidenceXml: '', citations: [], sourceMode: 'offline' }` if sidecar is down or in Vitest when `PERRY_RAG_LIVE_TEST !== '1'`).
   - Formats top 3 hits into compact `<textbook-evidence>` XML (`<= 260` chars per snippet, total `< 1,000` chars) so LLM latency stays fast and copyright boundaries are respected.
2. Integrate into `src/server/copilot-route.ts` (`< 160` LOC):
   - In `callGeminiGateway()`, when `tier2Eligible()`, call `fetchCopilotTextbookEvidence(...)` and inject `evidenceXml` into `userContent` right before `User prompt:`.
   - Merge deduplicated RAG citations (`[Perry's 9th Ed., ..., PDF p. ...]`, `[Fogler 7th Ed., ...]`, `[Seader 4th Ed., ...]`) into the returned `citations` array so `AgentChatDrawer` automatically displays verified multi-book citations!
   - Preserve exact existing `buildSystemPrompt` default string (so `copilot-brand-prompt.test.ts` passes untouched) — add grounding instruction inside `userContent` only when `evidenceXml` is non-empty.
3. Expose `ragMode` (`'fts5' | 'toc_fallback' | 'offline'`) in `GET /api/copilot/status` for diagnostics.

### Non-Functional
- **Latency budget:** Retrieval timeout hard-capped at `250 ms`; total Tier-2 budget remains within existing `4.5 s` ceiling.
- **Zero regression in Vitest & VPS:** In Vitest (without live sidecar) and on VPS without `textbooks-fts.sqlite`, `callGeminiGateway()` behaves identically to today with zero unhandled rejections.
- **Modularity:** Both `src/server/copilot-corpus-rag.ts` and `src/server/copilot-route.ts` stay `< 200` LOC.

## Architecture & Data Flow

```text
POST /api/copilot (src/server/copilot-route.ts)
  ├─> runCopilotResponder() [Tier-1 deterministic baseline]
  └─> [if tier2Eligible]
        ├─> fetchCopilotTextbookEvidence() [250 ms timeout, fail-open]
        │     └─> GET perry-engine /api/v1/kinetics/textbooks/search?q=...&max_results=3
        ├─> Inject <textbook-evidence> into userContent
        └─> postChatCompletion(gemini-4-argon-low) -> merge RAG citations into response
```

## Files to Create / Modify

| Action | File | Notes |
|---|---|---|
| Create | `src/server/copilot-corpus-rag.ts` | Query builder, 250 ms fail-open sidecar fetch, `<textbook-evidence>` formatter (`< 160` LOC) |
| Modify | `src/server/copilot-route.ts` | Inject `<textbook-evidence>` & merge RAG citations into `callGeminiGateway()` (`< 160` LOC) |
| Create | `src/__tests__/copilot-corpus-rag.test.ts` | Unit tests mocking sidecar fetch: hit formatting, 250 ms timeout fail-open, citation dedup, brand-prompt preservation |

## Todo Checklist

- [x] Create `src/server/copilot-corpus-rag.ts` with workbench-aware query extraction, `250 ms` timeout, and `<textbook-evidence>` XML builder
- [x] Wire `fetchCopilotTextbookEvidence` into `src/server/copilot-route.ts` without modifying `buildSystemPrompt()`
- [x] Merge deduplicated RAG citations into `CopilotResponse.citations`
- [x] Write `src/__tests__/copilot-corpus-rag.test.ts` covering FTS5 hits, timeout fail-open, and citation merging
- [x] Run existing `copilot-brand-prompt.test.ts` + new `copilot-corpus-rag.test.ts` and check `< 200` LOC

## Verification & Success Criteria

- [x] `npx vitest run src/__tests__/copilot-brand-prompt.test.ts src/__tests__/copilot-corpus-rag.test.ts src/__tests__/phase8-ux-copilot.test.tsx` passes 100%
- [x] Simulated slow sidecar (`> 250 ms`) fails open cleanly and still returns Tier-2/Tier-1 reply
- [x] `src/server/copilot-corpus-rag.ts` and `src/server/copilot-route.ts` are each `< 200` LOC

## Risks & Mitigations

- **Risk:** Noisy prompts ("make it bigger") produce irrelevant FTS5 matches that distract the LLM.  
  **Mitigation:** Strip conversational stop-words, require `>= 1` domain/technical token (or fall back to active workbench + selected chip labels), and drop hits below a minimum relevance/length threshold.
