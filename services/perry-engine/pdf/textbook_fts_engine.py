"""Read-only SQLite FTS5 search, corpus coverage stats, and chunk detail engine."""
from __future__ import annotations

import os
import re
import sqlite3
from typing import Any

from pdf.textbook_catalog import FOGLER_SECTIONS, REPO_ROOT

DEFAULT_FTS_DB_PATH = os.path.join(REPO_ROOT, "out", "textbook-corpus", "textbooks-fts.sqlite")
TABLE_MARKER = "TABLE_IN_MARKDOWN:"
MAX_SNIPPET_CHARS = 280
MAX_EXCERPT_CHARS = 600


def _fts_db_path() -> str:
    return os.environ.get("CHE_TEXTBOOK_FTS_DB", DEFAULT_FTS_DB_PATH)


def is_fts_available() -> bool:
    """True when the local SQLite FTS5 textbook index exists on disk."""
    return os.path.isfile(_fts_db_path())


def _connect_ro() -> sqlite3.Connection | None:
    db_path = _fts_db_path()
    return sqlite3.connect(f"file:{db_path}?mode=ro", uri=True) if os.path.isfile(db_path) else None


def _build_fts_query(query: str) -> str:
    """Convert raw user text into a safe FTS5 MATCH expression."""
    tokens = re.findall(r"[A-Za-z0-9_.\-]+", query.strip())
    return " AND ".join(f'"{t.replace(chr(34), "")}"' for t in tokens[:8]) if tokens else ""


def _extract_chunk_heading(content: str, fallback: str) -> str:
    for line in content.splitlines():
        stripped = line.strip()
        if stripped.startswith("#"):
            return stripped.lstrip("#").strip()[:140] or fallback
    return fallback


def _resolve_perry_sec_page(pdf_page: int) -> str | None:
    """Resolve 1-based Perry's PDF page to printed Sec-Page code safely."""
    if pdf_page <= 0:
        return None
    try:
        from pdf.section_map import resolve_pdf_page_to_sec_page
        sec_page = resolve_pdf_page_to_sec_page(pdf_page).get("sec_page")
        return sec_page if isinstance(sec_page, str) and "--" not in sec_page else None
    except Exception:
        return None


def _format_citation(
    bid: str, short_title: str, slice_id: str, heading: str, p_start: int, p_end: int
) -> str:
    if bid == "fogler-7e":
        sec_title = FOGLER_SECTIONS.get(slice_id, heading)
        return f"[Fogler 7th Ed., {sec_title.split('(')[0].strip()}]"
    page_lbl = f"p. {p_start}" if p_start == p_end else f"pp. {p_start}-{p_end}"
    return f"[{short_title}, '{heading}', PDF {page_lbl}]"


def _fts_rows(
    conn: sqlite3.Connection, fts_q: str, book_id: str | None, tables_only: bool, max_results: int
) -> list[tuple]:
    """Run one ranked FTS5 MATCH query; identical filter composition as search_fts."""
    sql = (
        "SELECT c.book_id, c.short_title, c.slice_id, c.chunk_id, "
        "c.page_start, c.page_end, c.content "
        "FROM chunks_fts f JOIN chunks c ON c.id = f.rowid WHERE chunks_fts MATCH ? "
    )
    params: list[Any] = [fts_q]
    if book_id and book_id != "all":
        sql += "AND c.book_id = ? "
        params.append(book_id)
    if tables_only:
        sql += "AND c.content LIKE ? "
        params.append(f"%{TABLE_MARKER}%")
    return conn.execute(sql + "ORDER BY f.rank LIMIT ?", [*params, max_results]).fetchall()


def _prefix_fts_query(tokens: list[str]) -> str:
    """Zero-hit retry form: drop each token's last char into a quoted-prefix match.

    Covers PDF letter-subscript splits where Perry prints "(NPSH)A" and the chunker
    stores "npsh" + "a", so exact tokens like "NPSHa" match nothing. Only consulted
    when the exact AND query returns zero rows (never widens an existing hit set).
    """
    parts = [f'"{t[:-1]}"*' if len(t) >= 4 else f'"{t}"' for t in tokens]
    return " AND ".join(parts)


