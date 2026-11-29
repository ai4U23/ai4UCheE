# Research Eval Report: `ai4UCheE` 6-Book FTS5 Grounding Audit

**Corpus Mode:** `fts5` · **Total Chunks:** `10,760` · **Table Chunks:** `2,073`
**Prompt Coverage:** `18/20` (`90.0%`) · **Books Reached:** `6/6` (bsl-2e, crowl-4e, fogler-7e, perry-9e, seader-4e, svna-9e) · **Warm p95 Latency:** `8.62 ms`

| # | Benchmark Prompt | Query | Filter | Passages | Tables | Latency | Top Citation |
|---|---|---|---|---:|---:|---:|---|
| 1 | EN: Moody friction 4x trap | `Fanning Darcy` | `perry-9e` | 2 | 0 | 3.37 ms | [Perry's 9th Ed., '6-8 FLUID AND PARTICLE DYNAMICS', PDF pp. 593-594] |
| 2 | EN: DIPPR vapor pressure | `DIPPR` | `perry-9e` | 3 | 2 | 1.16 ms | [Perry's 9th Ed., 'THERMAL TRANSPORT PROPERTIES', PDF pp. 330-331] |
| 3 | EN: McCabe-Thiele stages | `McCabe Thiele` | `seader-4e` | 3 | 2 | 3.44 ms | [Seader 4th Ed., '§7.2 McCABE-THIELE GRAPHICAL METHOD FOR TRAYED TOWERS', PDF pp. 219-220] |
| 4 | EN: CSTR/PFR sizing | `Levenspiel` | `fogler-7e` | 3 | 0 | 1.89 ms | [Fogler 7th Ed., Ch. 2: Conversion and Reactor Sizing] |
| 5 | EN: Catalyst effectiveness | `Thiele modulus` | `fogler-7e` | 3 | 0 | 1.5 ms | [Fogler 7th Ed., Ch. 15: Internal Diffusion and Reaction] |
| 6 | EN: Thermal runaway | `Semenov` | `crowl-4e` | 0 | 0 | 45.34 ms | (none) |
| 7 | EN: LFL/UFL/LOC safety | `flammability` | `crowl-4e` | 3 | 2 | 2.45 ms | [Crowl & Louvar 4th Ed., 'Crowl & Louvar 4th Ed.', PDF pp. 340-342] |
| 8 | EN: API 520 relief sizing | `relief` | `crowl-4e` | 3 | 2 | 1.85 ms | [Crowl & Louvar 4th Ed., 'Problems', PDF pp. 593-594] |
| 9 | EN: BSL transport momentum | `Newtonian viscosity` | `bsl-2e` | 3 | 2 | 2.76 ms | [BSL Transport 2nd Ed., 'Polymeric Liquids', PDF pp. 245-249] |
| 10 | EN: Activity models / VLE | `Wilson NRTL` | `svna-9e` | 0 | 0 | 8.62 ms | (none) |
| 11 | EN/VI: Pump cavitation | `NPSH cavitation` | `all` | 3 | 2 | 1.65 ms | [Perry's 9th Ed., 'PUMPS AND COMPRESSORS', PDF p. 827] |
| 12 | EN: Fair column flooding | `flooding` | `seader-4e` | 3 | 1 | 1.36 ms | [Seader 4th Ed., '§6.6.1 Flooding and Tray Diameter', PDF pp. 185-187] |
| 13 | EN: Absorption/stripping | `Kremser` | `seader-4e` | 3 | 1 | 1.14 ms | [Seader 4th Ed., '§6.4 KREMSER GROUP METHOD FOR MULTICOMPONENT ABSORPTION AND STRIPPING', PDF pp. 175-176] |
| 14 | EN: Humidification chart | `psychrometric` | `perry-9e` | 3 | 0 | 1.43 ms | [Perry's 9th Ed., 'PSYCHROMETRIC CALCULATIONS', PDF p. 1055] |
| 15 | EN: Shell-and-tube LMTD | `heat exchanger LMTD` | `perry-9e` | 3 | 2 | 2.09 ms | [Perry's 9th Ed., 'Heat-Transfer Equipment', PDF p. 949] |
| 16 | EN: Ergun u_mf | `fluidization` | `perry-9e` | 3 | 2 | 1.21 ms | [Perry's 9th Ed., '19-28 REACTORS', PDF p. 1723] |
| 17 | EN: Breakthrough / LUB | `adsorption Langmuir` | `perry-9e` | 3 | 2 | 1.56 ms | [Perry's 9th Ed., '16-12 ADSORPTION AND ION EXCHANGE', PDF p. 1457] |
| 18 | EN: Peng-Robinson EOS | `fugacity coefficient` | `all` | 3 | 2 | 2.08 ms | [Smith-Van Ness-Abbott 9th Ed., 'xvii', PDF p. 13] |
| 19 | EN: Unsteady thermal safety | `runaway reactor` | `fogler-7e` | 3 | 0 | 2.37 ms | [Fogler 7th Ed., Ch. 13: Unsteady-State Nonisothermal Reactor Design] |
| 20 | Table query: DIPPR tables | `vapor pressure` | `perry-9e` | 3 | 2 | 2.9 ms | [Perry's 9th Ed., 'LIQUID/LIQUID AND VAPOR/LIQUID/ LIQUID EQUILIBRIA', PDF p. 501] |
