import time
from abc import ABC, abstractmethod


class SortStrategy(ABC):
    """Interface bersama untuk semua algoritma pengurutan (Strategy Pattern)."""

    @property
    @abstractmethod
    def name(self) -> str:
        """Nama algoritma, mis. 'insertion' atau 'merge'."""

    @abstractmethod
    def sort(self, data: list[dict], key: str = "price") -> tuple[list[dict], int]:
        """Urutkan data ascending berdasarkan `key`.

        Mengembalikan (sorted_data, comparison_count).
        Implementasi WAJIB manual: dilarang memakai sort()/sorted().
        """


class SortContext:
    """Menjalankan sebuah SortStrategy dan mengukur running time-nya."""

    def __init__(self, strategy: SortStrategy):
        self._strategy = strategy

    def set_strategy(self, strategy: SortStrategy) -> None:
        self._strategy = strategy

    def execute(self, data: list[dict], key: str = "price") -> dict:
        # Salin data DI LUAR timer agar data asli tidak berubah
        # dan biaya penyalinan tidak ikut terukur.
        data_copy = list(data)

        # Timer HANYA membungkus pemanggilan strategy.sort()
        start = time.perf_counter()
        sorted_data, comparisons = self._strategy.sort(data_copy, key)
        end = time.perf_counter()

        return {
            "algorithm": self._strategy.name,
            "execution_time_ms": round((end - start) * 1000, 4),
            "comparisons": comparisons,
            "sorted_data": sorted_data,
        }
