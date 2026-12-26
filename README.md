# Analisis Perbandingan Insertion Sort (Iteratif) dan Merge Sort (Rekursif) pada Pengurutan Harga Listing NYC Airbnb

**Mata Kuliah:** Analisis Kompleksitas Algoritma (CAK2BAB2)  
**Kelas:** SE-49-01  
**Teknologi:** Java (JDK 17+, Java Swing)

## 1. Identitas Kelompok

| No | Nama                                   | NIM          | Peran                                           |
|----|----------------------------------------|--------------|-------------------------------------------------|
| 1  | Muhamad Wifi Shobron Aryapasha Sumirat | 103022500040 | Arsitektur Java, Merge Sort, Data Loader, Benchmark |
| 2  | Hazlan Rozi                            | 103022500049 | Insertion Sort, Antarmuka Java Swing, Mini ADR  |

## 2. Deskripsi Studi Kasus

Aplikasi desktop berbasis Java Swing ini menyediakan fitur **pengurutan listing sewa properti berdasarkan harga (`price`) dari yang termurah lebih dulu**. Pengguna dapat memilih algoritma (Merge Sort atau Insertion Sort), ukuran data, dan skenario uji, lalu melihat daftar hasil terurut, waktu eksekusi (`ms`), jumlah perbandingan, serta grafik perbandingan benchmark.

