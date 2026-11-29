"""Phase 9 tests: 6-Book FTS5 corpus API, structured table index, chunk detail, and VPS fallback."""
from __future__ import annotations

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_textbooks_stats_fts5_mode() -> None:
    res = client.get("/api/v1/textbooks/stats")
    assert res.status_code == 200
    body = res.json()
    assert body["source_mode"] == "fts5"
    assert body["total_chunks"] >= 10000
    assert body["table_chunks"] >= 1500
    svna = next(b for b in body["books"] if b["book_id"] == "svna-9e")
    assert "Excerpt" in svna["coverage_note"]


def test_textbooks_search_tables_only_and_sec_page() -> None:
    res = client.get(
        "/api/v1/textbooks/search",
        params={"q": "DIPPR", "book_id": "perry-9e", "tables_only": "true", "max_results": 5},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["source_mode"] == "fts5"
    assert body["tables_only"] is True
    assert len(body["results"]) >= 1
    first = body["results"][0]
    assert first["book_id"] == "perry-9e"
    assert first["has_table"] is True
    assert first["sec_page"] is not None
    assert first["chunk_id"]


def test_textbooks_chunk_detail_and_copyright_cap() -> None:
    search = client.get(
        "/api/v1/textbooks/search",
        params={"q": "McCabe-Thiele", "book_id": "seader-4e", "max_results": 2},
    ).json()
    cid = search["results"][0]["chunk_id"]
    res = client.get(f"/api/v1/textbooks/chunk/seader-4e/{cid}")
    assert res.status_code == 200
    detail = res.json()
    assert detail["book_id"] == "seader-4e"
    assert len(detail["excerpt"]) <= 600
    missing = client.get("/api/v1/textbooks/chunk/seader-4e/nonexistent-chunk-999")
    assert missing.status_code == 404


def test_textbooks_tables_endpoint_fts5() -> None:
    res = client.get(
        "/api/v1/textbooks/tables",
        params={"q": "vapor pressure", "book_id": "perry-9e", "max_results": 5},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["source_mode"] == "fts5"
    assert len(body["results"]) >= 1
    row = body["results"][0]
    assert row["sec_page"]
    assert isinstance(row["columns"], list) and len(row["columns"]) >= 2
    assert len(row["preview"]) <= 320


def test_textbooks_search_letter_subscript_prefix_fallback() -> None:
    """NPSHa prints as "(NPSH)A" in Perry — chunker stores "npsh" + "a", so the exact
    AND token query hits zero rows. The zero-hit retry must recover via quoted prefix."""
    exact = client.get(
        "/api/v1/textbooks/search",
        params={"q": "NPSHa", "book_id": "perry-9e", "max_results": 5},
    ).json()
    assert exact["source_mode"] == "fts5"
    assert len(exact["results"]) >= 1, "prefix fallback should recover (NPSH)A chunks"
    assert any("NPSH" in r["snippet"].upper() for r in exact["results"])

    combined = client.get(
        "/api/v1/textbooks/search",
        params={"q": "NPSHa pump", "max_results": 5},
    ).json()
    assert combined["source_mode"] == "fts5"
    assert len(combined["results"]) >= 1
    # Exact queries must keep their original behavior (fallback never widens a hit set).
    untouched = client.get(
        "/api/v1/textbooks/search",
        params={"q": "levenspiel", "max_results": 5},
    ).json()
    assert len(untouched["results"]) >= 1


def test_vps_fallback_when_fts_db_missing(monkeypatch) -> None:
    monkeypatch.setenv("CHE_TEXTBOOK_FTS_DB", "/nonexistent/textbooks-fts.sqlite")
    stats = client.get("/api/v1/textbooks/stats").json()
    assert stats["source_mode"] == "toc_fallback"
    assert stats["total_chunks"] == 0

    search = client.get(
        "/api/v1/textbooks/search",
        params={"q": "levenspiel", "max_results": 5},
    ).json()
    assert search["source_mode"] == "toc_fallback"
    assert len(search["results"]) >= 1

    tables = client.get(
        "/api/v1/textbooks/tables",
        params={"q": "flammability", "book_id": "crowl-4e"},
    ).json()
    assert tables["source_mode"] == "toc_fallback"
    assert len(tables["results"]) >= 1

    chunk = client.get("/api/v1/textbooks/chunk/perry-9e/c1")
    assert chunk.status_code == 404
