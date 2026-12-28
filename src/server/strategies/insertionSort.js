const { SortStrategy } = require("./base");

/**
 * Insertion Sort (iteratif, in-place) — 100% manual tanpa .sort().
 * Kompleksitas waktu: O(n) best case, O(n^2) average & worst case.
 * Kompleksitas ruang: O(1). Stabil karena hanya menggeser saat elemen > current.
 */
class InsertionSortStrategy extends SortStrategy {
  get name() {
    return "insertion";
  }

  sort(data, key = "price") {
    let comparisons = 0;
    const n = data.length;

    for (let i = 1; i < n; i++) {
      const current = data[i];
      let j = i - 1;

      while (j >= 0) {
        comparisons++; // satu perbandingan antar elemen
        if (data[j][key] > current[key]) {
          data[j + 1] = data[j];
          j--;
        } else {
          break;
        }
      }
      data[j + 1] = current;
    }

    return { sortedData: data, comparisons };
  }
}

module.exports = { InsertionSortStrategy };
