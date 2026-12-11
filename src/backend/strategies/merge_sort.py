from .base import SortStrategy


class MergeSortStrategy(SortStrategy):
    """Merge Sort (rekursif). Penanggung jawab: Muhamad Wifi Shobron Aryapasha Sumirat."""

    @property
    def name(self) -> str:
        return "merge"

    def sort(self, data: list[dict], key: str = "price") -> tuple[list[dict], int]:
        # Counter bersama (list) agar akumulasi dari seluruh rekursi terhitung.
        counter = [0]
        result = self._merge_sort(list(data), key, counter)
        return result, counter[0]

    def _merge_sort(self, arr: list[dict], key: str, counter: list[int]) -> list[dict]:
        """Divide: bagi dua, urutkan tiap bagian secara rekursif, lalu gabungkan."""
        n = len(arr)
        if n <= 1:
            return arr

        mid = n // 2
        left = self._merge_sort(arr[:mid], key, counter)
        right = self._merge_sort(arr[mid:], key, counter)
        return self._merge(left, right, key, counter)

    @staticmethod
    def _merge(left: list[dict], right: list[dict], key: str, counter: list[int]) -> list[dict]:
        """Gabungkan dua list terurut. `<=` menjaga stabilitas (kiri menang saat sama)."""
        merged: list[dict] = []
        i = j = 0
        len_left, len_right = len(left), len(right)

        while i < len_left and j < len_right:
            counter[0] += 1  # satu perbandingan antar elemen
            if left[i][key] <= right[j][key]:
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                j += 1

        # Sisa salah satu sisi sudah terurut; tidak perlu perbandingan lagi.
        while i < len_left:
            merged.append(left[i])
            i += 1
        while j < len_right:
            merged.append(right[j])
            j += 1

        return merged
