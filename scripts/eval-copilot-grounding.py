#!/usr/bin/env python3
"""20-prompt grounding benchmark over 6-book FTS5 corpus, table index, and warm retrieval latency."""

from __future__ import annotations

import json
import os
import pathlib
import sys
import time

REPO_ROOT = pathlib.Path("/Users/nad/ai4u/ai4UCheE")
sys.path.insert(0, str(REPO_ROOT / "services" / "perry-engine"))

from pdf.textbook_corpus import get_corpus_stats, search_textbook_corpus
from pdf.textbook_table_index import search_textbook_tables

PROMPTS = [
    ("Fanning Darcy", "perry-9e", "EN: Moody friction 4x trap"),
    ("DIPPR", "perry-9e", "EN: DIPPR vapor pressure"),
    ("McCabe Thiele", "seader-4e", "EN: McCabe-Thiele stages"),
    ("Levenspiel", "fogler-7e", "EN: CSTR/PFR sizing"),
    ("Thiele modulus", "fogler-7e", "EN: Catalyst effectiveness"),
    ("Semenov", "crowl-4e", "EN: Thermal runaway"),
    ("flammability", "crowl-4e", "EN: LFL/UFL/LOC safety"),
    ("relief", "crowl-4e", "EN: API 520 relief sizing"),
    ("Newtonian viscosity", "bsl-2e", "EN: BSL transport momentum"),
    ("Wilson NRTL", "svna-9e", "EN: Activity models / VLE"),
    ("NPSH cavitation", None, "EN/VI: Pump cavitation"),
    ("flooding", "seader-4e", "EN: Fair column flooding"),
    ("Kremser", "seader-4e", "EN: Absorption/stripping"),
    ("psychrometric", "perry-9e", "EN: Humidification chart"),
    ("heat exchanger LMTD", "perry-9e", "EN: Shell-and-tube LMTD"),
    ("fluidization", "perry-9e", "EN: Ergun u_mf"),
    ("adsorption Langmuir", "perry-9e", "EN: Breakthrough / LUB"),
    ("fugacity coefficient", None, "EN: Peng-Robinson EOS"),
    ("runaway reactor", "fogler-7e", "EN: Unsteady thermal safety"),
    ("vapor pressure", "perry-9e", "Table query: DIPPR tables"),
]


def main() -> None:
    stats = get_corpus_stats()
    # Warm Perry section_map cache before latency timings
    _ = search_textbook_corpus("DIPPR", book_id="perry-9e", max_results=2)

    results = []
    latencies = []
    books_seen = set()
    table_hits = 0

    for query, book_id, label in PROMPTS:
        t0 = time.perf_counter()
        hits = search_textbook_corpus(query, book_id=book_id, max_results=3)
        thits = search_textbook_tables(query, book_id=book_id, max_results=2)["results"]
        dt_ms = (time.perf_counter() - t0) * 1000.0
        latencies.append(dt_ms)
        for h in hits:
            books_seen.add(h["book_id"])
            if h.get("has_table"):
                table_hits += 1
        results.append({
            "label": label,
            "query": query,
            "book_filter": book_id or "all",
            "passage_hits": len(hits),
            "table_hits": len(thits),
            "top_citation": hits[0]["citation"] if hits else "(none)",
            "ms": round(dt_ms, 2),
        })

    latencies_sorted = sorted(latencies)
    p95_ms = latencies_sorted[int(0.95 * (len(latencies_sorted) - 1))]
    hit_count = sum(1 for r in results if r["passage_hits"] > 0 or r["table_hits"] > 0)

    lines = [
        "# Research Eval Report: `ai4UCheE` 6-Book FTS5 Grounding Audit",
        "",
        f"**Corpus Mode:** `{stats['source_mode']}` · **Total Chunks:** `{stats['total_chunks']:,}` · **Table Chunks:** `{stats['table_chunks']:,}`",
        f"**Prompt Coverage:** `{hit_count}/{len(PROMPTS)}` (`{100*hit_count/len(PROMPTS):.1f}%`) · **Books Reached:** `{len(books_seen)}/6` ({', '.join(sorted(books_seen))}) · **Warm p95 Latency:** `{p95_ms:.2f} ms`",
        "",
        "| # | Benchmark Prompt | Query | Filter | Passages | Tables | Latency | Top Citation |",
        "|---|---|---|---|---:|---:|---:|---|",
    ]
    for i, r in enumerate(results, 1):
        lines.append(
            f"| {i} | {r['label']} | `{r['query']}` | `{r['book_filter']}` | {r['passage_hits']} | {r['table_hits']} | {r['ms']} ms | {r['top_citation']} |"
        )
    out = REPO_ROOT / "plans" / "reports" / "261129-che-corpus-rag-grounding-eval.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(json.dumps({
        "coverage": f"{hit_count}/{len(PROMPTS)}",
        "books": sorted(books_seen),
        "p95_ms": round(p95_ms, 2),
        "table_passages": table_hits,
        "report": str(out),
    }))


if __name__ == "__main__":
    main()
