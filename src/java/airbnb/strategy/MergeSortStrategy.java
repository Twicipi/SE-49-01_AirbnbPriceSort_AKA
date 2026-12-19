package airbnb.strategy;

import airbnb.model.Listing;
import java.util.ArrayList;
import java.util.List;

/**
 * Merge Sort (rekursif, Divide & Conquer).
 * Kompleksitas waktu: Theta(n log n) pada best, average, dan worst case.
 * Kompleksitas ruang: O(n). Stabil karena menggunakan <= saat merge.
 */
public class MergeSortStrategy implements SortStrategy {

    @Override
    public String getName() {
        return "merge";
    }

    @Override
    public SortOutcome sort(List<Listing> data) {
        long[] counter = new long[]{0L};
        List<Listing> sorted = mergeSort(new ArrayList<>(data), counter);
        return new SortOutcome(sorted, counter[0]);
    }

    private List<Listing> mergeSort(List<Listing> arr, long[] counter) {
        int n = arr.size();
        if (n <= 1) {
            return arr;
        }

        int mid = n / 2;
        List<Listing> left = mergeSort(new ArrayList<>(arr.subList(0, mid)), counter);
        List<Listing> right = mergeSort(new ArrayList<>(arr.subList(mid, n)), counter);
        return merge(left, right, counter);
    }

    private List<Listing> merge(List<Listing> left, List<Listing> right, long[] counter) {
        List<Listing> merged = new ArrayList<>(left.size() + right.size());
        int i = 0;
        int j = 0;

        while (i < left.size() && j < right.size()) {
            counter[0]++; // satu perbandingan antar elemen
            if (left.get(i).price() <= right.get(j).price()) {
                merged.add(left.get(i));
                i++;
            } else {
                merged.add(right.get(j));
                j++;
            }
        }

        while (i < left.size()) {
            merged.add(left.get(i));
            i++;
        }
        while (j < right.size()) {
            merged.add(right.get(j));
            j++;
        }

        return merged;
    }
}
