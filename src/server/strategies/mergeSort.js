const { SortStrategy } = require("./base");

/**
 * Merge Sort (rekursif, Divide & Conquer) — 100% manual tanpa .sort().
 * Kompleksitas waktu: Theta(n log n) di semua skenario.
 * Kompleksitas ruang: O(n). Stabil karena menggunakan <= saat merge.
 */
class MergeSortStrategy extends SortStrategy {
  get name() {
    return "merge";
  }

  sort(data, key = "price") {
    const counter = { count: 0 };
    const sortedData = this._mergeSort(data.slice(), key, counter);
    return { sortedData, comparisons: counter.count };
  }

  _mergeSort(arr, key, counter) {
    const n = arr.length;
    if (n <= 1) {
      return arr;
    }

    const mid = Math.floor(n / 2);
    const left = this._mergeSort(arr.slice(0, mid), key, counter);
    const right = this._mergeSort(arr.slice(mid), key, counter);
    return this._merge(left, right, key, counter);
  }

  _merge(left, right, key, counter) {
    const merged = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      counter.count++; // satu perbandingan antar elemen
      if (left[i][key] <= right[j][key]) {
        merged.push(left[i]);
        i++;
      } else {
        merged.push(right[j]);
        j++;
      }
    }

    while (i < left.length) {
      merged.push(left[i]);
      i++;
    }
    while (j < right.length) {
      merged.push(right[j]);
      j++;
    }

    return merged;
  }
}

module.exports = { MergeSortStrategy };