def search_fts(
    book_id: str | None, query: str, max_results: int = 10, tables_only: bool = False
) -> list[dict[str, Any]]:
    """Query local SQLite FTS5 textbook index in read-only mode; returns [] when absent."""
    tokens = re.findall(r"[A-Za-z0-9_.\-]+", query.strip())[:8]
    fts_q = _build_fts_query(query)
    conn = _connect_ro() if fts_q else None
    if conn is None:
        return []
    try:
        rows = _fts_rows(conn, fts_q, book_id, tables_only, max_results)
        if not rows:
            prefix_q = _prefix_fts_query(tokens)
            if prefix_q and prefix_q != fts_q:
                rows = _fts_rows(conn, prefix_q, book_id, tables_only, max_results)
    except sqlite3.Error:
        return []
    finally:
        conn.close()

    hits: list[dict[str, Any]] = []
    for bid, short_title, slice_id, raw_cid, p_start, p_end, content in rows:
        heading = _extract_chunk_heading(content, short_title)
        hit: dict[str, Any] = {
            "book_id": bid, "short_title": short_title, "chunk_id": f"{slice_id}:{raw_cid}",
            "has_table": TABLE_MARKER in content,
            "snippet": re.sub(r"\s+", " ", content).strip()[:MAX_SNIPPET_CHARS],
            "citation": _format_citation(bid, short_title, slice_id, heading, p_start, p_end),
        }
        if bid == "fogler-7e":
            hit.update({"section": slice_id, "chapter_title": FOGLER_SECTIONS.get(slice_id, heading), "sec_page": None})
        else:
            sec_page = _resolve_perry_sec_page(p_start) if bid == "perry-9e" else None
            hit.update({"level": 1, "title": heading, "pdf_page": p_start, "page_end": p_end, "sec_page": sec_page})
        hits.append(hit)
    return hits


def get_corpus_stats() -> dict[str, Any]:
    """Return FTS5 chunk/table coverage counts per book or toc_fallback telemetry."""
    fallback = {"source_mode": "toc_fallback", "total_chunks": 0, "table_chunks": 0, "books": []}
    conn = _connect_ro()
    if conn is None:
        return fallback
    try:
        rows = conn.execute(
            "SELECT book_id, short_title, COUNT(*), "
            "SUM(CASE WHEN content LIKE ? THEN 1 ELSE 0 END) "
            "FROM chunks GROUP BY book_id, short_title ORDER BY book_id",
            (f"%{TABLE_MARKER}%",),
        ).fetchall()
    except sqlite3.Error:
        return fallback
    finally:
        conn.close()

    books: list[dict[str, Any]] = []
    total_chunks = table_chunks = 0
    for bid, short_title, count, tables in rows:
        c_int, t_int = int(count), int(tables or 0)
        total_chunks += c_int
        table_chunks += t_int
        note = "Excerpt on disk (37 pages)" if bid == "svna-9e" and c_int < 100 else "Full indexed"
        books.append({"book_id": bid, "short_title": short_title, "chunk_count": c_int, "table_count": t_int, "coverage_note": note})
    return {"source_mode": "fts5", "total_chunks": total_chunks, "table_chunks": table_chunks, "books": books}


def get_chunk_detail(book_id: str, chunk_id: str) -> dict[str, Any] | None:
    """Return copyright-capped (<= 600 chars) chunk detail for a book_id + chunk_id."""
    conn = _connect_ro() if (book_id and chunk_id) else None
    if conn is None:
        return None
    try:
        row = conn.execute(
            "SELECT book_id, short_title, slice_id, chunk_id, page_start, page_end, content "
            "FROM chunks WHERE book_id = ? AND ((slice_id || ':' || chunk_id) = ? OR chunk_id = ?) LIMIT 1",
            (book_id, chunk_id, chunk_id),
        ).fetchone()
    except sqlite3.Error:
        return None
    finally:
        conn.close()

    if row is None:
        return None
    bid, short_title, slice_id, raw_cid, p_start, p_end, content = row
    heading = _extract_chunk_heading(content, short_title)
    return {
        "book_id": bid, "short_title": short_title, "slice_id": slice_id,
        "chunk_id": f"{slice_id}:{raw_cid}",
        "title": FOGLER_SECTIONS.get(slice_id, heading) if bid == "fogler-7e" else heading,
        "pdf_page": p_start, "page_end": p_end,
        "sec_page": _resolve_perry_sec_page(p_start) if bid == "perry-9e" else None,
        "has_table": TABLE_MARKER in content,
        "excerpt": content.strip()[:MAX_EXCERPT_CHARS],
        "citation": _format_citation(bid, short_title, slice_id, heading, p_start, p_end),
    }
