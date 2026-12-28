const { performance } = require("node:perf_hooks");

/**
 * ISP: Kontrak kecil khusus pengukur waktu (Timer).
 */
class PerformanceTimer {
  now() {
    return performance.now();
  }
}

/**
 * LSP & OCP: Kontrak dasar untuk semua algoritma pengurutan (Strategy Pattern).
 * Setiap subclass WAJIB mengembalikan { sortedData, comparisons } tanpa memakai .sort().
 */
class SortStrategy {
  get name() {
    throw new Error("Getter 'name' harus diimplementasikan.");
  }

  sort(data, key = "price") {
    throw new Error("Method 'sort' harus diimplementasikan.");
  }
}

/**
 * SRP & DIP: SortContext hanya bertugas menjalankan SortStrategy dan mengukur waktunya
 * melalui abstraksi timer yang di-inject lewat constructor.
 */
class SortContext {
  constructor(strategy, timer = new PerformanceTimer()) {
    this._strategy = strategy;
    this._timer = timer;
  }

  setStrategy(strategy) {
    this._strategy = strategy;
  }

  execute(data, key = "price") {
    // Salin array DI LUAR timer agar data asli tidak berubah
    // dan biaya penyalinan tidak ikut terukur.
    const copy = data.slice();

    const start = this._timer.now();
    const { sortedData, comparisons } = this._strategy.sort(copy, key);
    const end = this._timer.now();

    return {
      algorithm: this._strategy.name,
      executionTimeMs: Math.round((end - start) * 10000) / 10000,
      comparisons,
      sortedData,
    };
  }
}

module.exports = { PerformanceTimer, SortStrategy, SortContext };
