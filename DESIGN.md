# DESIGN.md — ai4UCheE Sovereign Design System

## Brand Essence
**Modern scholarly chemical engineering handbook meets tactile AI-native studio** — blending 6 canonical ChE textbooks (*Perry's 9th Ed.*, *Fogler*, *Bird-Stewart-Lightfoot*, *Smith-Van Ness-Abbott*, *Seader*, *Crowl & Louvar*) with live interactive SVG nomographs, 3-stage White-Box KaTeX proofs, and bi-directional AI Co-Pilot slider control.

## Art Direction & Register
- **Register:** Product + Reference Atlas (`Learn Mode` for ChE students · `Plant Mode` for EPC/process engineers).
- **Character & World:** Scholarly, exact, tactile — printed chemical engineering handbooks, calibrated log-log nomographs, and control-room P&ID calculation sheets on warm archival paper (`#FBF6EC` / `#F5F0E0`) with deep navy ink (`#071A33`) and brass/maize calibration accents (`#E8C547`).
- **3-Zone AI-Native Studio ("1 Bar · 1 Canvas · 1 Agent"):**
  - **Zone 1 (Top Studio Bar):** Compact dark masthead (`#071A33`) with `ai4UCheE` brand + 5-second value-prop eyebrow (`6-Book ChE Solver · 55+ Charts · 24 Plant Problems`), `<Active Subject> · 5 Labs ▾` switcher, `L1 · L2 · L3 · L4 · Browse All 24 Problems ▾` launcher, `Learn` / `Plant` persona switcher, `Charts` (`WB1`), `Calc Sheet`, and `Share / AI` (`<PageAxShareMenu />`). On phone (`≤767px`) the tertiary tools (`Charts` / `Calc Sheet` / `Guide` / `Share / AI`) collapse behind one locale-aware `Tools ▾` disclosure (`<ShellToolsDisclosure />`, matchMedia-gated; inline on desktop + jsdom) so the actions row stays a single compact line.
  - **Zone 2 (Interactive Engineering Canvas):** Primary interactive SVG diagram/nomograph + single-line `34px` `<ScrubbableNumberInput />` dials above the fold; progressive-disclosure drawers (`Show Math Proofs`, `More Diagrams`, `6-Stage Investigation`) below.
  - **Zone 3 (Sticky AI Co-Pilot Inspector):** Live `<current-screen>` sync pill, inline `genui-stream` proof cards, Point-and-Ask chip tray (`+ Ask`), 1-tap What-If quick actions, and natural-language slider mutation composer.

## Tokens (`src/styles/theme-tokens.css`)

### Color Palette
| Token | Value | Usage |
|---|---|---|
| `--ivory` / `--bg-canvas` | `#fbf6ec` | Primary Institutional Ivory page background |
| `--paper` / `--bg-panel` | `#f5f0e0` | Secondary workbench panel surface |
| `--bg-elevated` | `#ffffff` | Elevated cards, inputs, and inner split cards |
| `--navy-deep` / `--ink-primary` | `#071a33` | Primary body ink and top studio masthead |
| `--navy` / `--accent-primary` | `#0f1b3d` | Primary SVG curve strokes and header buttons |
| `--muted-foreground` / `--ink-muted` | `#3b455d` | Muted labels/subtitles (WCAG 2.2 AA ≥ 4.5:1) |
| `--border-grid` | `#dfd6c0` | Hairline card and table borders |
| `--maize` / `--accent-maize` | `#e8c547` | Active tabs, Point-and-Ask halos, focus rings, SVG handles |
| `--maize-soft` | `#f7dca6` | High-contrast gold text on dark navy surfaces |
| `--status-pass` | `#15803d` | Safe operating point / pass verdict |
| `--status-warn` | `#b45309` | Engineering caution / coaching callout |
| `--status-danger` | `#b91c1c` | Cavitation, flooding, or Semenov runaway hazard |

### Typography (Synchronized with `ai4UMasterplan` / `https://quyhoach.ai4u.now/`)
- **Google Fonts Bundle (`index.html` & `public/showcase.html`):** `Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=JetBrains+Mono:wght@400;500;600&family=Karla:wght@300;400;500;600;700&display=swap`.
- **Display & Headings (`--font-display`):** `'Cormorant Garamond', ui-serif, Georgia, serif` (weight `600`, `letter-spacing: -0.015em` to `-0.025em`, `font-feature-settings: "lnum", "tnum"`, `text-wrap: balance`, no trailing periods on headings).
  - **Masthead Brand Title (`.brand-title-group h1` / `.brand-cluster h1`):** `18px` (`1.125rem`), `font-weight: 600`.
  - **Showcase Section Display (`h2.section-title`):** `clamp(2.25rem, 3.8vw, 3.5rem)`, `line-height: 1.04`, `letter-spacing: -0.025em`.
  - **Showcase Card Heading (`.card h3`):** `24px` (`1.5rem`), `line-height: 1.2`.
  - **Workbench Lab Heading (`.wb-panel h2`):** `clamp(22px, 2vw, 28px)` (`1.375rem`–`1.75rem`), `line-height: 1.15`.
  - **Tutor / Sub-Panel / Modal Heading (`.wb-tutor-card h3`, `.modal-sticky-header h3`):** `20px` (`1.25rem`), `line-height: 1.25`.
- **UI & Narrative Body (`--font-sans`):** `'Karla', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif` (weights 300–700; `line-height: 1.5`, `-webkit-font-smoothing: antialiased`, `text-rendering: optimizeLegibility`).
  - **Showcase Base & Lead:** `16px` (`1rem`) body, `clamp(1rem, 1.25vw, 1.125rem)` section lead, `14px` (`0.875rem`) card body copy, `11px` (`0.6875rem`) uppercase tracked eyebrows (`letter-spacing: 0.22em`).
  - **Interactive Workbench Studio (`/app`):** `14px` (`0.875rem`) application body, panel subtitles, controls (`button`, `select`, `input`, `label`), chat messages, GenUI cards, verdicts, and coaching notes; `12px` (`0.75rem`) compact header/toolbar pills and table cells; `10px` (`0.625rem`) uppercase masthead eyebrow.
- **Calculations, Units & Citations (`--font-mono`):** `'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace` with `font-variant-numeric: tabular-nums lining-nums` and `<KaTeXBlock />` for symbolic/substituted equations. Mono badges and stage labels use `11px`–`12px`, `font-weight: 500`–`600`.

### Spacing, Nested Radii & Elevation
- **4px Spacing Grid:** `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--header-height` (`52px`).
- **Nested Radius (`outer = inner + padding`):** `12px` on top-level `.wb-panel` / `.chat-drawer` (`16px` padding) -> `10px` on inner sub-cards (`12px` padding) -> `8px` on buttons/inputs -> `6px` on quiet mono tags/badges. All borders use solid `1px solid var(--border-grid)` hairlines (no dashed borders).
- **Shadow (`--shadow-lift`):** `0 1px 2px rgb(7 26 51 / 0.06), 0 4px 12px rgb(7 26 51 / 0.06)` on top-level panels; nested `.wb-panel .wb-panel` stays flat (`box-shadow: none`). No colored glow shadows or purple/gold radial background washes.

## Motion Principles (`src/lib/framer-motion-tokens.ts` & `src/styles/framer-motion-surfaces.css`)
- **Entrance (`FramerEntranceStage`):** `opacity: 1` initial state (never `opacity: 0`, preventing blank crawler/WAAPI traps), subtle translate/transition (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Shared-Layout Pill Spring (`FRAMER_LAYOUT_SPRING`):** `{ type: 'spring', stiffness: 500, damping: 60, mass: 1 }`.
- **Quiet Status Dot (`SwarmPulseDot`):** Static `8px` solid status indicator (no infinite pulsing halo animation). Buttons use `whileTap={{ scale: 0.98 }}` without vertical hover-lift (`translateY`).
- **SVG Scrub Guard:** Never apply `scale()` or `translateY()` hover transforms or neon `drop-shadow` filters to `.wb-crop-stage` or `<svg>` elements so `getBoundingClientRect()` inside `clientPointToViewBox` remains pixel-exact.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` collapses all animation and transition durations to `0.01ms`.

## Responsive Breakpoints
- **`> 1120px` (Desktop Studio):** 1-row `.shell-header` (`grid-template-columns: auto 1fr auto`) + 2-column `.shell-workspace` (`minmax(0, 1.78fr) minmax(320px, 370px)`).
- **`768px–1120px` (Tablet):** 2-row `.shell-header` (`grid-template-columns: 1fr auto` with `.mission-bar` spanning `1 / -1` on row 2) so zero horizontal overflow occurs at `768×1024`; `.shell-workspace` and `.wb-split` stack to `minmax(0, 1fr)` below `1080px`.
- **`≤ 767px` (Mobile & 320px Reflow):** Single-column header and workspace, `44px` touch targets on canvas controls, compact `36px` header buttons so the masthead stays `≤ 20%` of viewport height — enforced by e2e `T10c` (`≤160px` @375+320, EN+VI; the `Tools ▾` disclosure keeps the actions row a single line).

## Voice, Tone & Do / Don't
- **Do:** Pair every calculated number with its physical unit (`psig` vs. `psia`), explicit friction basis (`f_F` vs. `f_D = 4·f_F`), and bracketed textbook anchor (`[Perry's 9th Ed., Fig. 6-9, p. 6-10]`).
- **Do:** Keep all CSS and TypeScript source files strictly `< 200` lines of code (`AGENTS.md` Invariant #2).
- **Don't:** Render equations as raw ASCII text when `<KaTeXBlock />` or `<WhiteBoxEquationCard />` applies, or expose raw internal IDs (`wb1-visual-verifier`) as user-facing titles without a friendly label.
