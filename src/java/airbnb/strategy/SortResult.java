package airbnb.strategy;

import airbnb.model.Listing;
import java.util.List;

/**
 * Hasil eksekusi algoritma pengurutan beserta metrik performa.
 */
public record SortResult(
        String algorithm,
        double executionTimeMs,
        long comparisons,
        List<Listing> sortedData
) {
}
