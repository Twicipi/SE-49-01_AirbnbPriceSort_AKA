# Analisis Perbandingan Insertion Sort (Iteratif) dan Merge Sort (Rekursif) pada Pengurutan Harga Listing NYC Airbnb

**Mata Kuliah:** Analisis Kompleksitas Algoritma (CAK2BAB2)  
**Kelas:** SE-49-01  
**Teknologi:** Full Web Vanilla HTML, CSS, JavaScript (Frontend + Node.js Built-in HTTP Server, SOLID, tanpa library eksternal)

## 1. Identitas Kelompok

| No | Nama                                   | NIM          | Peran                                                  |
|----|----------------------------------------|--------------|--------------------------------------------------------|
| 1  | Muhamad Wifi Shobron Aryapasha Sumirat | 103022500040 | Arsitektur SOLID Backend JS, Merge Sort, API, Benchmark |
| 2  | Hazlan Rozi                            | 103022500049 | Insertion Sort, Antarmuka Web & Visualisasi, Mini ADR  |

## 2. Deskripsi Studi Kasus & User Story

> *"Sebagai admin platform sewa properti, saya ingin mengurutkan daftar listing berdasarkan harga sewa, sehingga saya bisa menampilkan listing termurah lebih dulu."*

**Dataset:** Kaggle [New York City Airbnb Open Data](https://www.kaggle.com/datasets/dgomonov/new-york-city-airbnb-open-data) (`AB_NYC_2019.csv`, oleh Dgomonov) — **48.868 listing valid** setelah pembersihan (`price > 0`, kolom lengkap). Atribut yang digunakan: `id`, `name`, `neighbourhood_group`, `neighbourhood`, `room_type`, dan `price` (kunci utama pengurutan ascending).

### Skenario Uji

- **Best Case (`best`):** 95% data pertama sudah terurut ascending + 5% data baru acak di akhir (simulasi pembaruan inkremental).
- **Average Case (`average`):** data acak dengan PRNG deterministik (`seed = 42`).
- **Worst Case (`worst`):** data terurut terbalik (descending).

## 3. Arsitektur SOLID & Strategy Pattern

```text
SE-49-01_AirbnbPriceSort/
├── server.js                                              # Composition Root (DIP)
├── screenshots/
│   └── benchmark_comparison_all.png                       # Grafik benchmark (150 DPI)
├── Laporan_Tugas_Besar_AKA_SE-49-01_AirbnbPriceSort.docx  # Laporan lengkap
└── src/
    ├── data/
    │   └── AB_NYC_2019.csv                                # Dataset Kaggle NYC Airbnb
    ├── server/
    │   ├── repositories/
    │   │   └── listingRepository.js                       # SRP: load & clean CSV
    │   ├── services/
    │   │   ├── datasetSampler.js                          # SRP: sampling & skenario uji
    │   │   ├── catalogService.js                          # SRP & DIP: filter, sort, paginasi
    │   │   └── benchmarkService.js                        # SRP & OCP: benchmark 42 titik
    │   ├── strategies/
    │   │   ├── base.js                                    # ISP & LSP: SortStrategy, PerformanceTimer, SortContext
    │   │   ├── strategyRegistry.js                        # OCP: registry strategi dinamis
    │   │   ├── mergeSort.js                               # Merge Sort rekursif manual (stabil <=)
    │   │   └── insertionSort.js                           # Insertion Sort iteratif manual (in-place)
    │   └── http/
    │       ├── apiController.js                           # SRP: validasi & routing /api/*
    │       └── staticFileHandler.js                       # SRP: file statis src/web/
    └── web/
        ├── index.html                                     # Frontend Vanilla HTML
        ├── styles.css                                     # Frontend Vanilla CSS
        └── app.js                                         # Frontend Vanilla JS + Canvas chart
```

## 4. Cara Menjalankan Aplikasi

Prasyarat: **Node.js 18+** (tidak perlu `npm install`, tanpa library eksternal).

```bash
node server.js
```

Buka browser di **http://localhost:8080** *(ganti port dengan `node server.js 8081`)*.

### Endpoint API

- `GET /api/health` — status server, jumlah listing valid, dan ringkasan filter wilayah/tipe kamar.
- `GET /api/catalog` — filter, pengurutan oleh strategi terpilih (`merge` / `insertion`), dan paginasi katalog.
- `GET /api/sort?algorithm=merge|insertion&size=1000&scenario=best|average|worst&limit=50` — pengurutan langsung + metrik `performance.now()`.
- `GET /api/benchmark` — benchmark 42 titik uji (`?refresh=1` untuk mengulang).

## 5. Grafik Perbandingan Running Time

![Perbandingan Running Time Merge Sort vs Insertion Sort](screenshots/benchmark_comparison_all.png)

## 6. Tabel Rangkuman Kelas Kompleksitas Teoretis

| Aspek            | Insertion Sort (Iteratif) | Merge Sort (Rekursif)           |
|------------------|---------------------------|---------------------------------|
| Best Case        | `Ω(n)`                    | `Ω(n log n)`                    |
| Average Case     | `Θ(n²)`                   | `Θ(n log n)`                    |
| Worst Case       | `O(n²)`                   | `O(n log n)`                    |
| Space Complexity | `O(1)` in-place           | `O(n)`                          |
| Stability        | Stabil (`>` saat geser)   | Stabil (`<=` saat merge)        |

## 7. Mini ADR (Architecture Decision Record)

### Konteks
Platform sewa properti NYC Airbnb menghadapi dua pola pengurutan harga: (1) pengurutan ulang dari nol pada ribuan hingga puluhan ribu listing acak/terbalik, dan (2) pembaruan inkremental ketika sedikit listing baru ditambahkan ke daftar yang sudah terurut.

### Keputusan
- **Gunakan `InsertionSortStrategy` (iteratif)** untuk skenario pembaruan inkremental (data hampir terurut dengan tambahan baru yang kecil) atau batch berukuran kecil (`n <= 250`) ketika efisiensi memori `O(1)` dan overhead rendah diprioritaskan.
- **Gunakan `MergeSortStrategy` (rekursif)** sebagai strategi utama (*default*) untuk pengurutan ulang dataset menengah hingga besar (`n >= 500` sampai `50.000` listing) dengan distribusi acak atau tidak terprediksi.

### Konsekuensi & Justifikasi Teknis
Pada data hampir terurut berukuran kecil, Insertion Sort berjalan mendekati `O(n)` tanpa alokasi sub-array (`O(1)` space). Namun pada dataset besar yang acak atau terbalik, kompleksitasnya tumbuh kuadratik `O(n²)` sehingga melambat tajam. Merge Sort menjamin waktu stabil `O(n log n)` dan kestabilan urutan harga yang sama di semua distribusi input, dengan konsekuensi ruang tambahan `O(n)`. Penerapan Strategy Pattern dan `StrategyRegistry` memungkinkan kedua strategi dipilih secara dinamis tanpa mengubah kode pemanggil.

## 8. Referensi

1. Dgomonov. *New York City Airbnb Open Data* (`AB_NYC_2019.csv`). Kaggle. https://www.kaggle.com/datasets/dgomonov/new-york-city-airbnb-open-data
2. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. *Introduction to Algorithms* (CLRS), 4th ed. MIT Press, 2022.
3. Node.js Documentation, `perf_hooks` (`performance.now`) & `node:http`. https://nodejs.org/api/
