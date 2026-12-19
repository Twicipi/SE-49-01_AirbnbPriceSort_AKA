package airbnb.data;

import airbnb.model.Listing;
import java.io.BufferedReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Memuat dan membersihkan dataset AB_NYC_2019.csv serta menyiapkan skenario uji.
 */
public class DataLoader {

    public static final Path DEFAULT_CSV_PATH = Path.of("src", "data", "AB_NYC_2019.csv");

    public static List<Listing> loadCleanDataset() throws IOException {
        return loadCleanDataset(DEFAULT_CSV_PATH);
    }

    public static List<Listing> loadCleanDataset(Path csvPath) throws IOException {
        List<Listing> rows = new ArrayList<>();

        try (BufferedReader reader = Files.newBufferedReader(csvPath, StandardCharsets.UTF_8)) {
            List<String> headers = readCsvRecord(reader);
            if (headers == null || headers.isEmpty()) {
                return rows;
            }

            Map<String, Integer> indexMap = new HashMap<>();
            for (int i = 0; i < headers.size(); i++) {
                indexMap.put(headers.get(i).trim(), i);
            }

            int idxId = requireColumn(indexMap, "id");
            int idxName = requireColumn(indexMap, "name");
            int idxGroup = requireColumn(indexMap, "neighbourhood_group");
            int idxNeighbourhood = requireColumn(indexMap, "neighbourhood");
            int idxRoomType = requireColumn(indexMap, "room_type");
            int idxPrice = requireColumn(indexMap, "price");

            List<String> fields;
            while ((fields = readCsvRecord(reader)) != null) {
                if (fields.size() <= Math.max(idxPrice, Math.max(idxRoomType, idxNeighbourhood))) {
                    continue;
                }

                int id;
                int price;
                try {
                    id = Integer.parseInt(fields.get(idxId).trim());
                    price = (int) Double.parseDouble(fields.get(idxPrice).trim());
                } catch (NumberFormatException ex) {
                    continue;
                }

                if (price <= 0) {
                    continue;
                }

                String name = fields.get(idxName).trim();
                String group = fields.get(idxGroup).trim();
                String neighbourhood = fields.get(idxNeighbourhood).trim();
                String roomType = fields.get(idxRoomType).trim();

                if (name.isEmpty() || group.isEmpty() || neighbourhood.isEmpty() || roomType.isEmpty()) {
                    continue;
                }

                rows.add(new Listing(id, name, group, neighbourhood, roomType, price));
            }
        }

        return rows;
    }

    private static int requireColumn(Map<String, Integer> indexMap, String name) {
        Integer idx = indexMap.get(name);
        if (idx == null) {
            throw new IllegalArgumentException("Kolom CSV tidak ditemukan: " + name);
        }
        return idx;
    }

    /**
     * Parser RFC-4180 sederhana yang mendukung tanda kutip ganda (""),
     * koma di dalam nilai string, dan newline di dalam field ber-kutip.
     */
    private static List<String> readCsvRecord(BufferedReader reader) throws IOException {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        boolean started = false;

        int ch;
        while ((ch = reader.read()) != -1) {
            started = true;
            if (inQuotes) {
                if (ch == '"') {
                    reader.mark(1);
                    int next = reader.read();
                    if (next == '"') {
                        current.append('"');
                    } else {
                        inQuotes = false;
                        if (next != -1) {
                            reader.reset();
                        }
                    }
                } else {
                    current.append((char) ch);
                }
            } else {
                if (ch == '"') {
                    inQuotes = true;
                } else if (ch == ',') {
                    fields.add(current.toString());
                    current.setLength(0);
                } else if (ch == '\r') {
                    reader.mark(1);
                    int next = reader.read();
                    if (next != '\n' && next != -1) {
                        reader.reset();
                    }
                    fields.add(current.toString());
                    return fields;
                } else if (ch == '\n') {
                    fields.add(current.toString());
                    return fields;
                } else {
                    current.append((char) ch);
                }
            }
        }

        if (!started) {
            return null;
        }
        fields.add(current.toString());
        return fields;
    }

    /**
     * Menyiapkan data uji berukuran `size` untuk skenario "best", "average", atau "worst".
     * CATATAN: sorting bawaan Java di sini HANYA untuk menyiapkan urutan awal input uji,
     * bukan bagian dari algoritma yang diukur dan berada di luar timer.
     */
    public static List<Listing> prepareDataset(List<Listing> allData, int size, String scenario) {
        return prepareDataset(allData, size, scenario, 42L);
    }

    public static List<Listing> prepareDataset(List<Listing> allData, int size, String scenario, long seed) {
        if (allData.isEmpty()) {
            return new ArrayList<>();
        }
        Random rng = new Random(seed);
        List<Listing> sample = new ArrayList<>(size);

        if (size <= allData.size()) {
            List<Listing> pool = new ArrayList<>(allData);
            Collections.shuffle(pool, rng);
            sample.addAll(pool.subList(0, size));
        } else {
            // Bootstrap: sampling dengan pengembalian
            for (int i = 0; i < size; i++) {
                sample.add(allData.get(rng.nextInt(allData.size())));
            }
        }

        return switch (scenario) {
            case "average" -> sample;
            case "worst" -> {
                sample.sort(Comparator.comparingInt(Listing::price).reversed());
                yield sample;
            }
            case "best" -> {
                // Hampir terurut: 95% ascending + 5% acak di akhir
                int split = (int) (size * 0.95);
                List<Listing> ordered = new ArrayList<>(sample.subList(0, split));
                ordered.sort(Comparator.comparingInt(Listing::price));
                ordered.addAll(sample.subList(split, size));
                yield ordered;
            }
            default -> throw new IllegalArgumentException("Skenario tidak dikenal: " + scenario);
        };
    }
}
