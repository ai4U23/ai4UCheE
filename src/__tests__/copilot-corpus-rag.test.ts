import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCorpusRagQuery, fetchCopilotTextbookEvidence } from '../server/copilot-corpus-rag';
import { buildSystemPrompt } from '../server/copilot-route';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('buildCorpusRagQuery', () => {
  it('strips English stop-words and preserves <= 3 clean ASCII ChE tokens', () => {
    const q = buildCorpusRagQuery('Why does Wilson fail for LLE?', 'wb2-thermo-dippr');
    expect(q).toBe('Wilson LLE');
    expect(q.split(/\s+/).length).toBeLessThanOrEqual(3);
  });

  it('maps Vietnamese ChE phrases and strips Vietnamese diacritics', () => {
    const cases: Array<[string, string, string]> = [
      ['Tại sao áp suất hơi bão hòa tăng theo nhiệt độ?', 'wb2-thermo-dippr', 'DIPPR'],
      ['Kiểm tra hiện tượng xâm thực và bọt khí ở bơm ly tâm', 'wb3-hydraulics', 'NPSH cavitation'],
      ['Tính tổn thất ma sát đường ống theo Fanning và Darcy', 'wb3-hydraulics', 'Fanning Darcy'],
      ['Tháp chưng cất bị ngập lụt khi tăng lưu lượng', 'wb4-distillation', 'McCabe-Thiele flooding'],
      ['Phản ứng tỏa nhiệt thoát nhiệt chạy trốn', 'wb6-kinetics-reactors', 'Semenov runaway'],
      ['Ảnh hưởng khuếch tán trong hạt xúc tác', 'wb6-kinetics-reactors', 'Thiele modulus'],
      ['Tính kích thước van an toàn chống cháy nổ', 'wb3-hydraulics', 'API 520'],
    ];
    for (const [prompt, wb, expected] of cases) {
      const q = buildCorpusRagQuery(prompt, wb);
      expect(q).toBe(expected);
      expect(/^[\x20-\x7E]+$/.test(q)).toBe(true);
      expect(q.split(/\s+/).length).toBeLessThanOrEqual(3);
    }
  });

  it('uses selected chips when prompt lacks domain tokens, then falls back to workbench defaults', () => {
    expect(buildCorpusRagQuery('Explain this', 'wb3-hydraulics', ['Centrifugal Pump P-101'])).toBe('Centrifugal Pump');
    expect(buildCorpusRagQuery('make it bigger', 'wb2-thermo-dippr')).toBe('DIPPR');
    expect(buildCorpusRagQuery('make it bigger', 'wb3-hydraulics')).toBe('Fanning Darcy');
    expect(buildCorpusRagQuery('make it bigger', 'wb4-distillation')).toBe('McCabe-Thiele Fair');
    expect(buildCorpusRagQuery('make it bigger', 'wb6-kinetics-reactors')).toBe('Levenspiel Thiele');
    expect(buildCorpusRagQuery('make it bigger', 'wb1-visual-verifier')).toBe('Perry Moody');
    expect(buildCorpusRagQuery('make it bigger', 'wb5-handbook-atlas')).toBe('Perry Table');
  });
});

