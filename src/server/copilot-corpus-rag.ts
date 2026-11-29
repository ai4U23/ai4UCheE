// Fail-open (<250 ms) 6-book FTS5 textbook RAG helper for Tier-2 gemini-4-argon-low Co-Pilot.
// Sanitizes prompts (stop-words + Vietnamese diacritics) for SQLite FTS5 AND matching.

export interface RagEvidenceResult {
  evidenceXml: string;
  citations: string[];
  sourceMode: 'fts5' | 'toc_fallback' | 'offline';
}
export interface RagQueryInput { prompt: string; activeWorkbench: string; selectedChips?: string[]; }
export interface FetchRagEvidenceInput extends RagQueryInput {
  selectedChips: string[];
  maxHits?: number;
  fetchImpl?: typeof fetch;
  sidecarUrl?: string;
}
type SidecarHit = {
  book_id?: string; short_title?: string; snippet?: string; title?: string;
  chapter_title?: string; citation?: string; pdf_page?: number; sec_page?: string | null;
};

const OFFLINE_RESULT: RagEvidenceResult = { evidenceXml: '', citations: [], sourceMode: 'offline' };
const RAG_TIMEOUT_MS = 250;
const MAX_SNIPPET_CHARS = 260;
const MAX_XML_CHARS = 990;

const WORKBENCH_DEFAULTS: Record<string, string> = {
  'wb2-thermo-dippr': 'DIPPR', 'wb3-hydraulics': 'Fanning Darcy',
  'wb4-distillation': 'McCabe-Thiele Fair', 'wb6-kinetics-reactors': 'Levenspiel Thiele',
  'wb1-visual-verifier': 'Perry Moody', 'wb5-handbook-atlas': 'Perry Table',
};

const TRIGGER_RULES: ReadonlyArray<[RegExp, readonly string[]]> = [
  [/áp suất hơi|hơi bão hòa/i, ['DIPPR']],
  [/xâm thực|bọt khí|\bnpsha\b|\bnpshr\b/i, ['NPSH', 'cavitation']],
  [/ma sát|đường ống|\bfanning\b.*\bdarcy\b|\bdarcy\b.*\bfanning\b/i, ['Fanning', 'Darcy']],
  [/chưng cất|đĩa|mccabe[-\s]*thiele/i, ['McCabe-Thiele']],
  [/ngập lụt|ngập tháp/i, ['flooding']],
  [/thoát nhiệt|chạy trốn/i, ['Semenov', 'runaway']],
  [/xúc tác|khuếch tán/i, ['Thiele', 'modulus']],
  [/van an toàn|cháy nổ|api\s*520/i, ['API', '520']],
];

const STOP_WORDS = new Set((
  'a an the and or but if then than so as at by for from in into of on to with vs versus between about is are was were be been ' +
  'do does did can could would should will may might must have has had why what how when where who which this that these those it ' +
  'its my me we you your not no yes all any some each both few more less most other such like same different new old good bad ' +
  'high low bigger smaller explain describe tell show help check verify make get give find use used using need want fail fails ' +
  'work works mean means cause causes happen happens difference calculate compute solve please eq fig sec ch page table chart ' +
  'graph plot curve parameter value unit crop visual equation mode wb1 wb2 wb3 wb4 wb5 wb6 tai sao vi lam gi the nao la cua va ' +
  'hay hoac trong ngoai tren duoi cho voi tu den khi neu thi ma nhu ve theo bao nhieu cac nhung mot hai ba co khong duoc bi ra ' +
  'vao len xuong tang giam hon kem qua nay kia day ai toi ban xem giup tinh kiem tra sua chong chay no an toan van'
).split(' '));

function extractCleanTokens(text: string, tokens: string[], seen: Set<string>): void {
  const hasVi = /[\u00C0-\u1EF9]/.test(text);
  for (const [re, mapped] of TRIGGER_RULES) {
    if (!re.test(text)) continue;
    for (const t of mapped) if (!seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); tokens.push(t); }
  }
  for (const raw of text.split(/\s+/)) {
    if (/[^\x20-\x7E]/.test(raw)) continue;
    const cleaned = raw.replace(/'s$/i, '').replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
    if (cleaned.length < 2 || !/^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(cleaned)) continue;
    if (/^\d+(?:\.\d+)?$/.test(cleaned) || /^[A-Za-z]{1,2}-\d+$/.test(cleaned) || /^\d+-\d+$/.test(cleaned)) continue;
    const lower = cleaned.toLowerCase();
    if (STOP_WORDS.has(lower) || seen.has(lower)) continue;
    if (hasVi && cleaned.length < 4 && cleaned === lower) continue;
    seen.add(lower);
    tokens.push(cleaned);
  }
}

