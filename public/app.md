# ai4UCheE — Interactive Chemical Engineering Workbench (/app)

Canonical URL: https://chemeng.ai4u.now/app
Markdown Twin: https://chemeng.ai4u.now/app.md
Homepage: https://chemeng.ai4u.now/
Last Updated: 2026-11-29

Live 3-Zone AI-Native Studio (`1 Top Bar · 1 Interactive SVG Canvas · 1 Sticky AI Co-Pilot`) for chemical engineering students (`Learn Mode`, default) and plant/process engineers (`Plant Mode`). Default landing lab: Year 2 Thermodynamics & DIPPR (`wb2-thermo-dippr`). Bilingual English (`en`) and Vietnamese (`vi` via `/app?lang=vi`).

## Inventory (public claims)
- **6 canonical textbooks:** Perry's 9th Ed., Fogler 7th Ed., Bird-Stewart-Lightfoot Revised 2nd Ed., Smith-Van Ness-Abbott 9th Ed., Seader 4th Ed., Crowl & Louvar 4th Ed.
- **55+ interactive SVG charts & nomographs** across 5 Subject Labs + the WB1 Calibrated Nomograph Verifier (including 10 calibrated multi-book nomographs).
- **24 realistic composite plant problems** (`L1 · L2 · L3 · L4`) with Fogler & LeBlanc 6-stage troubleshooting.
- **3-stage White-Box KaTeX proofs** with explicit `psig` vs `psia` and Fanning `f_F` vs Darcy `f_D = 4·f_F` guardrails.

## Subject Labs (deep links)
- Thermodynamics & DIPPR: `/app?wb=wb2-thermo-dippr`
- Fluid & Transport Hydraulics: `/app?wb=wb3-hydraulics`
- Separations & McCabe-Thiele: `/app?wb=wb4-distillation`
- Kinetics & Reactor Design: `/app?wb=wb6-kinetics-reactors`
- 25-Section Perry Atlas: `/app?wb=wb5-handbook-atlas`
- Charts & Nomograph Verifier: `/app?wb=wb1-visual-verifier`

## Agent & data boundary
Interactive sliders and equations run locally in the browser. `POST /api/copilot` sends only prompt text, selected chips, and numerical `<current-screen>` parameters to the AI4U.now gateway (ephemeral; no personal identifiers). Calculations are educational / preliminary screening — not PE sign-off.

See also: [Homepage twin](https://chemeng.ai4u.now/index.md) · [llms.txt](https://chemeng.ai4u.now/llms.txt) · [llms-full.txt](https://chemeng.ai4u.now/llms-full.txt)
