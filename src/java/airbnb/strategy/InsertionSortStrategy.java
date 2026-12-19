package airbnb.strategy;

import airbnb.model.Listing;
import java.util.List;

/**
 * Insertion Sort (iteratif). Penanggung jawab: Hazlan Rozi.
 * Kompleksitas waktu: O(n) best case, O(n^2) average & worst case.
 * Kompleksitas ruang: O(1) in-place. Stabil karena hanya menggeser jika price > current.price.
 */
public class InsertionSortStrategy implements SortStrategy {

    @Override
    public String getName() {
        return "insertion";
    }

    @Override
    public SortOutcome sort(List<Listing> data) {
        long comparisons = 0;
        int n = data.size();

        for (int i = 1; i < n; i++) {
            Listing current = data.get(i);
            int j = i - 1;

            while (j >= 0) {
                comparisons++; // satu perbandingan antar elemen
                if (data.get(j).price() > current.price()) {
                    data.set(j + 1, data.get(j));
                    j--;
                } else {
                    break;
                }
            }
            data.set(j + 1, current);
        }

        return new SortOutcome(data, comparisons);
    }
}
