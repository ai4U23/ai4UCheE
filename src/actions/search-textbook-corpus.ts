// 6-Book Textbook FTS5 corpus search, coverage stats, and structured table index actions (< 155 LOC).
import { authedFetch } from '../lib/api-fetch';

const SIDECAR =
  typeof window !== 'undefined'
    ? ''
    : typeof process !== 'undefined' && process.env?.PERRY_SIDECAR_URL
      ? process.env.PERRY_SIDECAR_URL
      : 'http://127.0.0.1:8001';

async function getCorpusJson<T>(path: string): Promise<T> {
  const res = await authedFetch(`${SIDECAR}${path}`);
  if (!res.ok) throw new Error(`Corpus API ${path} failed (${res.status})`);
  return (await res.json()) as T;
}

export interface MultiBookSearchHit {
  book_id: string;
  short_title: string;
  citation: string;
  snippet?: string;
  title?: string;
  chunk_id?: string | null;
  has_table?: boolean;
  sec_page?: string | null;
  pdf_page?: number;
  page_end?: number;
  source_mode?: 'fts5' | 'toc_fallback';
}

export interface CorpusStatsBook {
  book_id: string;
  short_title: string;
  chunk_count: number;
  table_count: number;
  coverage_note: string;
}

export interface CorpusStatsResponse {
  source_mode: 'fts5' | 'toc_fallback';
  total_chunks: number;
  table_chunks: number;
  books: CorpusStatsBook[];
}

export interface TextbookTableHit {
  book_id: string;
  short_title: string;
  table_ref: string;
  title: string;
  columns: string[];
  row_count: number;
  pdf_page: number;
  page_end?: number;
  sec_page?: string | null;
  chunk_id?: string | null;
  preview: string;
  citation?: string;
}

const OFFLINE_CORPUS_HITS: ReadonlyArray<MultiBookSearchHit> = [
  { book_id: 'perry-9e', short_title: "Perry's 9th Ed.", citation: "[Perry's 9th Ed., 'Table 2-8 DIPPR Vapor Pressure & Fig. 6-9 Fanning f_F', PDF p. 88]", snippet: 'DIPPR Eq. 101 vapor pressure constants (Table 2-8, p. 2-53) and Fanning friction chart Fig. 6-9 (p. 6-10)', has_table: true, sec_page: '2-53', pdf_page: 88, source_mode: 'toc_fallback' },
  { book_id: 'fogler-7e', short_title: 'Fogler 7th Ed.', citation: '[Fogler 7th Ed., Ch. 2 (Conversion and Reactor Sizing)]', snippet: 'Levenspiel CSTR rectangle vs PFR integral sizing for isothermal and gas-phase reactors', has_table: false, source_mode: 'toc_fallback' },
  { book_id: 'fogler-7e', short_title: 'Fogler 7th Ed.', citation: '[Fogler 7th Ed., Ch. 15 (Internal Diffusion and Reaction)]', snippet: 'Spherical porous catalyst Thiele modulus phi and internal effectiveness factor eta', has_table: false, source_mode: 'toc_fallback' },
  { book_id: 'bsl-2e', short_title: 'BSL Transport 2nd Ed.', citation: "[BSL Transport 2nd Ed., 'Ch. 6 Friction Factors & Macroscopic Balances', PDF p. 199]", title: 'Friction Factors f_F vs Darcy f_D = 4*f_F & Packed-Bed Ergun Equation', has_table: false, pdf_page: 199, source_mode: 'toc_fallback' },
  { book_id: 'svna-9e', short_title: 'Smith-Van Ness-Abbott 9th Ed.', citation: "[Smith-Van Ness-Abbott 9th Ed., 'Ch. 10 & 12 VLE & Excess Gibbs G^E', PDF p. 18]", title: 'Modified Raoult Law, Wilson vs NRTL/UNIQUAC LLE Phase Split', has_table: true, pdf_page: 18, source_mode: 'toc_fallback' },
  { book_id: 'seader-4e', short_title: 'Seader 4th Ed.', citation: "[Seader 4th Ed., 'Ch. 7 & 9 McCabe-Thiele & Fenske-Underwood-Gilliland', PDF p. 260]", title: 'Multistage Binary Distillation, q-Line & Fair Tray Flooding', has_table: true, pdf_page: 260, source_mode: 'toc_fallback' },
  { book_id: 'crowl-4e', short_title: 'Crowl & Louvar 4th Ed.', citation: "[Crowl & Louvar 4th Ed., 'Ch. 8–9 Thermal Runaway & API 520 Relief Sizing', PDF p. 382]", title: 'Semenov Thermal Runaway Criterion psi_crit = 1/e & Relief Valve psig->psia', has_table: true, pdf_page: 382, source_mode: 'toc_fallback' },
];

