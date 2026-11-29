---
title: "R8 ak-fix --advice: phone masthead 157px via 36px shell-pill exemption + Tools disclosure"
date: 2026-11-29
summary: "Masthead 229-309px vs 165px gate — root cause was CSS overriding documented DESIGN.md 36px intent; fixed, deployed, prod-verified 157px x4 cells EN/VI"
---

# R8 ak-fix --advice: phone masthead 157px via 36px shell-pill exemption + Tools disclosure

## What happened
R8 OBS-1 (masthead 229px @375 / 309px @320 vs REVIEW.md ≤165px) resolved via `ak-fix --advice all` under kongming supervision (3 consults: design fork → failed-verify → final GO).

Root cause: NOT a stale gate — `DESIGN.md:60` already documented "compact 36px header buttons"; the global `button,select,input{min-height:44px}` a11y rule (≤767px block) had silently overridden documented intent, and R6-era `flex-wrap` overrides turned the mission/actions rails into 2-line blocks (86px mission @320).

Changes (commit 8ba8319, deployed to chemeng, prod-verified):
- `.shell-header`-scoped 36px pill exemption in the ≤767 block (WCAG 2.5.8 AA holds; 44px stays for canvas controls)
- New `tools-disclosure.tsx` (86 LOC): phone-only Tools ▾ disclosure (Charts/Calc Sheet/Guide/Share), matchMedia ≤767, jsdom-safe inline fallback (desktop DOM + 7 testid-clicking unit files untouched), closed = house studio-drawer-collapsed, open = position:fixed JS-anchored popover (resize + capture-phase scroll listeners)
- Mission + actions rows restored to house nowrap scrollable rail pattern (overflow-x:auto + flex-shrink:0 children)
- VI brand row: lab-switcher-pill 52vw + brand-eyebrow 34vw ellipsis caps
- app-shell.tsx 197→185 LOC via persona-pill.tsx extraction; toolsBtn EN/VI dictionary key
- T10c e2e guard: masthead ≤160 @375+320 EN+VI + overflowX + disclosure open/close (outcome-level assertions after kongming counsel)
- DESIGN.md Zone-1 + ≤767 breakpoint synced; REVIEW.md gate unchanged (holds again)

## Key lessons
1. Playwright toBeVisible/toBeHidden is blind to ancestor clipping AND to clip-path/opacity zero-surface children: (a) child toBeHidden under studio-drawer-collapsed never passes (children keep layout boxes); (b) the fixed-popover defect (actions rail overflow-x:auto clips absolute popovers) passed a green e2e and was only caught by the invariant-7 screenshot pass. Screenshots remain the arbiter of visual truth.
2. Playwright 1.64 has no cpuThrottling context option — a passed-unknown key is silently ignored at runtime (gadget-perf "13ms @4x" was unthrottled; real CDP throttle → 56ms, still green).
3. A stray nested clone (ai4UCheE/ai4UCheE/, 139MB, @da68f42 + UNCOMMITTED parallel ak-enhance-ux-ax work from 07:22 same day: desktop StudioMoreMenu redesign, homepage masthead, public/app.md, AX surfaces — touches the SAME files) was quarantined to ~/ai4u/_quarantine-r8-stray-clone, NOT merged. It is 3 commits behind origin/main and conflicts with 8ba8319 in app-shell.tsx/theme-tokens.css/workbench-components.css/vi-shell-dictionary.ts.

## Decision
Gate stays ≤165px (no rewrite): restore documented intent at the CSS source instead of enshrining a 309px masthead (kongming verdict; options C float-mission and A gate-rewrite rejected with rationale).

## Next steps
- USER: reconcile ~/ai4u/_quarantine-r8-stray-clone (uncommitted ux-ax work stream) against 8ba8319 before it is lost or blindly merged.
- Post-round tickets: toggle-mission-bar dead affordance (studio-drawer-collapsed with no media query, all viewports); tests/e2e/README.md note on toBeVisible ancestor-clipping blindness; Escape-to-close for shell popovers (a11y pass).

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
