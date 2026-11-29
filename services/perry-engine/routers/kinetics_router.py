"""FastAPI router for Subject 5 (WB6): Kinetics & Reactor Design + Multi-Book Textbook Corpus."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from pdf.textbook_corpus import (
    get_chunk_detail,
    get_corpus_stats,
    is_fts_available,
    list_textbooks,
    search_textbook_corpus,
)
from pdf.textbook_table_index import search_textbook_tables
from solvers.kinetics_reactors import solve_kinetics_reactor

router = APIRouter(prefix="/api/v1", tags=["kinetics-and-textbooks"])


class KineticsSolveRequest(BaseModel):
    conversion_x: float = Field(default=0.80, ge=0.01, le=0.98)
    temp_k: float = Field(default=450.0, gt=200.0, le=1500.0)
    p_inlet_psig: float = Field(default=45.0, ge=-14.0, le=2000.0)
    epsilon_a: float = Field(default=0.25, ge=-0.8, le=3.0)
    alpha_ergun: float = Field(default=0.015, ge=0.0, le=0.045)
    thiele_phi: float = Field(default=1.4, ge=0.05, le=25.0)
    semenov_psi: float = Field(default=0.28, ge=0.01, le=1.5)
    patm_psia: float = Field(default=14.6959, gt=0.0)


@router.post("/kinetics/solve")
def kinetics_solve(req: KineticsSolveRequest) -> dict:
    try:
        return solve_kinetics_reactor(
            conversion_x=req.conversion_x,
            temp_k=req.temp_k,
            p_inlet_psig=req.p_inlet_psig,
            epsilon_a=req.epsilon_a,
            alpha_ergun=req.alpha_ergun,
            thiele_phi=req.thiele_phi,
            semenov_psi=req.semenov_psi,
            patm_psia=req.patm_psia,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/textbooks/catalog")
def textbooks_catalog() -> dict:
    books = list_textbooks()
    return {
        "count": len(books),
        "textbooks": books,
    }


@router.get("/textbooks/stats")
def textbooks_stats() -> dict:
    return get_corpus_stats()


@router.get("/textbooks/search")
def textbooks_search(
    q: str = Query(default="levenspiel"),
    book_id: str | None = Query(default=None),
    tables_only: bool = Query(default=False),
    max_results: int = Query(default=10, ge=1, le=30),
) -> dict:
    results = search_textbook_corpus(q, book_id=book_id, max_results=max_results, tables_only=tables_only)
    return {
        "query": q,
        "book_id": book_id or "all",
        "tables_only": tables_only,
        "source_mode": "fts5" if is_fts_available() else "toc_fallback",
        "results": results[:max_results],
    }


@router.get("/textbooks/tables")
def textbooks_tables(
    q: str = Query(default=""),
    book_id: str | None = Query(default=None),
    max_results: int = Query(default=12, ge=1, le=30),
) -> dict:
    return search_textbook_tables(q, book_id=book_id, max_results=max_results)


@router.get("/textbooks/chunk/{book_id}/{chunk_id:path}")
def textbooks_chunk_detail(book_id: str, chunk_id: str) -> dict:
    detail = get_chunk_detail(book_id, chunk_id)
    if detail is None:
        raise HTTPException(status_code=404, detail=f"Chunk not found: {book_id}/{chunk_id}")
    return detail
