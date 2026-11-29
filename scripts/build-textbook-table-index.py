"""Offline deterministic Markdown-table indexer for the 6-book ChE FTS5 corpus.

Scans `chunks` in `out/textbook-corpus/textbooks-fts.sqlite` for `TABLE_IN_MARKDOWN:`
blocks, extracts structured table metadata (table_ref, title, columns, row_count,
<=320-char 3-row preview, Perry's sec_page), rebuilds `table_index` + `table_index_fts`,
and writes a copyright-safe metadata-only summary JSON.
"""
from __future__ import annotations

import json, os, re, sqlite3, sys, time
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = REPO_ROOT / "out" / "textbook-corpus" / "textbooks-fts.sqlite"
DEFAULT_SUMMARY = REPO_ROOT / "out" / "textbook-corpus" / "table-index-summary.json"
sys.path.insert(0, str(REPO_ROOT / "services" / "perry-engine"))

TABLE_BLOCK_RE = re.compile(r"TABLE_IN_MARKDOWN:\s*\n(.*?)(?:_END_OF_TABLE_|\Z)", re.S)
TABLE_REF_RE = re.compile(r"\b(?:TABLE|Table)\s+\d+[-.]\d+(?:[-.]\d+)?[A-Za-z]?\b")
SEP_ROW_RE = re.compile(r"^\|(?:\s*:?-+:?\s*\|)+$")
HEADING_RE = re.compile(r"^(#{1,4})\s+(.+)$")

SCHEMA_SQL = """
DROP TABLE IF EXISTS table_index_fts;
DROP TABLE IF EXISTS table_index;
CREATE TABLE table_index (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id TEXT NOT NULL, short_title TEXT NOT NULL, chunk_uid TEXT NOT NULL,
    page_start INTEGER NOT NULL, page_end INTEGER NOT NULL, sec_page TEXT NOT NULL,
    table_ref TEXT NOT NULL, title TEXT NOT NULL, columns_json TEXT NOT NULL,
    columns_text TEXT NOT NULL, row_count INTEGER NOT NULL, preview_text TEXT NOT NULL
);
CREATE VIRTUAL TABLE table_index_fts USING fts5(
    book_id, table_ref, title, columns_text,
    content='table_index', content_rowid='id', tokenize='porter unicode61'
);
"""


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", text.replace("\r", "")).strip()


def _strip_latex(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"\\[a-zA-Z]+|[{}^_$~]", " ", text)).strip()


def _split_row(line: str) -> list[str]:
    return [_clean(c) for c in line.strip().removeprefix("|").removesuffix("|").split("|")]


def _extract_meta(segment: str, full_prefix: str, prev_tail: str = "") -> tuple[str, str]:
    ctx = "\n".join(ln for ln in segment.splitlines() if not ln.strip().startswith("|"))[-500:]
    matches = list(TABLE_REF_RE.finditer(ctx))
    if not matches and prev_tail:
        ctx = "\n".join(ln for ln in prev_tail.splitlines() if not ln.strip().startswith("|"))[-450:]
        matches = list(TABLE_REF_RE.finditer(ctx))

    table_ref, caption = "", ""
    if matches:
        m = matches[-1]
        table_ref = re.sub(r"\s+", " ", m.group(0)).strip()
        tail = _clean(ctx[m.start():].splitlines()[0])
        if len(tail) > len(table_ref) + 2 and not tail[len(table_ref):].lstrip().startswith((")", ".", ",")):
            caption = tail

    headings = [_clean(hm.group(2)) for ln in full_prefix.splitlines() if (hm := HEADING_RE.match(ln.strip()))]
    heading = headings[-1] if headings else ""
    if len(headings) >= 2 and len(heading) < 28 and headings[-2] != heading:
        heading = f"{headings[-2]} — {heading}"

    if caption:
        title = caption
    elif heading and table_ref and table_ref.lower() not in heading.lower():
        title = f"{table_ref}: {heading}"
    else:
        title = heading or table_ref or "Untitled Table"
    return table_ref, title[:160]