const OFFLINE_TABLE_HITS: ReadonlyArray<TextbookTableHit> = [
  { book_id: 'perry-9e', short_title: "Perry's 9th Ed.", table_ref: 'TABLE 2-8', title: 'Vapor Pressure of Inorganic and Organic Liquids (DIPPR Eq. 101)', columns: ['Compound', 'CAS', 'C1', 'C2', 'C3', 'Tmin (K)', 'Tmax (K)'], row_count: 345, pdf_page: 88, page_end: 93, sec_page: '2-53', chunk_id: 'curated:perry-2-8', preview: 'DIPPR Eq. 101: ln(P/Pa) = C1 + C2/T + C3*ln(T) + C4*T^C5 for pure liquids (water, ethanol, benzene).', citation: "[Perry's 9th Ed., TABLE 2-8, Sec-Page 2-53 (PDF pp. 88-93)]" },
  { book_id: 'perry-9e', short_title: "Perry's 9th Ed.", table_ref: 'Fig/Table 6-9', title: 'Fanning Friction Factor (f_F) vs Reynolds Number & Pipe Roughness (f_D = 4 f_F)', columns: ['Re', 'eps/D', 'Fanning f_F', 'Darcy f_D = 4*f_F'], row_count: 40, pdf_page: 438, page_end: 439, sec_page: '6-10', chunk_id: 'curated:perry-6-9', preview: 'Moody/Fanning friction chart data for laminar (f_F = 16/Re) and turbulent Churchill/Colebrook pipe flow.', citation: "[Perry's 9th Ed., Fig/Table 6-9, Sec-Page 6-10 (PDF pp. 438-439)]" },
  { book_id: 'seader-4e', short_title: 'Seader 4th Ed.', table_ref: 'Table 14.1', title: 'Tray & Packed Column Capacity, Fair Flooding & Packing Factors', columns: ['Internals Type', 'Tray Spacing', 'Packing Factor Fp', 'HETP', 'Capacity C_sb'], row_count: 32, pdf_page: 512, page_end: 518, sec_page: '', chunk_id: 'curated:seader-14-1', preview: 'Sieve/valve/bubble-cap tray efficiency, Fair Souders-Brown capacity, and random/structured packing factors.', citation: '[Seader 4th Ed., Table 14.1, PDF pp. 512-518]' },
  { book_id: 'crowl-4e', short_title: 'Crowl & Louvar 4th Ed.', table_ref: 'Table 9-1', title: 'API 520 Pressure Relief Valve Sizing & Standard Orifice Areas', columns: ['Orifice', 'Effective Area (in^2)', 'Kd', 'Service (Vapor/Liquid)'], row_count: 14, pdf_page: 382, page_end: 395, sec_page: '', chunk_id: 'curated:crowl-9-1', preview: 'API 520 standard relief valve orifice designations (D through T), critical/subcritical vapor relief and psig->psia sizing.', citation: '[Crowl & Louvar 4th Ed., Table 9-1, PDF pp. 382-395]' },
  { book_id: 'bsl-2e', short_title: 'BSL Transport 2nd Ed.', table_ref: 'Table 1.1-3', title: 'Viscosities & Momentum/Heat/Mass Transport Properties of Fluids', columns: ['Substance', 'Temp (C)', 'Viscosity mu (mPa*s)', 'k', 'D_AB'], row_count: 28, pdf_page: 28, page_end: 29, sec_page: '', chunk_id: 'curated:bsl-1-1-3', preview: 'Newtonian viscosity of water, air, gases, and liquids at 1 atm with SI and c.g.s. conversions.', citation: '[BSL Transport 2nd Ed., Table 1.1-3, PDF pp. 28-29]' },
  { book_id: 'svna-9e', short_title: 'Smith-Van Ness-Abbott 9th Ed.', table_ref: 'Table 12.1', title: 'VLE Activity Coefficient Models (Margules, Van Laar, Wilson, NRTL, UNIQUAC)', columns: ['Activity Model', 'g^E/RT', 'Parameters', 'VLE/LLE Applicability'], row_count: 12, pdf_page: 412, page_end: 420, sec_page: '', chunk_id: 'curated:svna-12-1', preview: "Modified Raoult's law gamma_i models for binary and multicomponent non-ideal vapor-liquid equilibria.", citation: '[Smith-Van Ness-Abbott 9th Ed., Table 12.1, PDF pp. 412-420]' },
  { book_id: 'fogler-7e', short_title: 'Fogler 7th Ed.', table_ref: 'Table E-1', title: 'App. E Rate Law Data, Activation Energies & Pre-Exponential Factors', columns: ['Reaction', 'Rate Law -rA', 'Ea (kJ/mol)', 'Frequency Factor A'], row_count: 24, pdf_page: 1, page_end: 1, sec_page: '', chunk_id: 'curated:fogler-e-1', preview: 'Benchmark homogeneous and catalytic rate law kinetic parameters for CSTR, PFR, and PBR reactor sizing.', citation: '[Fogler 7th Ed., Table E-1, PDF p. 1]' },
];

