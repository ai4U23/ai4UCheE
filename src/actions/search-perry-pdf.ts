// Zod-typed shared actions for WB1: Perry's PDF resolve, search, crop, and chart verification.
import { z } from 'zod';
import { defineAction } from './define-action';
import { authedFetch } from '../lib/api-fetch';

const SIDECAR =
  typeof window !== 'undefined'
    ? '' // Browser: same-origin relative — the Express host proxies /api/perry/* to the sidecar.
    // Bug fix 261111 (phase-02): the previous port-truthy test fell through to the loopback default
    // on default-port HTTPS origins (chemeng.pvu.ai4u.now, chemeng.ai4u.now) → student's 127.0.0.1:8001.
    : typeof process !== 'undefined' && process.env?.PERRY_SIDECAR_URL
      ? process.env.PERRY_SIDECAR_URL
      : 'http://127.0.0.1:8001';

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await authedFetch(`${SIDECAR}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PerryEngine ${path} failed (${res.status}): ${await res.text()}`);
  return (await res.json()) as T;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await authedFetch(`${SIDECAR}${path}`);
  if (!res.ok) throw new Error(`PerryEngine ${path} failed (${res.status}): ${await res.text()}`);
  return (await res.json()) as T;
}

export const searchPerryPdfAction = defineAction({
  name: 'search-perry-pdf',
  description: 'Resolve a Perry Sec-Page code (e.g. 6-10, 14-37) or search the back-of-book Index.',
  schema: z.object({
    sec_page: z.string().optional(),
    query: z.string().optional(),
    max_results: z.number().int().min(1).max(30).default(15),
  }),
  async handler(input) {
    if (input.sec_page) {
      return await getJson(`/api/v1/pdf/resolve?sec_page=${encodeURIComponent(input.sec_page)}`);
    }
    if (input.query) {
      return await getJson(
        `/api/v1/pdf/search-index?q=${encodeURIComponent(input.query)}&max_results=${input.max_results}`,
      );
    }
    throw new Error('Provide either sec_page or query');
  },
});

export const cropPerryPageAction = defineAction({
  name: 'crop-perry-page',
  description: 'Render a high-DPI PNG crop of a Perry page with optional calibrated crosshair or row highlight.',
  schema: z.object({
    sec_page: z.string().min(3),
    clip_rect_norm: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
    dpi: z.number().int().min(72).max(300).default(180),
    axis_calibration: z.record(z.unknown()).optional(),
    point_x: z.number().optional(),
    point_y: z.number().optional(),
    search_term: z.string().optional(),
  }),
  async handler(input) {
    return await postJson('/api/v1/pdf/crop', input);
  },
});

export const verifyChartReadingAction = defineAction({
  name: 'verify-chart-reading',
  description: 'DeepTutor chart-reading verification with Fanning/Darcy 4x coaching diagnostic.',
  schema: z.object({
    sec_page: z.string().default('6-10'),
    chart_label: z.string().default('FIG. 6-9'),
    user_value: z.number(),
    exact_value: z.number(),
    tolerance_pct: z.number().default(5.0),
    diagnostic: z.enum(['fanning_darcy']).optional(),
  }),
  async handler(input) {
    return await postJson('/api/v1/pdf/verify-chart-reading', input);
  },
});

export interface PerryIndexHit {
  index_pdf_page: number;
  line: string;
  sec_page_refs: string[];
}

const OFFLINE_INDEX_HITS: ReadonlyArray<PerryIndexHit> = [
  { index_pdf_page: 2249, line: 'Conversion factors, pressure psig/psia, 1-4; DIPPR vapor pressure, 2-53', sec_page_refs: ['1-4', '2-53'] },
  { index_pdf_page: 2253, line: 'Fanning and Darcy friction factors, Moody chart, 6-10; NPSHa cavitation, 10-24', sec_page_refs: ['6-10', '10-24'] },
  { index_pdf_page: 2258, line: 'Log-mean temperature difference (LMTD) Bowman F_T correction, 11-4; Psychrometry, 12-4', sec_page_refs: ['11-4', '12-4'] },
  { index_pdf_page: 2261, line: 'Fenske-Underwood-Gilliland distillation, 13-17; Fair flooding C_sb, 14-37; Kremser LLE, 15-7', sec_page_refs: ['13-17', '14-37', '15-7'] },
  { index_pdf_page: 2264, line: 'Langmuir adsorption LUB, 16-8; Fluidized bed Ergun u_mf, 17-3; Cake filtration, 18-3', sec_page_refs: ['16-8', '17-3', '18-3'] },
  { index_pdf_page: 2268, line: 'Reactors CSTR/PFR Levenspiel & Semenov runaway, 19-3; Monod bioreactor washout, 20-83', sec_page_refs: ['19-3', '20-83'] },
  { index_pdf_page: 2271, line: 'Bond Work Index comminution, 21-34; Streeter-Phelps BOD, 22-3; Relief valve API 520, 23-30, 23-57', sec_page_refs: ['21-34', '22-3', '23-30', '23-57'] },
  { index_pdf_page: 2273, line: 'Rankine cycle & Carnot exergy, 24-21; Corrosion rate mpy & alloy PREN, 25-3', sec_page_refs: ['24-21', '25-3'] },
];

export async function searchPerryIndexWithFallback(query: string): Promise<PerryIndexHit[]> {
  const q = query.trim().toLowerCase();
  try {
    const res = await getJson<{ results: PerryIndexHit[] }>(
      `/api/v1/pdf/search-index?q=${encodeURIComponent(query)}&max_results=12`,
    );
    if (res.results && res.results.length > 0) return res.results;
  } catch {
    // Offline/JSDOM fallback to curated 25-section Index entries
  }
  if (!q) return [...OFFLINE_INDEX_HITS];
  const filtered = OFFLINE_INDEX_HITS.filter(
    (h) => h.line.toLowerCase().includes(q) || h.sec_page_refs.some((r) => r.includes(q)),
  );
  return filtered.length > 0 ? filtered : [...OFFLINE_INDEX_HITS];
}

export {
  fetchCorpusStatsWithFallback,
  searchMultiBookCorpusWithFallback,
  searchTextbookTablesWithFallback,
  type CorpusStatsBook,
  type CorpusStatsResponse,
  type MultiBookSearchHit,
  type TextbookTableHit,
} from './search-textbook-corpus';

