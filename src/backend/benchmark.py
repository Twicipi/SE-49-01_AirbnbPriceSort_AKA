"""Benchmark Merge Sort vs Insertion Sort lewat SortContext.execute().

Jalankan dari root proyek:  python src/backend/benchmark.py
"""
import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import matplotlib  # noqa: E402

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

from data_loader import load_clean_dataset, prepare_dataset  # noqa: E402
from strategies.base import SortContext  # noqa: E402
from strategies.insertion_sort import InsertionSortStrategy  # noqa: E402
from strategies.merge_sort import MergeSortStrategy  # noqa: E402

SIZES = [100, 250, 500, 750, 1000, 2500, 5000]
SCENARIOS = ["best", "average", "worst"]
REPEATS_SMALL = 5  # n <= SMALL_LIMIT
REPEATS_LARGE = 3  # n > SMALL_LIMIT (hemat waktu untuk Insertion Sort worst-case)
SMALL_LIMIT = 1000
WARMUP_RUNS = 1
KEY = "price"

RESULTS_PATH = BACKEND_DIR / "benchmark_results.json"
SCREENSHOT_DIR = BACKEND_DIR.parent.parent / "screenshots"

STYLE = {
    "merge": {"label": "Merge Sort", "color": "#1f77b4", "marker": "o"},
    "insertion": {"label": "Insertion Sort", "color": "#d62728", "marker": "s"},
}
SCENARIO_TITLE = {"best": "Best Case", "average": "Average Case", "worst": "Worst Case"}


def is_sorted_by(data: list[dict], key: str) -> bool:
    return all(data[i][key] <= data[i + 1][key] for i in range(len(data) - 1))


def validate_strategy(strategy, dataset) -> bool:
    """Cek strategy menghasilkan urutan benar (dan jumlah elemen sama)."""
    sample = prepare_dataset(dataset, 200, "average")
    try:
        out = SortContext(strategy).execute(sample, KEY)["sorted_data"]
    except NotImplementedError:
        print(f"[PERINGATAN] {strategy.name}: belum diimplementasikan. Dilewati.")
        return False
    except Exception as exc:  # noqa: BLE001
        print(f"[PERINGATAN] {strategy.name}: error saat validasi ({exc!r}). Dilewati.")
        return False
    if len(out) != len(sample) or not is_sorted_by(out, KEY):
        print(f"[PERINGATAN] {strategy.name}: hasil pengurutan TIDAK benar. Dilewati.")
        return False
    return True


def run_benchmark(dataset) -> list[dict]:
    strategies = [MergeSortStrategy(), InsertionSortStrategy()]
    valid = [s for s in strategies if validate_strategy(s, dataset)]
    results: list[dict] = []

    for strategy in valid:
        context = SortContext(strategy)
        for scenario in SCENARIOS:
            for size in SIZES:
                data = prepare_dataset(dataset, size, scenario)
                repeats = REPEATS_SMALL if size <= SMALL_LIMIT else REPEATS_LARGE
                times, comps, ok = [], [], True
                try:
                    context.execute(data, KEY)  # warm-up, tidak dicatat
                except Exception as exc:  # noqa: BLE001
                    print(f"[PERINGATAN] {strategy.name} {scenario} n={size}: error warm-up {exc!r}")
                    continue
                for _ in range(repeats):
                    try:
                        res = context.execute(data, KEY)
                    except Exception as exc:  # noqa: BLE001
                        print(f"[PERINGATAN] {strategy.name} {scenario} n={size}: error {exc!r}")
                        ok = False
                        break
                    if not is_sorted_by(res["sorted_data"], KEY):
                        print(f"[PERINGATAN] {strategy.name} {scenario} n={size}: hasil tidak terurut.")
                        ok = False
                        break
                    times.append(res["execution_time_ms"])
                    comps.append(res["comparisons"])
                if not ok:
                    continue
                results.append(
                    {
                        "algorithm": strategy.name,
                        "scenario": scenario,
                        "size": size,
                        "repeats": repeats,
                        "warmup_runs": WARMUP_RUNS,
                        "avg_execution_time_ms": round(sum(times) / len(times), 4),
                        "runs_ms": times,
                        "comparisons": comps[0],
                    }
                )
                print(
                    f"{strategy.name:<9} {scenario:<8} n={size:<5} "
                    f"avg={results[-1]['avg_execution_time_ms']:>10.4f} ms  cmp={comps[0]}"
                )
    return results


def _plot_scenario(ax, results: list[dict], scenario: str) -> None:
    for algo, style in STYLE.items():
        pts = sorted(
            (r["size"], r["avg_execution_time_ms"])
            for r in results
            if r["algorithm"] == algo and r["scenario"] == scenario
        )
        if not pts:
            continue
        ax.plot(
            [p[0] for p in pts],
            [p[1] for p in pts],
            label=style["label"],
            color=style["color"],
            marker=style["marker"],
            linewidth=2,
        )
    ax.set_title(SCENARIO_TITLE[scenario])
    ax.set_xlabel("Ukuran data (n)")
    ax.set_ylabel("Running time (ms)")
    ax.grid(True, linestyle="--", alpha=0.5)
    ax.legend()


def make_plots(results: list[dict]) -> None:
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)

    fig, axes = plt.subplots(1, 3, figsize=(18, 5))
    for ax, scenario in zip(axes, SCENARIOS):
        _plot_scenario(ax, results, scenario)
    fig.suptitle("Perbandingan Running Time: Merge Sort vs Insertion Sort")
    fig.tight_layout()
    fig.savefig(SCREENSHOT_DIR / "benchmark_comparison_all.png", dpi=150)
    plt.close(fig)

    for scenario in SCENARIOS:
        fig, ax = plt.subplots(figsize=(7, 5))
        _plot_scenario(ax, results, scenario)
        fig.tight_layout()
        fig.savefig(SCREENSHOT_DIR / f"benchmark_{scenario}.png", dpi=150)
        plt.close(fig)
    print(f"Grafik disimpan di {SCREENSHOT_DIR}")


def main() -> None:
    dataset = load_clean_dataset()
    print(f"Dataset bersih: {len(dataset)} listing")
    results = run_benchmark(dataset)

    payload = {"sizes": SIZES, "scenarios": SCENARIOS, "repeats_small": REPEATS_SMALL,
        "repeats_large": REPEATS_LARGE,
        "small_limit": SMALL_LIMIT,
        "warmup_runs": WARMUP_RUNS,
        "results": results}
    with open(RESULTS_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
    print(f"Hasil mentah disimpan di {RESULTS_PATH}")

    if results:
        make_plots(results)
    else:
        print("[PERINGATAN] Tidak ada hasil valid; grafik tidak dibuat.")


if __name__ == "__main__":
    main()