export async function fetchCorpusStatsWithFallback(): Promise<CorpusStatsResponse> {
  try {
    const res = await getCorpusJson<Partial<CorpusStatsResponse>>('/api/v1/textbooks/stats');
    if (res && (res.source_mode === 'fts5' || res.source_mode === 'toc_fallback') && Array.isArray(res.books)) {
      return {
        source_mode: res.source_mode,
        total_chunks: Number(res.total_chunks ?? 0),
        table_chunks: Number(res.table_chunks ?? 0),
        books: res.books,
      };
    }
  } catch {
    // Offline/JSDOM fallback
  }
  return { source_mode: 'toc_fallback', total_chunks: 0, table_chunks: 0, books: [] };
}

export async function searchMultiBookCorpusWithFallback(
  query: string,
  bookId: string = 'all',
  tablesOnly: boolean = false,
): Promise<MultiBookSearchHit[]> {
  const q = query.trim().toLowerCase();
  try {
    const res = await getCorpusJson<{ source_mode?: 'fts5' | 'toc_fallback'; fallback?: string; results?: MultiBookSearchHit[] }>(
      `/api/v1/textbooks/search?q=${encodeURIComponent(query)}&book_id=${encodeURIComponent(bookId)}&tables_only=${tablesOnly ? 'true' : 'false'}&max_results=8`,
    );
    if (res.source_mode === 'fts5' || (res.results && res.results.length > 0)) {
      const mode = res.source_mode ?? (res.fallback ? 'toc_fallback' : 'fts5');
      return (res.results ?? []).map((h) => ({ ...h, source_mode: h.source_mode ?? mode }));
    }
  } catch {
    // Offline/JSDOM fallback
  }
  return OFFLINE_CORPUS_HITS.filter(
    (h) =>
      (bookId === 'all' || h.book_id === bookId) &&
      (!tablesOnly || Boolean(h.has_table)) &&
      (!q || `${h.citation} ${h.snippet ?? ''} ${h.title ?? ''}`.toLowerCase().includes(q)),
  );
}

export async function searchTextbookTablesWithFallback(
  query: string,
  bookId: string = 'all',
): Promise<{ source_mode: 'fts5' | 'toc_fallback'; results: TextbookTableHit[] }> {
  try {
    const res = await getCorpusJson<{ source_mode?: 'fts5' | 'toc_fallback'; results?: TextbookTableHit[] }>(
      `/api/v1/textbooks/tables?q=${encodeURIComponent(query)}&book_id=${encodeURIComponent(bookId)}&max_results=12`,
    );
    if (res.source_mode === 'fts5' || (res.results && res.results.length > 0)) {
      return { source_mode: res.source_mode ?? 'toc_fallback', results: res.results ?? [] };
    }
  } catch {
    // Offline/JSDOM fallback
  }
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = OFFLINE_TABLE_HITS.filter((item) => {
    if (bookId !== 'all' && item.book_id !== bookId) return false;
    if (tokens.length === 0) return true;
    const hay = `${item.book_id} ${item.short_title} ${item.table_ref} ${item.title} ${item.columns.join(' ')} ${item.preview}`.toLowerCase();
    return tokens.some((tok) => hay.includes(tok));
  });
  return { source_mode: 'toc_fallback', results: filtered };
}
