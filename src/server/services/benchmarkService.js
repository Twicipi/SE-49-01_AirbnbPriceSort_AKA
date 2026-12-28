const { SortContext } = require("../strategies/base");

const DEFAULT_CONFIG = {
  sizes: [100, 250, 500, 750, 1000, 2500, 5000],
  scenarios: ["best", "average", "worst"],
  repeatsSmall: 5,
  repeatsLarge: 3,
  smallLimit: 1000,
  warmupRuns: 2,
};

function isSortedAscending(data, key = "price") {
  for (let i = 0; i < data.length - 1; i++) {
    if (data[i][key] > data[i + 1][key]) return false;
  }
  return true;
}

/**
 * SRP, OCP & DIP: Menjalankan benchmark terhadap seluruh strategi yang terdaftar di StrategyRegistry.
 */
class BenchmarkService {
  constructor({ repository, sampler, strategyRegistry, timer, config = DEFAULT_CONFIG }) {
    this._repository = repository;
    this._sampler = sampler;
    this._strategyRegistry = strategyRegistry;
    this._timer = timer;
    this._config = { ...DEFAULT_CONFIG, ...config };
    this._cache = null;
  }

  getResults({ refresh = false } = {}) {
    if (!this._cache || refresh) {
      this._cache = this._runAll();
    }
    return this._cache;
  }

  _runAll() {
    const dataset = this._repository.getAll();
    const { sizes, scenarios, repeatsSmall, repeatsLarge, smallLimit, warmupRuns } = this._config;
    const results = [];

    for (const strategy of this._strategyRegistry.list()) {
      const context = new SortContext(strategy, this._timer);
      for (const scenario of scenarios) {
        for (const size of sizes) {
          const data = this._sampler.prepare(dataset, size, scenario);
          const repeats = size <= smallLimit ? repeatsSmall : repeatsLarge;

          // Warm-up run (tidak dicatat) untuk stabilisasi V8 JIT
          for (let w = 0; w < warmupRuns; w++) {
            context.execute(data, "price");
          }

          const runsMs = [];
          let comparisons = 0;
          let valid = true;

          for (let r = 0; r < repeats; r++) {
            const res = context.execute(data, "price");
            if (res.sortedData.length !== data.length || !isSortedAscending(res.sortedData, "price")) {
              valid = false;
              break;
            }
            runsMs.push(res.executionTimeMs);
            comparisons = res.comparisons;
          }

          if (!valid) continue;

          const avg = Math.round((runsMs.reduce((a, b) => a + b, 0) / runsMs.length) * 10000) / 10000;
          results.push({
            algorithm: strategy.name,
            scenario,
            size,
            repeats,
            warmup_runs: warmupRuns,
            avg_execution_time_ms: avg,
            runs_ms: runsMs,
            comparisons,
          });
        }
      }
    }

    return {
      runtime: `Node.js ${process.version}`,
      sizes,
      scenarios,
      repeats_small: repeatsSmall,
      repeats_large: repeatsLarge,
      small_limit: smallLimit,
      warmup_runs: warmupRuns,
      results,
    };
  }
}

module.exports = { BenchmarkService };