describe('fetchCopilotTextbookEvidence', () => {
  it('formats <textbook-evidence>, caps snippets <= 260 chars & XML < 1000 chars, and deduplicates citations', async () => {
    const longText = 'Reynolds friction factor correlation '.repeat(15);
    const mockFetch = vi.fn(async () => new Response(JSON.stringify({
      source_mode: 'fts5',
      results: [
        { book_id: 'perry-9e', sec_page: '6-10', snippet: longText, citation: "[Perry's 9th Ed., Sec. 6, PDF p. 429]" },
        { book_id: 'perry-9e', sec_page: '6-11', snippet: longText, citation: "[Perry's 9th Ed., Sec. 6, PDF p. 429]" },
        { book_id: 'bsl-2e', pdf_page: 177, snippet: longText, citation: '[BSL Transport 2nd Ed., Ch. 6, PDF p. 177]' },
      ],
    }), { status: 200 }));
    const res = await fetchCopilotTextbookEvidence({
      prompt: 'Fanning vs Darcy friction', activeWorkbench: 'wb3-hydraulics', selectedChips: [],
      fetchImpl: mockFetch as unknown as typeof fetch, sidecarUrl: 'http://127.0.0.1:8001',
    });
    const [calledUrl, init] = mockFetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe('http://127.0.0.1:8001/api/v1/textbooks/search?q=Fanning%20Darcy%20friction&max_results=3');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(res.sourceMode).toBe('fts5');
    expect(res.evidenceXml).toMatch(/^<textbook-evidence sourceMode="fts5">[\s\S]*<\/textbook-evidence>$/);
    expect(res.evidenceXml.length).toBeLessThan(1000);
    const snippets = Array.from(res.evidenceXml.matchAll(/<hit [^>]+>([\s\S]*?)<\/hit>/g)).map((m) => m[1]);
    expect(snippets.length).toBe(3);
    for (const s of snippets) expect(s.length).toBeLessThanOrEqual(260);
    expect(res.citations).toEqual(["[Perry's 9th Ed., Sec. 6, PDF p. 429]", '[BSL Transport 2nd Ed., Ch. 6, PDF p. 177]']);
  });

  it('supports toc_fallback hits without snippet and fails open on 500, abort, and offline Vitest', async () => {
    const tocFetch = vi.fn(async () => new Response(JSON.stringify({
      source_mode: 'toc_fallback',
      results: [{ book_id: 'seader-4e', pdf_page: 223, title: 'Ch. 7 Binary Distillation', citation: '[Seader 4th Ed., Ch. 7, PDF p. 223]' }],
    }), { status: 200 }));
    const toc = await fetchCopilotTextbookEvidence({ prompt: 'McCabe-Thiele', activeWorkbench: 'wb4-distillation', selectedChips: [], fetchImpl: tocFetch as unknown as typeof fetch });
    expect(toc.sourceMode).toBe('toc_fallback');
    expect(toc.evidenceXml).toContain('Ch. 7 Binary Distillation');

    const fail500 = vi.fn(async () => new Response('err', { status: 500 }));
    expect(await fetchCopilotTextbookEvidence({ prompt: 'DIPPR', activeWorkbench: 'wb2-thermo-dippr', selectedChips: [], fetchImpl: fail500 as unknown as typeof fetch })).toEqual({ evidenceXml: '', citations: [], sourceMode: 'offline' });

    const slowFetch = vi.fn((_u: string, init?: RequestInit) => new Promise<Response>((_res, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    }));
    expect(await fetchCopilotTextbookEvidence({ prompt: 'DIPPR', activeWorkbench: 'wb2-thermo-dippr', selectedChips: [], fetchImpl: slowFetch as unknown as typeof fetch })).toEqual({ evidenceXml: '', citations: [], sourceMode: 'offline' });
    expect(await fetchCopilotTextbookEvidence({ prompt: 'DIPPR', activeWorkbench: 'wb2-thermo-dippr', selectedChips: [] })).toEqual({ evidenceXml: '', citations: [], sourceMode: 'offline' });
  });
});

describe('copilot-route RAG wiring & buildSystemPrompt', () => {
  it('leaves buildSystemPrompt untouched without <textbook-evidence>', () => {
    const prompt = buildSystemPrompt("ChemEng's Intelligent Workbench Co-Pilot", 'ChemEng.ai4U.now');
    expect(prompt).toContain('Enforce psig vs psia (+14.696 psia), Fanning f_F vs Darcy f_D = 4*f_F');
    expect(prompt).not.toContain('<textbook-evidence>');
  });

  it('injects <textbook-evidence> before User prompt and merges RAG citations in Tier-2', async () => {
    vi.stubEnv('GATEWAY_API_KEY', 'test-key');
    vi.stubEnv('GATEWAY_LIVE_TEST', '1');
    vi.stubEnv('PERRY_RAG_LIVE_TEST', '1');
    const fetchSpy = vi.fn(async (url: string, _init?: RequestInit) => String(url).includes('/api/v1/textbooks/search')
      ? new Response(JSON.stringify({ source_mode: 'fts5', results: [{ book_id: 'perry-9e', sec_page: '2-53', snippet: 'DIPPR Eq. 101', citation: "[Perry's 9th Ed., p. 2-53]" }] }), { status: 200 })
      : new Response(JSON.stringify({ choices: [{ message: { content: 'Grounded answer' } }] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchSpy);
    vi.resetModules();
    const { callGeminiGateway } = await import('../server/copilot-route');
    const out = await callGeminiGateway({ prompt: 'Explain DIPPR', activeWorkbench: 'wb2-thermo-dippr', personaMode: 'learn', selectedChips: [] });
    expect(out.citations).toContain("[Perry's 9th Ed., p. 2-53]");
    const llmInit = fetchSpy.mock.calls[1]?.[1];
    const userMsg = JSON.parse(String(llmInit?.body)).messages[1].content as string;
    expect(userMsg).toContain('<textbook-evidence sourceMode="fts5">');
    expect(userMsg.indexOf('<textbook-evidence')).toBeLessThan(userMsg.indexOf('User prompt: Explain DIPPR'));
    expect(userMsg).toContain('Ground numerical/theoretical claims in <textbook-evidence> when relevant and cite page numbers.');
  });
});
