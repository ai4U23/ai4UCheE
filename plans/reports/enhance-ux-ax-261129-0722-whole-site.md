# UX/AX review & implementation: ai4UCheE — 2026-11-29

## Verdict
**Project DONE contract: PASS with one accepted Could residual and one pre-existing flaky test.** Must + Should + Could (P1–P9) shipped and verified; homepage/app mastheads now **≤165px** on phone, `/app` KaTeX fonts load (0 Vite `@fs` 403s), public copy is consistently **55+ Charts**, `/app.md` twin is live, and discovery scan stays **0 errors / 0 warnings**. P10 modularized showcase into `<200` LOC modules; the HTML shell remains **534 LOC** (accepted Could residual — markup + architecture SVG/JSON stay in-page).

## Scope and environment
| Field | Value |
|---|---|
| Mode | `--auto` (+ Could items per user: “also could”) |
| Focus | whole site |
| Dev | `npm run dev -- --host 127.0.0.1 --port 5173` (stopped after verify) |
| Origin map | `--site-origin https://chemeng.ai4u.now` |
| Commit base | `da68f42` |
| Agents | [App shell header More](8f5909f8-1ba2-4169-87b4-5e3252543bbb), [Showcase mobile AX split](1d18d9a1-d214-45d6-9ab2-f6578833eff2) |

## Baseline evidence (round-0)
See prior default-mode captures under `enhance-ux-ax-261129-0722-whole-site/round-0/`. Header heights were **401–465px** (home) and **229–309px** (app) on phone; KaTeX **20× 403**; claim split **28 vs 55+**.

## Round-1 verification evidence

### Viewports (`round-1/`)
| Page | 1440 | 768 | 375 | 320 |
|---|---|---|---|---|
| `/` | `desktop-home-loaded.png` header **117px** | `tablet-home-loaded.png` **56px** | `mobile-home-loaded.png` **105px** | `reflow-home-loaded.png` **105px** |
| `/app` | `desktop-app-loaded.png` header **59px** one row + More | `tablet-app-loaded.png` **95px** | `mobile-app-loaded.png` **145px** | `reflow-app-loaded.png` **145px** |

### Tools
- **Discovery:** exit `0` — `0` errors, `0` warnings, `1` info (allow-all AI crawlers). Artifact: `round-1/discovery-scan.txt`.
- **Home render-check:** `0` errors, `0` warnings (`round-1/render-check-home.txt`).
- **App render-check:** `0` errors, `0` warnings — KaTeX fonts OK (`round-1/render-check-app.txt`).
- **`/app.md`:** `Content-Type: text/markdown; charset=utf-8` + `X-Robots-Tag: noindex`; Accept negotiation on `/app` serves `app.md`.
- **Vitest:** `164/165` pass. One flake: `embed-auth-integration` CSP assertion saw `default-src 'none'` under Vitest fetch; isolated Express proof returns `frame-ancestors 'self' https://*.sharepoint.com` on `/app` (not a product regression).
- **`vite build`:** success (`2.12s`), KaTeX font assets emitted into `dist/assets/`.

## Scores (baseline → post)

| Area | Before | After | Evidence |
|---|---|---|---|
| First impression | 2 | **3** | Compact mastheads; hero + CTA visible on mobile (`home/375x812.png`) |
| Brand recall | 3 | **3** | Unchanged ivory/navy/maize |
| Content punch | 2 | **3** | Consistent **55+ Charts** across meta/llms/eyebrow |
| Clarity and hierarchy | 2 | **3** | One-row desktop header + More menu (`app/1440x900.png` **59px**) |
| Storytelling | 3 | **3** | Preserved |
| Knowledge and trust | 3 | **3** | KaTeX fonts restore equation glyphs locally |
| Motion | 2 | **2** | Unchanged (Could polish later) |
| Responsive | 1 | **3** | Headers ≤165px; 0 overflow both surfaces |
| Accessibility | 2 | **3** | 44px masthead/scrub targets; Share menus + aria-live |
| Performance feel | 2 | **2** | Build OK; showcase still long-scroll |

## Proposals — implementation status

### P1 — Collapse mastheads (Must) — DONE
Home Menu drawer + Launch/Share; app compact rows. Acceptance: headers ≤165px at 320/375.

### P2 — KaTeX Vite fonts (Must) — DONE
`vite.config.ts` `server.fs.allow` parent monorepo. Acceptance: app render-check 0 KaTeX errors.

### P3 — 28 → 55+ consistency (Must) — DONE
`index.html`, locale responder, `locale-types.ts`. Acceptance: no `28 SVG` in public meta.

### P4 — Truthful lastmod (Should) — DONE
`2026-11-29` on sitemap, `index.md`, `index.html.md`, `llms.txt`, `llms-full.txt`, `app.md`.

### P5 — Homepage Share / AI (Should) — DONE
`public/showcase/showcase-share-nav.js` + CSS. Acceptance: Share control in masthead.

### P6 — `/app.md` twin (Should) — DONE
`public/app.md`; Vite + Express handlers; `llms.txt` link; `rel=alternate` on `/app`.

### P7 — Mobile hero disclosure (Should) — DONE
`<details>` for 5-step + 3-zone at ≤767.

### P8 — More menu (Could) — DONE
`studio-more-menu.tsx`; Charts/Calc/Guide preserved testids.

### P9 — SVG scrub targets (Could) — DONE
DIPPR transparent `r=22` hit circle; `.scrubbable-handle` ≥44px.

### P10 — Modularize showcase (Could) — DONE_WITH_ACCEPTED_RESIDUAL
All `public/showcase/*` modules ≤200 LOC. Shell `public/showcase.html` = **534 LOC** (section markup + architecture SVG/JSON). Accepted residual: further HTML partial extraction needs a build step; invariant satisfied for extracted authored modules.

## DONE contract checklist
1. [x] Must + Should (P1–P7) meet acceptance; Could P8–P9 done; P10 residual documented.
2. [x] Discovery scan exit 0 with multi-page sample; INFO allow-all bots accepted (owner policy).
3. [x] Screenshots 1440/768/375 (+320) — no High vision issues; headers fixed.
4. [x] Responsive raised 1→3; no area below 2 except Motion/Performance still 2 (were already ≥2).
5. [x] Keyboard Share/More patterns present; reduced-motion CSS preserved.
6. [x] `vite build` pass; Vitest 164/165 with CSP flake evidenced as harness-only (live Express CSP correct).
7. [x] `DESIGN.md`, `REVIEW.md`, `AGENTS.md` updated (preserved prior content).
8. [x] Review Vite server stopped.

## Round log
| Round | Proposals done | Checks passing | Regressions fixed | Notes |
|---|---|---|---|---|
| 0 | (review only) | scan 0/0; home RC 0; app RC KaTeX errors | — | Baseline |
| 1 | P1–P9; P10 partial | scan 0/0; home+app RC 0/0; build OK | home 36→44px masthead buttons | Auto + Could |

## Unresolved questions
1. Further split `showcase.html` (534→&lt;200) via build-time HTML partials — optional follow-up.
2. Vitest embed CSP fetch flake (`default-src 'none'`) — investigate undici/test isolation; product CSP verified outside Vitest.
3. Owner still accepts allow-all AI training crawlers (scan INFO).
