const { SortContext } = require("../strategies/base");

/**
 * SRP & DIP: Mengelola logika domain katalog (filter, sampling, sorting via StrategyRegistry, paginasi).
 * Tidak bergantung pada HTTP maupun file CSV secara langsung.
 */
class CatalogService {
  constructor({ repository, sampler, strategyRegistry, timer }) {
    this._repository = repository;
    this._sampler = sampler;
    this._strategyRegistry = strategyRegistry;
    this._timer = timer;
  }

  getHealthSummary() {
    return {
      status: "ok",
      runtime: `Node.js ${process.version}`,
      ...this._repository.getSummary(),
    };
  }

  queryCatalog({ algorithm, scenario, size, page, pageSize, q, borough, roomType, minPrice, maxPrice }) {
    const filtered = this._filterListings({ q, borough, roomType, minPrice, maxPrice });
    const totalFiltered = filtered.length;
    const effectiveSize = Math.min(size, totalFiltered);

    let result;
    if (effectiveSize === 0) {
      result = { algorithm, executionTimeMs: 0, comparisons: 0, sortedData: [] };
    } else {
      const strategy = this._strategyRegistry.get(algorithm);
      const sample = this._sampler.prepare(filtered, effectiveSize, scenario);
      result = new SortContext(strategy, this._timer).execute(sample, "price");
    }

    const totalItems = result.sortedData.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, totalItems);

    const items = [];
    for (let i = startIdx; i < endIdx; i++) {
      items.push({ rank: i + 1, ...result.sortedData[i] });
    }

    return {
      algorithm: result.algorithm,
      scenario,
      requested_size: size,
      size: totalItems,
      total_filtered: totalFiltered,
      page: safePage,
      page_size: pageSize,
      total_pages: totalPages,
      execution_time_ms: result.executionTimeMs,
      comparisons: result.comparisons,
      items,
    };
  }

  sortSample({ algorithm, scenario, size, limit }) {
    const strategy = this._strategyRegistry.get(algorithm);
    const sample = this._sampler.prepare(this._repository.getAll(), size, scenario);
    const result = new SortContext(strategy, this._timer).execute(sample, "price");

    const sortedData = result.sortedData.slice(0, limit).map((item, idx) => ({
      rank: idx + 1,
      ...item,
    }));

    return {
      algorithm: result.algorithm,
      scenario,
      size,
      execution_time_ms: result.executionTimeMs,
      comparisons: result.comparisons,
      limit,
      sorted_data: sortedData,
    };
  }

  _filterListings({ q, borough, roomType, minPrice, maxPrice }) {
    const qLower = (q || "").trim().toLowerCase();
    const boroughLower = (borough || "").trim().toLowerCase();
    const roomLower = (roomType || "").trim().toLowerCase();

    const matched = [];
    for (const item of this._repository.getAll()) {
      if (boroughLower && item.neighbourhood_group.toLowerCase() !== boroughLower) continue;
      if (roomLower && item.room_type.toLowerCase() !== roomLower) continue;
      if (minPrice !== null && item.price < minPrice) continue;
      if (maxPrice !== null && item.price > maxPrice) continue;
      if (qLower) {
        const matchId = String(item.id).includes(qLower);
        const matchName = item.name.toLowerCase().includes(qLower);
        const matchNeigh = item.neighbourhood.toLowerCase().includes(qLower);
        if (!matchId && !matchName && !matchNeigh) continue;
      }
      matched.push(item);
    }
    return matched;
  }
}

module.exports = { CatalogService };
