package airbnb.strategy;

import airbnb.model.Listing;
import java.util.ArrayList;
import java.util.List;

/**
 * Menjalankan SortStrategy terpilih dan mengukur running time menggunakan System.nanoTime().
 */
public class SortContext {

    private SortStrategy strategy;

    public SortContext(SortStrategy strategy) {
        this.strategy = strategy;
    }

    public void setStrategy(SortStrategy strategy) {
        this.strategy = strategy;
    }

    public SortStrategy getStrategy() {
        return strategy;
    }

    public SortResult execute(List<Listing> data) {
        // Salin data DI LUAR timer agar data asli tidak berubah
        // dan biaya penyalinan tidak ikut terukur.
        List<Listing> copy = new ArrayList<>(data);

        long start = System.nanoTime();
        SortStrategy.SortOutcome outcome = strategy.sort(copy);
        long end = System.nanoTime();

        double elapsedMs = Math.round(((end - start) / 1_000_000.0) * 10_000.0) / 10_000.0;
        return new SortResult(strategy.getName(), elapsedMs, outcome.comparisons(), outcome.sortedData());
    }
}
