from .base import SortStrategy


class MergeSortStrategy(SortStrategy):
    """Merge Sort (rekursif). Penanggung jawab: Muhamad Wifi Shobron Aryapasha Sumirat."""

    @property
    def name(self) -> str:
        return "merge"

    def sort(self, data: list[dict], key: str = "price") -> tuple[list[dict], int]:
        comparisons = 0
        # TODO: implementasikan Merge Sort rekursif secara manual
        #       (dilarang .sort()/sorted()).
        # TODO: hitung `comparisons` setiap kali dua elemen dibandingkan pada
        #       tahap merge (mis. `left[i][key] <= right[j][key]`). Gunakan
        #       counter bersama (mis. list [0] atau atribut) agar akumulasi
        #       dari seluruh rekursi ikut terhitung.
        # TODO: kembalikan (data_terurut_ascending, comparisons).
        raise NotImplementedError("MergeSortStrategy.sort belum diimplementasikan")
