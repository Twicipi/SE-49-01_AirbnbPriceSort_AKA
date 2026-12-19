package airbnb.strategy;

import airbnb.model.Listing;
import java.util.List;

/**
 * Antarmuka bersama untuk semua algoritma pengurutan (Strategy Pattern).
 */
public interface SortStrategy {

    /** Nama algoritma, mis. "merge" atau "insertion". */
    String getName();

    /**
     * Mengurutkan daftar listing secara ascending berdasarkan price.
     * Implementasi WAJIB manual (tanpa Arrays.sort / Collections.sort / List.sort).
     *
     * @param data daftar yang sudah disalin (aman untuk dimodifikasi atau dibaca)
     * @return hasil pengurutan dan jumlah perbandingan antar elemen
     */
    SortOutcome sort(List<Listing> data);

    record SortOutcome(List<Listing> sortedData, long comparisons) {
    }
}
