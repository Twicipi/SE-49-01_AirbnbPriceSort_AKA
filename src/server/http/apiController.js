const VALID_SCENARIOS = new Set(["best", "average", "worst"]);

function parseOptionalInt(raw) {
  if (raw === null || raw === undefined || raw.trim() === "") return null;
  const n = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(n) ? n : null;
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

/**
 * SRP & DIP: Hanya memvalidasi query HTTP dan mendelegasikan proses ke service yang di-inject.
 */
class ApiController {
  constructor({ catalogService, benchmarkService, strategyRegistry }) {
    this._catalogService = catalogService;
    this._benchmarkService = benchmarkService;
    this._strategyRegistry = strategyRegistry;
  }

  handle(pathname, params, res) {
    if (pathname === "/api/health") {
      sendJson(res, 200, this._catalogService.getHealthSummary());
      return true;
    }
    if (pathname === "/api/catalog") {
      this._handleCatalog(params, res);
      return true;
    }
    if (pathname === "/api/sort") {
      this._handleSort(params, res);
      return true;
    }
    if (pathname === "/api/benchmark") {
      const refresh = params.get("refresh") === "1" || params.get("refresh") === "true";
      sendJson(res, 200, this._benchmarkService.getResults({ refresh }));
      return true;
    }
    return false;
  }

  _handleCatalog(params, res) {
    const algorithm = (params.get("algorithm") || "merge").trim().toLowerCase();
    const scenario = (params.get("scenario") || "average").trim().toLowerCase();
    const validationErr = this._validateCommon(algorithm, scenario);
    if (validationErr) return sendJson(res, 400, { detail: validationErr });

    const size = parseOptionalInt(params.get("size")) ?? 1000;
    if (size < 10 || size > 50000) {
      return sendJson(res, 400, { detail: "Parameter size harus di antara 10 dan 50000" });
    }

    const payload = this._catalogService.queryCatalog({
      algorithm,
      scenario,
      size,
      page: Math.max(1, parseOptionalInt(params.get("page")) ?? 1),
      pageSize: Math.min(100, Math.max(5, parseOptionalInt(params.get("page_size")) ?? 10)),
      q: params.get("q") || "",
      borough: params.get("borough") || "",
      roomType: params.get("room_type") || "",
      minPrice: parseOptionalInt(params.get("min_price")),
      maxPrice: parseOptionalInt(params.get("max_price")),
    });
    sendJson(res, 200, payload);
  }

  _handleSort(params, res) {
    const algorithm = (params.get("algorithm") || "").trim().toLowerCase();
    const scenario = (params.get("scenario") || "average").trim().toLowerCase();
    const validationErr = this._validateCommon(algorithm, scenario);
    if (validationErr) return sendJson(res, 400, { detail: validationErr });

    const size = parseOptionalInt(params.get("size")) ?? 1000;
    const limit = parseOptionalInt(params.get("limit")) ?? 50;
    if (size < 10 || size > 50000) {
      return sendJson(res, 400, { detail: "Parameter size harus di antara 10 dan 50000" });
    }
    if (limit < 1 || limit > 500) {
      return sendJson(res, 400, { detail: "Parameter limit harus di antara 1 dan 500" });
    }

    const payload = this._catalogService.sortSample({ algorithm, scenario, size, limit });
    sendJson(res, 200, payload);
  }

  _validateCommon(algorithm, scenario) {
    if (!this._strategyRegistry.has(algorithm)) {
      const allowed = this._strategyRegistry.names().map((n) => `'${n}'`).join(" atau ");
      return `Parameter algorithm harus ${allowed}`;
    }
    if (!VALID_SCENARIOS.has(scenario)) {
      return "Parameter scenario harus 'best', 'average', atau 'worst'";
    }
    return null;
  }
}

module.exports = { ApiController, sendJson };