/** Build a compact (<= 3 ASCII tokens) FTS5-safe query from prompt, chips, and workbench defaults. */
export function buildCorpusRagQuery(input: RagQueryInput): string;
export function buildCorpusRagQuery(prompt: string, activeWorkbench: string, selectedChips?: string[]): string;
export function buildCorpusRagQuery(
  promptOrInput: string | RagQueryInput,
  activeWorkbenchArg = '',
  selectedChipsArg: string[] = [],
): string {
  const { prompt, activeWorkbench, selectedChips = [] } = typeof promptOrInput === 'string'
    ? { prompt: promptOrInput, activeWorkbench: activeWorkbenchArg, selectedChips: selectedChipsArg }
    : promptOrInput;
  const tokens: string[] = [];
  const seen = new Set<string>();
  extractCleanTokens(prompt ?? '', tokens, seen);
  if (tokens.length < 1 && selectedChips.length > 0) extractCleanTokens(selectedChips.join(' '), tokens, seen);
  return tokens.length >= 1 ? tokens.slice(0, 3).join(' ') : (WORKBENCH_DEFAULTS[activeWorkbench] ?? 'Perry Table');
}

const escapeXml = (v: string): string =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function capSnippet(raw: string, maxChars: number): string {
  const safe = escapeXml(raw.replace(/\s+/g, ' ').trim());
  if (safe.length <= maxChars) return safe;
  let cut = safe.slice(0, Math.max(0, maxChars - 3)).trimEnd();
  const ampIdx = cut.lastIndexOf('&');
  if (ampIdx > cut.length - 6 && !cut.slice(ampIdx).includes(';')) cut = cut.slice(0, ampIdx).trimEnd();
  return `${cut}...`;
}

function formatEvidence(hits: SidecarHit[], sourceMode: 'fts5' | 'toc_fallback', maxHits: number): RagEvidenceResult {
  const header = `<textbook-evidence sourceMode="${sourceMode}">`;
  let used = header.length + '</textbook-evidence>'.length + 1;
  const lines: string[] = [];
  const citations = new Set<string>();
  for (const hit of hits.slice(0, maxHits)) {
    const rawSnippet = hit.snippet || hit.title || hit.chapter_title || '';
    const cite = (typeof hit.citation === 'string' && hit.citation.trim()) ||
      `[${hit.short_title || hit.book_id || 'Textbook'}${hit.pdf_page ? `, PDF p. ${hit.pdf_page}` : ''}]`;
    if (!rawSnippet.trim() && !cite) continue;
    const book = hit.book_id || hit.short_title || 'corpus';
    const pageAttr = hit.sec_page ? ` page="${escapeXml(String(hit.sec_page))}"` : hit.pdf_page ? ` page="PDF ${hit.pdf_page}"` : '';
    const prefix = `<hit book="${escapeXml(book)}" cite="${escapeXml(cite)}"${pageAttr}>`;
    const budget = MAX_XML_CHARS - used - prefix.length - 7;
    if (budget < 24) break;
    const line = `${prefix}${capSnippet(rawSnippet || cite, Math.min(MAX_SNIPPET_CHARS, budget))}</hit>`;
    lines.push(line);
    used += line.length + 1;
    citations.add(cite);
  }
  if (lines.length === 0) return OFFLINE_RESULT;
  return { evidenceXml: `${header}\n${lines.join('\n')}\n</textbook-evidence>`, citations: Array.from(citations), sourceMode };
}

/** Query the local perry-engine 6-book FTS5 corpus with a strict 250 ms fail-open timeout. */
export async function fetchCopilotTextbookEvidence(input: FetchRagEvidenceInput): Promise<RagEvidenceResult> {
  if (!input.fetchImpl && process.env.VITEST && process.env.PERRY_RAG_LIVE_TEST !== '1') return OFFLINE_RESULT;
  const query = buildCorpusRagQuery(input);
  const maxHits = Math.max(1, Math.min(10, input.maxHits ?? 3));
  const base = (input.sidecarUrl || process.env.PERRY_SIDECAR_URL || 'http://127.0.0.1:8001').replace(/\/+$/, '');
  const url = `${base}/api/v1/textbooks/search?q=${encodeURIComponent(query)}&max_results=${maxHits}`;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const res = await Promise.race([
      (input.fetchImpl ?? fetch)(url, { signal: AbortSignal.timeout(RAG_TIMEOUT_MS) }),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('RAG timeout')), RAG_TIMEOUT_MS); }),
    ]);
    if (!res.ok) return OFFLINE_RESULT;
    const data = (await res.json()) as { source_mode?: string; fallback?: string; results?: SidecarHit[] };
    if (data?.fallback === 'offline' || !Array.isArray(data?.results) || data.results.length === 0) return OFFLINE_RESULT;
    return formatEvidence(data.results, data.source_mode === 'toc_fallback' ? 'toc_fallback' : 'fts5', maxHits);
  } catch { return OFFLINE_RESULT; } finally { if (timer !== undefined) clearTimeout(timer); }
}
