"""Read-only SQLite FTS5 structured table search across the 6-book ChE corpus.

Queries `table_index_fts` JOIN `table_index` inside `textbooks-fts.sqlite` when
available locally, and falls back to a curated 12-table ChE reference catalog
(`source_mode: "toc_fallback"`) when the DB or `table_index` table is absent on VPS.
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
from typing import Any

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
DEFAULT_FTS_DB_PATH = os.path.join(REPO_ROOT, "out", "textbook-corpus", "textbooks-fts.sqlite")

# Curated 12-table ChE reference fallback (metadata + short preview <= 320 chars only).
CURATED_FALLBACK_TABLES: list[dict[str, Any]] = [
    {"book_id": "perry-9e", "short_title": "Perry's 9th Ed.", "table_ref": "TABLE 2-8", "title": "Vapor Pressure of Inorganic and Organic Liquids (DIPPR Eq. 101)", "columns": ["Compound", "CAS", "C1", "C2", "C3", "C4", "C5", "Tmin (K)", "Tmax (K)"], "row_count": 345, "pdf_page": 88, "page_end": 93, "sec_page": "2-53", "chunk_id": "curated:perry-2-8", "preview": "DIPPR Eq. 101: ln(P/Pa) = C1 + C2/T + C3*ln(T) + C4*T^C5 for pure liquids (e.g., water, ethanol, benzene)."},
    {"book_id": "perry-9e", "short_title": "Perry's 9th Ed.", "table_ref": "TABLE 2-69", "title": "Heats of Vaporization of Inorganic and Organic Liquids (DIPPR Eq. 106)", "columns": ["Compound", "CAS", "C1", "C2", "C3", "C4", "Tmin (K)", "Tmax (K)"], "row_count": 345, "pdf_page": 155, "page_end": 161, "sec_page": "2-120", "chunk_id": "curated:perry-2-69", "preview": "DIPPR Eq. 106: dH_vap = C1*(1 - Tr)^(C2 + C3*Tr + C4*Tr^2) in J/kmol for latent heat of vaporization."},
    {"book_id": "perry-9e", "short_title": "Perry's 9th Ed.", "table_ref": "TABLE 2-32", "title": "Densities of Inorganic and Organic Liquids (DIPPR Eq. 105)", "columns": ["Compound", "CAS", "C1", "C2", "C3", "C4", "Tmin (K)", "Tmax (K)"], "row_count": 345, "pdf_page": 129, "page_end": 135, "sec_page": "2-94", "chunk_id": "curated:perry-2-32", "preview": "DIPPR Eq. 105: rho = C1 / C2^(1 + (1 - T/C3)^C4) in kmol/m^3 for saturated liquid density."},
    {"book_id": "perry-9e", "short_title": "Perry's 9th Ed.", "table_ref": "TABLE 10-22", "title": "Properties of Steel Pipe (ASME B36.10M Schedules 40 & 80)", "columns": ["Nominal Pipe Size (in)", "OD (in)", "Schedule", "Wall Thickness (in)", "ID (in)", "Flow Area (ft^2)"], "row_count": 96, "pdf_page": 873, "page_end": 875, "sec_page": "10-70", "chunk_id": "curated:perry-10-22", "preview": "ASME B36.10M commercial carbon steel pipe dimensions, schedule wall thickness, inside diameter, and cross-sectional flow area."},
    {"book_id": "perry-9e", "short_title": "Perry's 9th Ed.", "table_ref": "TABLE 14-13", "title": "Eckert GPDC Packing Factors (Fp) for Random & Structured Column Packings", "columns": ["Packing Type", "Nominal Size (in)", "Surface Area a (m^2/m^3)", "Void Fraction", "Packing Factor Fp (ft^-1)"], "row_count": 64, "pdf_page": 1280, "page_end": 1283, "sec_page": "14-57", "chunk_id": "curated:perry-14-13", "preview": "Packing factors Fp and voidage for Raschig rings, Pall rings, IMTP, Berl saddles, and structured gauze packings."},
    {"book_id": "perry-9e", "short_title": "Perry's 9th Ed.", "table_ref": "Fig/Table 6-9", "title": "Fanning Friction Factor (f_F) vs Reynolds Number & Pipe Relative Roughness (f_D = 4 f_F)", "columns": ["Reynolds Number Re", "Relative Roughness eps/D", "Fanning f_F", "Darcy f_D = 4*f_F"], "row_count": 40, "pdf_page": 438, "page_end": 439, "sec_page": "6-10", "chunk_id": "curated:perry-6-9", "preview": "Moody/Fanning friction chart data for laminar (f_F = 16/Re) and turbulent Churchill/Colebrook pipe flow."},
    {"book_id": "seader-4e", "short_title": "Seader 4th Ed.", "table_ref": "Table 14.1", "title": "Ch. 14 Tray & Packed Column Capacity, Fair Flooding & Packing Factors", "columns": ["Internals Type", "Tray Spacing / Size", "Packing Factor Fp", "HETP", "Capacity Factor C_sb"], "row_count": 32, "pdf_page": 512, "page_end": 518, "sec_page": "", "chunk_id": "curated:seader-14-1", "preview": "Sieve/valve/bubble-cap tray efficiency, Fair Souders-Brown capacity, and random/structured packing factors."},
    {"book_id": "crowl-4e", "short_title": "Crowl & Louvar 4th Ed.", "table_ref": "Table 6-2", "title": "Ch. 6 Flammability Limits (LFL, UFL, Flash Point & Limiting Oxygen Concentration LOC)", "columns": ["Fuel / Hydrocarbon", "LFL (vol%)", "UFL (vol%)", "Flash Point (C)", "LOC (vol% O2)"], "row_count": 48, "pdf_page": 328, "page_end": 332, "sec_page": "", "chunk_id": "curated:crowl-6-2", "preview": "Flammability limits in air and oxygen, Le Chatelier mixture LFL/UFL, and NFPA 69 inerting LOC data."},
    {"book_id": "crowl-4e", "short_title": "Crowl & Louvar 4th Ed.", "table_ref": "Table 9-1", "title": "Ch. 9 API 520 Pressure Relief Valve Sizing & Standard Orifice Areas", "columns": ["Orifice Letter", "Effective Area (in^2)", "Discharge Coefficient Kd", "Service (Vapor/Liquid/Two-Phase)"], "row_count": 14, "pdf_page": 382, "page_end": 395, "sec_page": "", "chunk_id": "curated:crowl-9-1", "preview": "API 520 standard relief valve orifice designations (D through T), critical/subcritical vapor relief and psig->psia sizing."},
    {"book_id": "bsl-2e", "short_title": "BSL Transport 2nd Ed.", "table_ref": "Table 1.1-3", "title": "Ch. 1 Viscosities and Momentum/Heat/Mass Transport Properties of Gases and Liquids", "columns": ["Substance", "Temperature (C)", "Viscosity mu (mPa*s)", "Thermal Conductivity k", "Diffusivity D_AB"], "row_count": 28, "pdf_page": 28, "page_end": 29, "sec_page": "", "chunk_id": "curated:bsl-1-1-3", "preview": "Newtonian viscosity of water, air, gases, and liquids at 1 atm with SI, c.g.s., and British unit conversions."},
    {"book_id": "svna-9e", "short_title": "Smith-Van Ness-Abbott 9th Ed.", "table_ref": "Table 12.1", "title": "Ch. 10 & 12 VLE Activity Coefficient Models (Margules, Van Laar, Wilson, NRTL, UNIQUAC)", "columns": ["Activity Model", "Excess Gibbs Energy g^E/RT", "Parameters", "VLE/LLE Applicability"], "row_count": 12, "pdf_page": 412, "page_end": 420, "sec_page": "", "chunk_id": "curated:svna-12-1", "preview": "Modified Raoult's law gamma_i models for binary and multicomponent non-ideal vapor-liquid equilibria and azeotropes."},
    {"book_id": "fogler-7e", "short_title": "Fogler 7th Ed.", "table_ref": "Table E-1", "title": "App. E Rate Law Data, Arrhenius Activation Energies & Pre-Exponential Factors", "columns": ["Reaction", "Rate Law -rA", "Activation Energy Ea (kJ/mol)", "Frequency Factor A", "Temperature Range"], "row_count": 24, "pdf_page": 1, "page_end": 1, "sec_page": "", "chunk_id": "curated:fogler-e-1", "preview": "Benchmark homogeneous and catalytic rate law kinetic parameters for CSTR, PFR, and PBR reactor sizing."},
]


def _format_citation(short_title: str, table_ref: str, title: str, sec_page: str, p0: int, p1: int) -> str:
    label = table_ref or title[:60]
    page_lbl = f"p. {p0}" if p0 == p1 else f"pp. {p0}-{p1}"
    if sec_page:
        return f"[{short_title}, {label}, Sec-Page {sec_page} (PDF {page_lbl})]"
    return f"[{short_title}, {label}, PDF {page_lbl}]"


def _build_fts_expr(query: str, op: str = "AND") -> str:
    tokens = re.findall(r"[A-Za-z0-9_.\-]+", query.strip())
    if not tokens:
        return ""
    return f" {op} ".join(f'"{t.replace(chr(34), "")}"' for t in tokens[:8])


def _row_to_hit(row: tuple[Any, ...]) -> dict[str, Any]:
    bid, short, chunk_uid, p0, p1, sec_page, tref, title, cols_json, row_count, preview = row
    try:
        columns = json.loads(cols_json) if isinstance(cols_json, str) else list(cols_json)
    except (json.JSONDecodeError, TypeError):
        columns = []
    return {
        "book_id": bid,
        "short_title": short,
        "table_ref": tref,
        "title": title,
        "columns": columns,
        "row_count": int(row_count),
        "pdf_page": int(p0),
        "page_end": int(p1),
        "sec_page": sec_page,
        "chunk_id": chunk_uid,
        "preview": str(preview)[:320],
        "citation": _format_citation(short, tref, title, sec_page, int(p0), int(p1)),
    }


def _query_sqlite_fts(db_path: str, query: str, book_id: str | None, limit: int) -> list[dict[str, Any]] | None:
    if not os.path.exists(db_path):
        return None
    try:
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        has_tbl = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='table_index'"
        ).fetchone()
        if not has_tbl:
            conn.close()
            return None

        cols_sel = (
            "t.book_id, t.short_title, t.chunk_uid, t.page_start, t.page_end, "
            "t.sec_page, t.table_ref, t.title, t.columns_json, t.row_count, t.preview_text "
        )
        book_clause = "AND t.book_id = ? " if book_id and book_id != "all" else ""
        book_params = [book_id] if book_clause else []

        if not query.strip():
            where = "WHERE t.book_id = ? " if book_clause else ""
            sql = f"SELECT {cols_sel} FROM table_index t {where}ORDER BY (t.table_ref = ''), t.id LIMIT ?"
            rows = conn.execute(sql, [*book_params, limit]).fetchall()
        else:
            expr_and = _build_fts_expr(query, "AND")
            sql = (
                f"SELECT {cols_sel} FROM table_index_fts f JOIN table_index t ON t.id = f.rowid "
                f"WHERE table_index_fts MATCH ? {book_clause}ORDER BY f.rank LIMIT ?"
            )
            rows = conn.execute(sql, [expr_and, *book_params, limit]).fetchall() if expr_and else []
            if not rows and " AND " in expr_and:
                expr_or = _build_fts_expr(query, "OR")
                rows = conn.execute(sql, [expr_or, *book_params, limit]).fetchall()
        conn.close()
        return [_row_to_hit(r) for r in rows]
    except sqlite3.Error:
        return None


def _search_fallback(query: str, book_id: str | None, limit: int) -> list[dict[str, Any]]:
    tokens = [t.lower() for t in re.findall(r"[A-Za-z0-9_.\-]+", query.strip())]
    scored: list[tuple[int, dict[str, Any]]] = []
    for item in CURATED_FALLBACK_TABLES:
        if book_id and book_id != "all" and item["book_id"] != book_id:
            continue
        haystack = " ".join([
            item["book_id"], item["short_title"], item["table_ref"],
            item["title"], " ".join(item["columns"]), item["preview"],
        ]).lower()
        score = sum(2 if t in item["title"].lower() or t in item["table_ref"].lower() else 1 for t in tokens if t in haystack) if tokens else 1
        if score > 0:
            hit = {
                **item,
                "preview": item["preview"][:320],
                "citation": _format_citation(
                    item["short_title"], item["table_ref"], item["title"],
                    item["sec_page"], item["pdf_page"], item["page_end"],
                ),
            }
            scored.append((score, hit))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [hit for _, hit in scored[:limit]]


def search_textbook_tables(query: str, book_id: str | None = None, max_results: int = 12) -> dict[str, Any]:
    """Search structured textbook tables via local FTS5 index or curated 12-table VPS fallback."""
    limit = max(1, min(int(max_results), 50))
    db_path = os.environ.get("CHE_TEXTBOOK_FTS_DB", DEFAULT_FTS_DB_PATH)
    fts_results = _query_sqlite_fts(db_path, query, book_id, limit)
    if fts_results is not None:
        return {
            "source_mode": "fts5",
            "query": query,
            "book_id": book_id or "all",
            "results": fts_results,
        }
    return {
        "source_mode": "toc_fallback",
        "query": query,
        "book_id": book_id or "all",
        "results": _search_fallback(query, book_id, limit),
    }
