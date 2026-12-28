const http = require("node:http");
const path = require("node:path");

const { PerformanceTimer } = require("./src/server/strategies/base");
const { MergeSortStrategy } = require("./src/server/strategies/mergeSort");
const { InsertionSortStrategy } = require("./src/server/strategies/insertionSort");
const { StrategyRegistry } = require("./src/server/strategies/strategyRegistry");
const { CsvListingRepository } = require("./src/server/repositories/listingRepository");
const { DatasetSampler } = require("./src/server/services/datasetSampler");
const { CatalogService } = require("./src/server/services/catalogService");
const { BenchmarkService } = require("./src/server/services/benchmarkService");
const { ApiController, sendJson } = require("./src/server/http/apiController");
const { StaticFileHandler } = require("./src/server/http/staticFileHandler");

const PORT = Number.parseInt(process.argv[2] || process.env.PORT || "8080", 10);

/**
 * Composition Root (DIP): Merakit seluruh dependensi konkret di satu titik.
 */
function createApp() {
  const timer = new PerformanceTimer();
  const repository = new CsvListingRepository();
  const sampler = new DatasetSampler(42);

  // OCP: Menambah algoritma baru cukup panggil .register(new StrategyBaru()) di sini.
  const strategyRegistry = new StrategyRegistry([
    new MergeSortStrategy(),
    new InsertionSortStrategy(),
  ]);

  const catalogService = new CatalogService({ repository, sampler, strategyRegistry, timer });
  const benchmarkService = new BenchmarkService({ repository, sampler, strategyRegistry, timer });
  const apiController = new ApiController({ catalogService, benchmarkService, strategyRegistry });
  const staticHandler = new StaticFileHandler(path.resolve(__dirname, "src", "web"));

  const server = http.createServer((req, res) => {
    if (req.method !== "GET") {
      return sendJson(res, 405, { detail: "Method not allowed" });
    }

    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (apiController.handle(url.pathname, url.searchParams, res)) {
      return;
    }
    staticHandler.serve(res, url.pathname);
  });

  return { server, repository, strategyRegistry };
}

const { server, repository, strategyRegistry } = createApp();
server.listen(PORT, () => {
  const { total_listings } = repository.getSummary();
  console.log("====================================================");
  console.log("NYC Airbnb Price Sort - Full Web Server (SOLID)");
  console.log(`Dataset bersih : ${total_listings} listing valid`);
  console.log(`Strategi aktif : ${strategyRegistry.names().join(", ")}`);
  console.log(`Runtime        : Node.js ${process.version}`);
  console.log(`Buka di browser: http://localhost:${PORT}`);
  console.log("Tekan Ctrl+C untuk menghentikan server.");
  console.log("====================================================");
});