**Dataset:** Kaggle [New York City Airbnb Open Data](https://www.kaggle.com/datasets/dgomonov/new-york-city-airbnb-open-data) (`AB_NYC_2019.csv`, oleh Dgomonov). File diletakkan di `src/data/AB_NYC_2019.csv`.

### Preprocessing

Dilakukan di `src/java/airbnb/data/DataLoader.java` (`loadCleanDataset()`):

1. Hanya kolom yang dipakai yang diambil: `id`, `name`, `neighbourhood_group`, `neighbourhood`, `room_type`, `price`.
2. Parser CSV mendukung format RFC-4180 (tanda kutip ganda dan koma di dalam string).
3. Baris dengan `id` atau `price` yang tidak valid maupun `price <= 0` dibuang.
4. Baris dengan kolom teks kosong dibuang.

Hasil: **48.868 listing valid** yang dimuat satu kali secara asinkron saat aplikasi dibuka.

### Skenario Uji

Dibuat oleh `DataLoader.prepareDataset()` dari sampel acak (`seed = 42L`) sebanyak `size` data. Jika `size` lebih besar dari jumlah data asli, dipakai bootstrap (sampling dengan pengembalian).

| Skenario  | Susunan data input                                                           |
|-----------|------------------------------------------------------------------------------|
| `best`    | Hampir terurut: 95% data pertama sudah ascending, 5% data baru acak di akhir |
| `average` | Urutan acak                                                                  |
| `worst`   | Terurut terbalik (descending)                                                |

Pengurutan awal untuk menyiapkan skenario berada di luar timer dan bukan bagian dari algoritma yang diukur.

## 3. Deskripsi Algoritma & Relevansi

### Struktur Proyek

```text
SE-49-01_AirbnbPriceSort/
├── screenshots/                     # Screenshot aplikasi & grafik
└── src/
    ├── data/
    │   └── AB_NYC_2019.csv          # Dataset Kaggle NYC Airbnb
    └── java/airbnb/
        ├── Main.java                # Entry point aplikasi Java Swing
        ├── model/
        │   └── Listing.java         # Record model data listing
        ├── data/
        │   └── DataLoader.java      # Loader CSV & generator skenario uji
        ├── strategy/
        │   ├── SortStrategy.java    # Interface Strategy Pattern
        │   ├── SortContext.java     # Eksekutor & timer System.nanoTime()
        │   ├── SortResult.java      # Record hasil sort & metrik
        │   ├── MergeSortStrategy.java
        │   └── InsertionSortStrategy.java
        ├── benchmark/
        │   └── BenchmarkRunner.java # Runner benchmark + ekspor JSON
        └── ui/
            ├── MainFrame.java       # GUI utama (Tab Sort & Tab Benchmark)
            └── ChartPanel.java      # Panel grafik perbandingan running time
```

### Arsitektur Strategy Pattern

```text
SortStrategy (interface)       SortContext
  - getName()                    - execute(data) -> SortResult
  - sort(data) -> SortOutcome    - setStrategy(strategy)
       ^             ^
       |             |
MergeSortStrategy  InsertionSortStrategy
```

- `SortStrategy` adalah kontrak bersama untuk seluruh algoritma pengurutan.
- `SortContext.execute()` menyalin list di luar timer (`new ArrayList<>(data)`), lalu mengukur **hanya** pemanggilan `strategy.sort(copy)` menggunakan `System.nanoTime()` agar perbandingan adil.
- Kedua algoritma ditulis manual tanpa `Collections.sort()` atau `List.sort()`.

### Merge Sort (Rekursif, Divide & Conquer)

Implementasi: `src/java/airbnb/strategy/MergeSortStrategy.java`.

1. **Divide:** list dibagi dua di titik tengah (`mid = n / 2`).
2. **Conquer:** kedua bagian diurutkan secara rekursif (`mergeSort`) hingga mencapai basis `n <= 1`.
3. **Combine:** dua bagian terurut digabung (`merge`) dengan kondisi `left.get(i).price() <= right.get(j).price()` agar stabil (elemen kiri tetap di depan bila harganya sama).

**Relevansi:** data listing bisa berukuran puluhan ribu baris dan sering datang acak atau terbalik. Merge Sort menjamin waktu `Θ(n log n)` di semua skenario sehingga tetap cepat dan stabil hingga `n = 50.000`, dengan trade-off ruang tambahan `O(n)`.

### Insertion Sort (Iteratif)

Implementasi: `src/java/airbnb/strategy/InsertionSortStrategy.java`.

- Menyisipkan tiap elemen `current` ke posisi yang tepat pada bagian kiri yang sudah terurut dengan menggeser elemen yang lebih besar (`price > current.price`) ke kanan.
- Berjalan *in-place* (`O(1)` memori tambahan) dan stabil karena tidak menggeser elemen yang harganya sama.

## 4. Cara Menjalankan Aplikasi

Prasyarat: **Java Development Kit (JDK) 17** atau lebih baru (tidak memerlukan library eksternal / Maven / Gradle).

### 1. Clone repositori

```bash
git clone <URL-REPO>
cd SE-49-01_AirbnbPriceSort
```

Pastikan file `AB_NYC_2019.csv` tersedia di `src/data/AB_NYC_2019.csv`.

### 2. Kompilasi kode Java

**Windows PowerShell:**

```powershell
$files = Get-ChildItem -Recurse -Path src\java -Filter *.java | ForEach-Object { $_.FullName }
javac -encoding UTF-8 -d out $files
```

**macOS / Linux / Git Bash:**

```bash
mkdir -p out
javac -encoding UTF-8 -d out $(find src/java -name "*.java")
```

### 3. Jalankan aplikasi

```bash
java -cp out airbnb.Main
```

Aplikasi desktop Java Swing akan terbuka dengan dua tab:
- **Pengurutan Harga:** memilih algoritma, ukuran data (`100`–`50.000`), skenario (`best`, `average`, `worst`), dan limit tampilan tabel.
- **Benchmark & Grafik:** menjalankan benchmark pada `n = [100, 250, 500, 750, 1000, 2500, 5000]` dengan 2× JVM JIT warm-up, 5× pengulangan untuk `n <= 1000`, dan 3× untuk `n > 1000`, menampilkan grafik perbandingan langsung, serta menyediakan tombol **Ekspor JSON**.

## 5. Screenshot Aplikasi

[TODO: Lengkapi setelah mengambil screenshot tampilan Java Swing (Tab Pengurutan Harga & Tab Benchmark) ke folder `screenshots/`.]

## 6. Grafik Perbandingan Running Time

[TODO: Lengkapi dengan screenshot grafik dari Tab Benchmark & Grafik di aplikasi Java Swing ke folder `screenshots/`.]

## 7. Tabel Rangkuman Kelas Kompleksitas Teoretis

| Aspek            | Insertion Sort | Merge Sort                      |
|------------------|----------------|---------------------------------|
| Best Case        | `O(n)`         | `O(n log n)`                    |
| Average Case     | `O(n²)`        | `O(n log n)`                    |
| Worst Case       | `O(n²)`        | `O(n log n)`                    |
| Space Complexity | `O(1)`         | `O(n)`                          |
| Stability        | Stabil         | Stabil (dengan `<=` saat merge) |

Catatan: Best case Insertion Sort terjadi pada data yang sudah terurut (`O(n)`). Merge Sort memiliki kompleksitas waktu ketat `Θ(n log n)` pada semua skenario.

## 8. Analisis Perbandingan Empiris vs Teori

[TODO: Lengkapi berdasarkan hasil benchmark aktual dari aplikasi Java Swing.]

## 9. Mini ADR (Architecture Decision Record)

[TODO: Hazlan]

## 10. Referensi

1. Dgomonov. *New York City Airbnb Open Data* (`AB_NYC_2019.csv`). Kaggle. https://www.kaggle.com/datasets/dgomonov/new-york-city-airbnb-open-data
2. Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. *Introduction to Algorithms* (CLRS), 4th ed. MIT Press, 2022. Bab 2 (Insertion Sort, Merge Sort) dan Bab 4 (Divide-and-Conquer).
3. Oracle Java Documentation, `System.nanoTime()` & Java Swing (`javax.swing`). https://docs.oracle.com/en/java/javase/17/docs/api/
