# Analisis Perbandingan Insertion Sort (Iteratif) dan Merge Sort (Rekursif) pada Pengurutan Harga Listing NYC Airbnb

**Mata Kuliah:** Analisis Kompleksitas Algoritma (CAK2BAB2)
**Kelas:** SE-49-01

## 1. Identitas Kelompok

| No | Nama                                         | NIM          | Peran                                              |
|----|----------------------------------------------|--------------|----------------------------------------------------|
| 1  | Muhamad Wifi Shobron Aryapasha Sumirat       | 103022500040 | Backend, Merge Sort, API, Benchmarking             |
| 2  | Hazlan Rozi                                  | 103022500049 | Insertion Sort, Frontend, Mini ADR                 |

## 2. Deskripsi Studi Kasus

Aplikasi ini menyediakan fitur **pengurutan listing sewa properti berdasarkan harga (`price`) dari yang termurah lebih dulu**. Pengguna memilih algoritma (Insertion Sort atau Merge Sort), ukuran data, dan skenario uji, lalu aplikasi menampilkan data teratas beserta waktu eksekusi dan jumlah perbandingan.

**Dataset:** Kaggle [New York City Airbnb Open Data](https://www.kaggle.com/datasets/dgomonov/new-york-city-airbnb-open-data) (`AB_NYC_2019.csv`, oleh Dgomonov). File diletakkan di `src/data/AB_NYC_2019.csv`.

### Preprocessing

Dilakukan di `src/backend/data_loader.py` (`load_clean_dataset()`):

1. Hanya kolom yang dipakai yang diambil: `id`, `name`, `neighbourhood_group`, `neighbourhood`, `room_type`, `price`.
2. Baris dengan `price` atau `id` yang tidak dapat dikonversi menjadi angka dibuang.
3. Baris dengan `price <= 0` dibuang.
4. Baris yang salah satu kolom teksnya kosong dibuang.

Hasil: **48.868 listing valid**. Dataset dimuat satu kali saat server startup.

### Skenario Uji

Dibuat oleh `prepare_dataset()` dari sampel acak (seed tetap 42) sebanyak `size` data. Jika `size` lebih besar dari jumlah data asli, dipakai bootstrap (sampling dengan pengembalian).

| Skenario  | Susunan data input                                                           |
|-----------|------------------------------------------------------------------------------|
| `best`    | Hampir terurut: 95% data pertama sudah ascending, 5% data baru acak di akhir |
| `average` | Urutan acak                                                                  |
| `worst`   | Terurut terbalik (descending)                                                |

Pengurutan awal untuk menyiapkan skenario berada di luar timer dan bukan bagian dari algoritma yang diukur.

## 3. Deskripsi Algoritma & Relevansi

### Arsitektur Strategy Pattern

```
SortStrategy (ABC)          SortContext
  - name                      - execute(data, key) -> dict
  - sort(data, key)           - set_strategy(strategy)
     ^          ^
     |          |
MergeSortStrategy  InsertionSortStrategy
```

- `SortStrategy` (`src/backend/strategies/base.py`) adalah antarmuka bersama. Setiap algoritma mengimplementasikan `sort(data, key)` dan mengembalikan `(data_terurut, jumlah_perbandingan)`.
- `SortContext` menjalankan strategi terpilih. `execute()` menyalin data di luar timer, lalu mengukur **hanya** pemanggilan `strategy.sort()` dengan `time.perf_counter()`, sehingga semua algoritma diukur dengan cara yang sama.
- `main.py` menyimpan registry `STRATEGIES = {"merge": ..., "insertion": ...}`. Menambah algoritma baru cukup membuat strategi baru dan mendaftarkannya.
- Implementasi pengurutan ditulis manual tanpa `.sort()`, `sorted()`, atau library pengurutan.

### Merge Sort (Rekursif, Divide & Conquer)

Implementasi: `src/backend/strategies/merge_sort.py`.

1. **Divide:** daftar dibagi dua di titik tengah.
2. **Conquer:** kedua bagian diurutkan secara rekursif (`_merge_sort`). Basis rekursi adalah daftar dengan 0 atau 1 elemen.
3. **Combine:** dua bagian terurut digabung dengan dua penunjuk (`_merge`). Perbandingan memakai `left[i][key] <= right[j][key]`, sehingga saat harga sama elemen dari kiri didahulukan.

Karakteristik:
- **Stabil.** Listing dengan harga sama tetap dalam urutan semula.
- Setiap perbandingan pada tahap merge dihitung ke `comparisons`.
- Waktu `Θ(n log n)` / `O(n log n)` untuk semua susunan input, dengan memori tambahan `O(n)`.

**Relevansi:** data listing bisa berukuran puluhan ribu baris dan sering datang dalam urutan acak atau terbalik. Merge Sort tidak bergantung pada susunan awal data, sehingga waktunya dapat diprediksi dan tetap layak pada `size` besar (sampai 50.000). Sifat stabilnya berguna bila data nanti diurutkan berlapis, misalnya harga lalu nama. Biayanya adalah memori tambahan `O(n)`.

### Insertion Sort (Iteratif)

[TODO: Hazlan] Deskripsi cara kerja Insertion Sort, cara menghitung perbandingan, dan relevansinya untuk studi kasus ini.

## 4. Cara Menjalankan Aplikasi

Prasyarat: Python 3.10 atau lebih baru dan Git.

### Clone repositori

```bash
git clone <URL-REPO>
cd SE-49-01_AirbnbPriceSort
```

Pastikan file `AB_NYC_2019.csv` ada di `src/data/`.

### Buat dan aktifkan virtual environment

Windows PowerShell:

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
```

Jika muncul error execution policy: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`.

Git Bash (Windows):

```bash
python -m venv venv
source venv/Scripts/activate
```

macOS / Linux:

```bash
python3 -m venv venv
source venv/bin/activate
```

### Pasang dependensi

```bash
pip install -r requirements.txt
```

### Jalankan server

Dari root proyek:

```bash
uvicorn src.backend.main:app --reload
```

- Aplikasi web: http://127.0.0.1:8000/ (tersedia jika `src/frontend/index.html` sudah ada; restart server setelah file ditambahkan)
- Dokumentasi API interaktif (Swagger UI): http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health
- Contoh: http://127.0.0.1:8000/api/sort?algorithm=merge&size=1000&scenario=average&limit=10

Spesifikasi lengkap endpoint ada di [API_CONTRACT.md](API_CONTRACT.md).

### Jalankan benchmark

Dari root proyek:

```bash
python -m src.backend.benchmark
```

Skrip menguji tiap algoritma pada ukuran `[100, 250, 500, 750, 1000, 2500, 5000]` di skenario `best`, `average`, dan `worst`. Setiap pengujian diawali 1 warm-up run (tidak dicatat), lalu diukur 5 kali untuk n ≤ 1000 dan 3 kali untuk n > 1000, dan dirata-ratakan. Algoritma yang belum diimplementasikan atau hasilnya tidak terurut dilewati dengan peringatan di terminal. Keluaran:

- `src/backend/benchmark_results.json` (juga tersedia di `GET /api/benchmark-summary`)
- `screenshots/benchmark_comparison_all.png`, `benchmark_best.png`, `benchmark_average.png`, `benchmark_worst.png`

## 5. Screenshot Aplikasi

[TODO: Lengkapi setelah integrasi final]

## 6. Grafik Perbandingan Running Time

Grafik dibuat oleh `python -m src.backend.benchmark`.

![Perbandingan Running Time - Semua Skenario](screenshots/benchmark_comparison_all.png)

| Best Case | Average Case | Worst Case |
|-----------|--------------|------------|
| ![Best](screenshots/benchmark_best.png) | ![Average](screenshots/benchmark_average.png) | ![Worst](screenshots/benchmark_worst.png) |

[TODO: Lengkapi setelah integrasi final] Jalankan ulang benchmark setelah Insertion Sort selesai agar grafik memuat kedua algoritma.

## 7. Tabel Rangkuman Kelas Kompleksitas Teoretis

| Aspek              | Insertion Sort | Merge Sort                         |
|--------------------|----------------|------------------------------------|
| Best Case          | `O(n)`         | `O(n log n)`                       |
| Average Case       | `O(n²)`        | `O(n log n)`                       |
| Worst Case         | `O(n²)`        | `O(n log n)`                       |
| Space Complexity   | `O(1)`         | `O(n)`                             |
| Stability          | Stabil         | Stabil (dengan `<=` saat merge)    |

Catatan: Best case Insertion Sort terjadi pada data yang sudah terurut (`O(n)`). Merge Sort memiliki kompleksitas waktu ketat `Θ(n log n)` pada semua skenario.

## 8. Analisis Perbandingan Empiris vs Teori

[TODO: Lengkapi setelah integrasi final]

## 9. Mini ADR (Architecture Decision Record)

[TODO: Hazlan]

## 10. Referensi

1. Dgomonov. *New York City Airbnb Open Data* (`AB_NYC_2019.csv`). Kaggle. https://www.kaggle.com/datasets/dgomonov/new-york-city-airbnb-open-data
2. FastAPI Documentation. https://fastapi.tiangolo.com/
3. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. *Introduction to Algorithms* (CLRS), 4th ed. MIT Press, 2022. Bab 2 (Insertion Sort, Merge Sort) dan Bab 4 (Divide-and-Conquer).
4. Python Documentation, `time.perf_counter()`. https://docs.python.org/3/library/time.html#time.perf_counter
5. Matplotlib Documentation. https://matplotlib.org/stable/
