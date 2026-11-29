"""Backward-compatible facade for the 6-book Chemical Engineering textbook corpus."""
from __future__ import annotations

import os
import re
import zipfile
from typing import Any

import pymupdf as fitz

from pdf.textbook_catalog import FOGLER_SECTIONS, PDF_TOC_INDEX, REPO_ROOT, TEXTBOOK_CATALOG, list_textbooks
from pdf.textbook_fts_engine import get_chunk_detail, get_corpus_stats, is_fts_available, search_fts

__all__ = [
    "REPO_ROOT", "TEXTBOOK_CATALOG", "FOGLER_SECTIONS", "PDF_TOC_INDEX", "list_textbooks",
    "is_fts_available", "get_corpus_stats", "get_chunk_detail",
    "search_fogler_epub", "search_pdf_textbook_toc", "search_textbook_corpus",
]


def _build_fogler_hit(sec_key: str, sec_title: str, snippet: str) -> dict[str, Any]:
    return {
        "book_id": "fogler-7e", "short_title": "Fogler 7th Ed.",
        "chunk_id": None, "has_table": False, "sec_page": None,
        "section": sec_key, "chapter_title": sec_title, "snippet": snippet,
        "citation": f"[Fogler 7th Ed., {sec_title.split('(')[0].strip()}]",
    }


def search_fogler_epub(query: str, max_results: int = 10, tables_only: bool = False) -> list[dict[str, Any]]:
    """Search Fogler 7th Ed. via local FTS5 index, EPUB file, or built-in 30-section index."""
    if query.strip():
        fts_hits = search_fts("fogler-7e", query, max_results=max_results, tables_only=tables_only)
        if fts_hits or tables_only:
            return fts_hits
    if tables_only:
        return []
    epub_path = os.path.join(REPO_ROOT, TEXTBOOK_CATALOG[1]["filename"])
    q, hits = query.strip().lower(), []
    if os.path.exists(epub_path):
        with zipfile.ZipFile(epub_path, "r") as zf:
            names = set(zf.namelist())
            for sec_key, sec_title in FOGLER_SECTIONS.items():
                member = f"OEBPS/{sec_key}.xhtml"
                if member not in names:
                    continue
                raw = zf.read(member).decode("utf-8", errors="ignore")
                plain = re.sub(r"\s+", " ", re.sub(r"<[^>]+>|&#\d+;", " ", re.sub(r"<style[^>]*>.*?</style>", " ", raw, flags=re.S | re.I))).strip()
                in_title = bool(q and (q in sec_title.lower() or q in sec_key.lower()))
                idx = plain.lower().find(q) if q else 0
                if idx == -1 and not in_title:
                    continue
                start = max(0, idx - 60) if idx >= 0 else 0
                hits.append((0 if in_title else 1, _build_fogler_hit(sec_key, sec_title, plain[start : start + 220].strip())))
    else:
        hits = [(0, _build_fogler_hit(k, t, t)) for k, t in FOGLER_SECTIONS.items() if not q or q in t.lower() or q in k.lower()]
    hits.sort(key=lambda item: item[0])
    return [h for _, h in hits[:max_results]]


def search_pdf_textbook_toc(
    book_id: str, query: str, max_results: int = 8, tables_only: bool = False
) -> list[dict[str, Any]]:
    """Search local SQLite FTS5 textbook index first, falling back to PyMuPDF TOC / built-in TOC."""
    book = next((b for b in TEXTBOOK_CATALOG if b["book_id"] == book_id and b["format"] == "pdf"), None)
    if not book:
        return []
    if query.strip():
        fts_hits = search_fts(book_id, query, max_results=max_results, tables_only=tables_only)
        if fts_hits or tables_only:
            return fts_hits
    if tables_only:
        return []
    pdf_path, q, toc_entries = os.path.join(REPO_ROOT, book["filename"]), query.strip().lower(), []
    if os.path.exists(pdf_path):
        with fitz.open(pdf_path) as doc:
            toc_entries = [(lvl, t.replace("\x00", "").strip(), pg) for lvl, t, pg in doc.get_toc()]
    toc_entries = toc_entries or PDF_TOC_INDEX.get(book_id, [])
    hits: list[dict[str, Any]] = []
    for level, title, page_num in toc_entries:
        if not q or q in title.lower():
            hits.append({
                "book_id": book_id, "short_title": book["short_title"],
                "chunk_id": None, "has_table": False, "sec_page": None,
                "level": level, "title": title, "pdf_page": page_num,
                "citation": f"[{book['short_title']}, '{title}', PDF p. {page_num}]",
            })
            if len(hits) >= max_results:
                break
    return hits


def search_textbook_corpus(
    query: str, book_id: str | None = None, max_results: int = 10, tables_only: bool = False
) -> list[dict[str, Any]]:
    """Unified search across all 6 textbooks (FTS5 local index when present, TOC/EPUB fallback)."""
    fts_hits = search_fts(book_id, query, max_results=max_results, tables_only=tables_only)
    if fts_hits or tables_only:
        return fts_hits
    results: list[dict[str, Any]] = []
    if book_id in (None, "all", "fogler-7e"):
        results.extend(search_fogler_epub(query, max_results=max_results))
    for pdf_id in ("perry-9e", "bsl-2e", "svna-9e", "seader-4e", "crowl-4e"):
        if book_id in (None, "all", pdf_id):
            results.extend(search_pdf_textbook_toc(pdf_id, query, max_results=max_results))
    return results[:max_results]
