package airbnb.benchmark;

import airbnb.data.DataLoader;
import airbnb.model.Listing;
import airbnb.strategy.InsertionSortStrategy;
import airbnb.strategy.MergeSortStrategy;
import airbnb.strategy.SortContext;
import airbnb.strategy.SortResult;
import airbnb.strategy.SortStrategy;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.Consumer;

/**
 * Menjalankan benchmark Merge Sort vs Insertion Sort melalui SortContext.execute().
 */
public class BenchmarkRunner {

    public static final int[] SIZES = {100, 250, 500, 750, 1000, 2500, 5000};
    public static final String[] SCENARIOS = {"best", "average", "worst"};
    public static final int REPEATS_SMALL = 5;
    public static final int REPEATS_LARGE = 3;
    public static final int SMALL_LIMIT = 1000;
    public static final int WARMUP_RUNS = 2; // JVM JIT warm-up

    public record Entry(
            String algorithm,
            String scenario,
            int size,
            int repeats,
            int warmupRuns,
            double avgExecutionTimeMs,
            List<Double> runsMs,
            long comparisons
    ) {
    }

    public static boolean isSortedByPrice(List<Listing> data) {
        for (int i = 0; i < data.size() - 1; i++) {
            if (data.get(i).price() > data.get(i + 1).price()) {
                return false;
            }
        }
        return true;
    }

    public static List<Entry> run(List<Listing> dataset, Consumer<String> progressCallback) {
        List<SortStrategy> strategies = List.of(new MergeSortStrategy(), new InsertionSortStrategy());
        List<Entry> results = new ArrayList<>();

        int totalSteps = strategies.size() * SCENARIOS.length * SIZES.length;
        int currentStep = 0;

        for (SortStrategy strategy : strategies) {
            SortContext context = new SortContext(strategy);
            for (String scenario : SCENARIOS) {
                for (int size : SIZES) {
                    currentStep++;
                    if (progressCallback != null) {
                        progressCallback.accept(String.format(
                                "[%d/%d] Menguji %s | %s | n=%d...",
                                currentStep, totalSteps, strategy.getName(), scenario, size
                        ));
                    }

                    List<Listing> data = DataLoader.prepareDataset(dataset, size, scenario);
                    int repeats = size <= SMALL_LIMIT ? REPEATS_SMALL : REPEATS_LARGE;

                    // Warm-up run (tidak dicatat) untuk stabilisasi JVM JIT
                    for (int w = 0; w < WARMUP_RUNS; w++) {
                        context.execute(data);
                    }

                    List<Double> runsMs = new ArrayList<>(repeats);
                    long comparisons = 0;
                    boolean ok = true;

                    for (int r = 0; r < repeats; r++) {
                        SortResult res = context.execute(data);
                        if (res.sortedData().size() != data.size() || !isSortedByPrice(res.sortedData())) {
                            ok = false;
                            break;
                        }
                        runsMs.add(res.executionTimeMs());
                        comparisons = res.comparisons();
                    }

                    if (!ok) {
                        continue;
                    }

                    double sum = 0.0;
                    for (double t : runsMs) {
                        sum += t;
                    }
                    double avg = Math.round((sum / runsMs.size()) * 10_000.0) / 10_000.0;

                    results.add(new Entry(
                            strategy.getName(),
                            scenario,
                            size,
                            repeats,
                            WARMUP_RUNS,
                            avg,
                            runsMs,
                            comparisons
                    ));
                }
            }
        }

        if (progressCallback != null) {
            progressCallback.accept("Benchmark selesai (" + results.size() + " titik data).");
        }
        return results;
    }

    public static void exportJson(List<Entry> results, Path outputPath) throws IOException {
        StringBuilder sb = new StringBuilder();
        sb.append("{\n");
        sb.append("  \"runtime\": \"Java ").append(System.getProperty("java.version")).append("\",\n");
        sb.append("  \"sizes\": [");
        for (int i = 0; i < SIZES.length; i++) {
            if (i > 0) sb.append(", ");
            sb.append(SIZES[i]);
        }
        sb.append("],\n");
        sb.append("  \"scenarios\": [\"best\", \"average\", \"worst\"],\n");
        sb.append("  \"repeats_small\": ").append(REPEATS_SMALL).append(",\n");
        sb.append("  \"repeats_large\": ").append(REPEATS_LARGE).append(",\n");
        sb.append("  \"small_limit\": ").append(SMALL_LIMIT).append(",\n");
        sb.append("  \"warmup_runs\": ").append(WARMUP_RUNS).append(",\n");
        sb.append("  \"results\": [\n");

        for (int i = 0; i < results.size(); i++) {
            Entry e = results.get(i);
            sb.append("    {\n");
            sb.append("      \"algorithm\": \"").append(e.algorithm()).append("\",\n");
            sb.append("      \"scenario\": \"").append(e.scenario()).append("\",\n");
            sb.append("      \"size\": ").append(e.size()).append(",\n");
            sb.append("      \"repeats\": ").append(e.repeats()).append(",\n");
            sb.append("      \"warmup_runs\": ").append(e.warmupRuns()).append(",\n");
            sb.append(String.format(Locale.US, "      \"avg_execution_time_ms\": %.4f,\n", e.avgExecutionTimeMs()));
            sb.append("      \"runs_ms\": [");
            for (int j = 0; j < e.runsMs().size(); j++) {
                if (j > 0) sb.append(", ");
                sb.append(String.format(Locale.US, "%.4f", e.runsMs().get(j)));
            }
            sb.append("],\n");
            sb.append("      \"comparisons\": ").append(e.comparisons()).append("\n");
            sb.append("    }").append(i < results.size() - 1 ? "," : "").append("\n");
        }

        sb.append("  ]\n");
        sb.append("}\n");

        Path parent = outputPath.getParent();
        if (parent != null) {
            Files.createDirectories(parent);
        }
        Files.writeString(outputPath, sb.toString(), StandardCharsets.UTF_8);
    }
}
