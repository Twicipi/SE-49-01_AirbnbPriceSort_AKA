import json
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Agar bisa dijalankan via `uvicorn main:app` (dari src/backend)
# maupun `uvicorn src.backend.main:app` (dari root proyek).
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from data_loader import load_clean_dataset, prepare_dataset  # noqa: E402
from strategies.base import SortContext  # noqa: E402
from strategies.insertion_sort import InsertionSortStrategy  # noqa: E402
from strategies.merge_sort import MergeSortStrategy  # noqa: E402

FRONTEND_DIR = BACKEND_DIR.parent / "frontend"
BENCHMARK_JSON = BACKEND_DIR / "benchmark_results.json"

STRATEGIES = {
    "merge": MergeSortStrategy(),
    "insertion": InsertionSortStrategy(),
}
SCENARIOS = ("best", "average", "worst")

state: dict = {"dataset": []}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Dataset dibaca SATU kali saat startup.
    state["dataset"] = load_clean_dataset()
    yield
    state["dataset"] = []


app = FastAPI(title="Airbnb Price Sort API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "total_listings": len(state["dataset"])}


@app.get("/api/sort")
def sort_listings(
    algorithm: str = Query(..., description="'merge' atau 'insertion'"),
    size: int = Query(1000, ge=10, le=50000),
    scenario: str = Query("average", description="'best', 'average', atau 'worst'"),
    limit: int = Query(50, ge=1, le=500),
):
    if algorithm not in STRATEGIES:
        raise HTTPException(status_code=400, detail="algorithm harus 'insertion' atau 'merge'")
    if scenario not in SCENARIOS:
        raise HTTPException(status_code=400, detail="scenario harus 'best', 'average', atau 'worst'")

    data = prepare_dataset(state["dataset"], size, scenario)

    try:
        result = SortContext(STRATEGIES[algorithm]).execute(data, key="price")
    except NotImplementedError as exc:
        raise HTTPException(status_code=501, detail=str(exc))

    return {
        "algorithm": result["algorithm"],
        "scenario": scenario,
        "size": size,
        "execution_time_ms": result["execution_time_ms"],
        "comparisons": result["comparisons"],
        "limit": limit,
        # Pemotongan HANYA untuk payload respons.
        "sorted_data": result["sorted_data"][:limit],
    }


@app.get("/api/benchmark-summary")
def benchmark_summary():
    if not BENCHMARK_JSON.exists():
        raise HTTPException(
            status_code=404,
            detail="benchmark_results.json belum ada. Jalankan: python src/backend/benchmark.py",
        )
    with open(BENCHMARK_JSON, encoding="utf-8") as f:
        return json.load(f)


# Mount frontend paling akhir agar tidak menimpa route /api/*.
if (FRONTEND_DIR / "index.html").exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
