/**
 * PRNG deterministik (Mulberry32) agar sampel pengujian reprodusibel.
 */
function createSeededRng(seed = 42) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * SRP: Bertanggung jawab khusus menyiapkan sampel dan skenario distribusi data uji
 * ("best", "average", "worst") DI LUAR timer pengukuran algoritma.
 */
class DatasetSampler {
  constructor(defaultSeed = 42) {
    this._defaultSeed = defaultSeed;
  }

  prepare(allData, size, scenario, seed = this._defaultSeed) {
    if (!allData.length) return [];
    const rng = createSeededRng(seed);
    const sample = [];

    if (size <= allData.length) {
      const pool = allData.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
      }
      for (let i = 0; i < size; i++) sample.push(pool[i]);
    } else {
      for (let i = 0; i < size; i++) {
        sample.push(allData[Math.floor(rng() * allData.length)]);
      }
    }

    if (scenario === "average") return sample;
    if (scenario === "worst") return sample.sort((a, b) => b.price - a.price);
    if (scenario === "best") {
      const split = Math.floor(size * 0.95);
      const ordered = sample.slice(0, split).sort((a, b) => a.price - b.price);
      return ordered.concat(sample.slice(split));
    }

    throw new Error(`Skenario tidak dikenal: ${scenario}`);
  }
}

module.exports = { DatasetSampler };
