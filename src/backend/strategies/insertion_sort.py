from .base import SortStrategy


class InsertionSortStrategy(SortStrategy):
    """Insertion Sort (iteratif). Penanggung jawab: Hazlan Rozi."""

    @property
    def name(self) -> str:
        return "insertion"

    def sort(self, data: list[dict], key: str = "price") -> tuple[list[dict], int]:
        comparisons = 0
        # TODO: implementasikan Insertion Sort iteratif secara manual
        #       (dilarang .sort()/sorted()).
        # TODO: hitung `comparisons` setiap kali dua nilai key dibandingkan
        #       (satu increment per evaluasi perbandingan elemen, mis. di
        #       kondisi `while j >= 0 and data[j][key] > current[key]`).
        # TODO: kembalikan (data_terurut_ascending, comparisons).
        raise NotImplementedError("InsertionSortStrategy.sort belum diimplementasikan")
