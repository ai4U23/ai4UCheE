// Bilingual (`en` / `vi`) copy dictionary for the WB5 6-Book FTS5 Corpus & Table Explorer (< 95 LOC).
import { getActiveLocale, type LocaleCode } from './locale-types';

export interface CorpusExplorerCopy {
  modeFtsBadge: (totalChunks: number, tableChunks: number) => string;
  modeFallbackBadge: string;
  tablesOnlyLabel: string;
  viewPassagesTab: string;
  viewTablesTab: string;
  cropPageBtn: (secPage: string) => string;
  askCopilotBtn: string;
  askAddedBtn: string;
  tableBadge: string;
  rowsLabel: (n: number) => string;
  noTableHits: string;
  noPassageHits: string;
  foglerTablesNote: string;
  svnaExcerptBadge: string;
  allBooksFacet: string;
}

const CORPUS_COPY_EN: CorpusExplorerCopy = {
  modeFtsBadge: (totalChunks, tableChunks) =>
    `6-Book FTS5 · ${totalChunks.toLocaleString('en-US')} chunks · ${tableChunks.toLocaleString('en-US')} tables`,
  modeFallbackBadge: 'Built-In Index',
  tablesOnlyLabel: 'Tables Only',
  viewPassagesTab: 'Passages',
  viewTablesTab: 'Tables',
  cropPageBtn: (secPage) => `Crop Page ${secPage}`,
  askCopilotBtn: 'Ask Co-Pilot',
  askAddedBtn: '✓ In Co-Pilot',
  tableBadge: '📊 Table',
  rowsLabel: (n) => `${n} rows`,
  noTableHits: 'No structured tables matched this query and book filter.',
  noPassageHits: 'No corpus passages matched this query and book filter.',
  foglerTablesNote:
    'Note: Fogler 7th Ed. is indexed from EPUB; structured table hits mainly cover Appendix E rate-law tables.',
  svnaExcerptBadge: 'SVNA 9th Ed. · Excerpt on disk (37 pages)',
  allBooksFacet: 'All',
};

const CORPUS_COPY_VI: CorpusExplorerCopy = {
  modeFtsBadge: (totalChunks, tableChunks) =>
    `6 Giáo trình FTS5 · ${totalChunks.toLocaleString('vi-VN')} đoạn · ${tableChunks.toLocaleString('vi-VN')} bảng`,
  modeFallbackBadge: 'Chỉ mục Tích hợp',
  tablesOnlyLabel: 'Chỉ hiện Bảng',
  viewPassagesTab: 'Đoạn trích',
  viewTablesTab: 'Bảng dữ liệu',
  cropPageBtn: (secPage) => `Cắt trang ${secPage}`,
  askCopilotBtn: 'Hỏi Co-Pilot',
  askAddedBtn: '✓ Đã gắn Co-Pilot',
  tableBadge: '📊 Bảng',
  rowsLabel: (n) => `${n} dòng`,
  noTableHits: 'Không tìm thấy bảng dữ liệu nào khớp truy vấn và bộ lọc sách này.',
  noPassageHits: 'Không tìm thấy đoạn giáo trình nào khớp truy vấn và bộ lọc sách này.',
  foglerTablesNote:
    'Lưu ý: Giáo trình Fogler Ấn bản 7 được lập chỉ mục từ EPUB; chỉ mục bảng chủ yếu gồm bảng hằng số tốc độ Phụ lục E.',
  svnaExcerptBadge: 'SVNA Ấn bản 9 · Bản trích trên đĩa (37 trang)',
  allBooksFacet: 'Tất cả',
};

export function getCorpusExplorerCopy(locale: LocaleCode = getActiveLocale()): CorpusExplorerCopy {
  return locale === 'vi' ? CORPUS_COPY_VI : CORPUS_COPY_EN;
}