def _parse_md_table(body: str) -> tuple[list[str], int, str] | None:
    lines = [ln.strip() for ln in body.splitlines() if ln.strip().startswith("|")]
    sep = next((i for i, ln in enumerate(lines) if SEP_ROW_RE.match(ln)), -1)
    if sep < 1:
        return None
    raw_hdr = _split_row(lines[sep - 1])
    cols = [c for c in raw_hdr if c]
    if len(raw_hdr) < 2 or len(cols) < 2:
        return None
    rows = [r for ln in lines[sep + 1:] if ln.count("|") >= 2 and any(r := _split_row(ln))]
    preview = " ; ".join(" | ".join(c for c in r if c) for r in rows[:3])[:320]
    return cols, len(rows), preview


def _resolve_sec(page_start: int, resolver: Any) -> str:
    try:
        return str(resolver(page_start).get("sec_page") or "") if resolver else ""
    except Exception:
        return ""


def build_table_index(db_path: Path = DEFAULT_DB, summary_path: Path = DEFAULT_SUMMARY) -> dict[str, Any]:
    t0 = time.perf_counter()
    try:
        from pdf.section_map import resolve_pdf_page_to_sec_page as sec_resolver
    except Exception:
        sec_resolver = None

    conn = sqlite3.connect(str(db_path))
    conn.executescript(SCHEMA_SQL)
    chunks = conn.execute(
        "SELECT id, book_id, short_title, slice_id, chunk_id, page_start, page_end, content "
        "FROM chunks WHERE content LIKE '%TABLE_IN_MARKDOWN:%' ORDER BY id"
    ).fetchall()

    records: list[tuple[Any, ...]] = []
    by_book: dict[str, int] = {}
    samples: list[dict[str, Any]] = []
    sec_cache: dict[int, str] = {}

    for rid, bid, short, slc, cid, p0, p1, content in chunks:
        if bid == "perry-9e" and p0 not in sec_cache:
            sec_cache[p0] = _resolve_sec(p0, sec_resolver)
        sec_page = sec_cache.get(p0, "") if bid == "perry-9e" else ""
        last_end = 0
        for idx, match in enumerate(TABLE_BLOCK_RE.finditer(content)):
            parsed = _parse_md_table(match.group(1))
            if not parsed:
                last_end = match.end()
                continue
            cols, row_count, preview = parsed
            segment = content[last_end:match.start()]
            prev_tail = ""
            if idx == 0 and not TABLE_REF_RE.search(segment[-500:]):
                prev = conn.execute(
                    "SELECT content FROM chunks WHERE id=? AND book_id=? AND page_end>=?",
                    (rid - 1, bid, p0 - 1),
                ).fetchone()
                prev_tail = prev[0][-450:] if prev else ""
            tref, title = _extract_meta(segment, content[:match.start()], prev_tail)
            records.append((
                bid, short, f"{slc}:{cid}", p0, p1, sec_page, tref, title,
                json.dumps(cols, ensure_ascii=False), _strip_latex(" ".join(cols)),
                row_count, preview,
            ))
            by_book[bid] = by_book.get(bid, 0) + 1
            if tref and sum(s["book_id"] == bid for s in samples) < 4:
                samples.append({
                    "book_id": bid, "table_ref": tref, "title": title,
                    "page_start": p0, "sec_page": sec_page, "columns": cols[:8], "row_count": row_count,
                })
            last_end = match.end()

    conn.executemany(
        "INSERT INTO table_index (book_id, short_title, chunk_uid, page_start, page_end, sec_page, "
        "table_ref, title, columns_json, columns_text, row_count, preview_text) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        records,
    )
    conn.execute("CREATE INDEX idx_table_index_book ON table_index(book_id)")
    conn.execute("INSERT INTO table_index_fts(table_index_fts) VALUES('rebuild')")
    conn.commit()
    conn.close()

    summary = {
        "total_tables": len(records), "by_book": dict(sorted(by_book.items())),
        "elapsed_sec": round(time.perf_counter() - t0, 3), "samples": samples,
    }
    summary_path.parent.mkdir(parents=True, exist_ok=True)
    summary_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n")
    return summary


if __name__ == "__main__":
    db = Path(os.environ.get("CHE_TEXTBOOK_FTS_DB", str(DEFAULT_DB)))
    print(json.dumps(build_table_index(db, DEFAULT_SUMMARY), indent=2, ensure_ascii=False))
