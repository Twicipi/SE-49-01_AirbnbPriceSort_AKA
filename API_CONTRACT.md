# API Contract

Base URL (lokal): `http://127.0.0.1:8000`

Dokumentasi interaktif (Swagger UI): `http://127.0.0.1:8000/docs`

CORS: semua origin diizinkan (`*`).

Dataset bersih (`AB_NYC_2019.csv`, 48.868 listing valid) dimuat **sekali** saat server startup.

## `GET /api/sort`

Menyiapkan data uji sesuai `scenario` dan `size`, mengurutkan berdasarkan `price` ascending dengan algoritma terpilih, lalu mengembalikan waktu eksekusi, jumlah perbandingan, dan `limit` data teratas.

### Query Parameters

| Nama        | Tipe   | Wajib | Default     | Validasi                                                                 |
|-------------|--------|-------|-------------|--------------------------------------------------------------------------|
| `algorithm` | string | ya    | -           | `merge` atau `insertion`. Selain itu: HTTP 400                           |
| `size`      | int    | tidak | `1000`      | 10 sampai 50000. Jika lebih besar dari jumlah data asli, dipakai bootstrap (sampling dengan pengembalian) |
| `scenario`  | string | tidak | `average`   | `best`, `average`, atau `worst`. Selain itu: HTTP 400                    |
| `limit`     | int    | tidak | `50`        | 1 sampai 500                                                             |

Skenario data uji:
- `best`: 95% data pertama terurut ascending, 5% sisanya acak di akhir.
- `average`: urutan acak.
- `worst`: terurut terbalik (descending).

### Contoh Request

```
GET /api/sort?algorithm=merge&size=1000&scenario=average&limit=3
```

### Response `200 OK`

```json
{
  "algorithm": "merge",
  "scenario": "average",
  "size": 1000,
  "execution_time_ms": 3.2541,
  "comparisons": 8691,
  "limit": 3,
  "sorted_data": [
    {
      "id": 2539,
      "name": "Clean & quiet apt home by the park",
      "neighbourhood_group": "Brooklyn",
      "neighbourhood": "Kensington",
      "room_type": "Private room",
      "price": 10
    },
    {
      "id": 5121,
      "name": "BlissArtsSpace!",
      "neighbourhood_group": "Brooklyn",
      "neighbourhood": "Bedford-Stuyvesant",
      "room_type": "Private room",
      "price": 14
    },
    {
      "id": 7322,
      "name": "Chillin' in Harlem",
      "neighbourhood_group": "Manhattan",
      "neighbourhood": "Harlem",
      "room_type": "Entire home/apt",
      "price": 20
    }
  ]
}
```

| Field               | Tipe   | Keterangan                                                                 |
|---------------------|--------|----------------------------------------------------------------------------|
| `algorithm`         | string | `merge` atau `insertion`                                                   |
| `scenario`          | string | Skenario yang dipakai                                                      |
| `size`              | int    | Jumlah data yang diurutkan                                                 |
| `execution_time_ms` | float  | Waktu proses sort saja (`time.perf_counter()`), tanpa baca CSV / copy array |
| `comparisons`       | int    | Jumlah perbandingan antar elemen                                           |
| `limit`             | int    | Jumlah baris pada `sorted_data`                                            |
| `sorted_data`       | array  | `limit` elemen pertama dari hasil urut penuh. Field tiap objek: `id` (int), `name`, `neighbourhood_group`, `neighbourhood`, `room_type` (string), `price` (int) |

Catatan: nilai pada contoh hanyalah ilustrasi. Jika `limit` lebih besar dari `size`, `sorted_data` berisi `size` elemen.

### Error Response

Semua error berbentuk `{"detail": ...}`.

| Status | Kondisi                                                       | Contoh `detail`                                          |
|--------|---------------------------------------------------------------|----------------------------------------------------------|
| 400    | `algorithm` tidak valid                                       | `"algorithm harus 'insertion' atau 'merge'"`             |
| 400    | `scenario` tidak valid                                        | `"scenario harus 'best', 'average', atau 'worst'"`       |
| 422    | `algorithm` tidak dikirim, atau `size` / `limit` di luar rentang atau bukan integer (validasi bawaan FastAPI) | Array objek error FastAPI (`loc`, `msg`, `type`) |
| 501    | Algoritma terdaftar tetapi belum diimplementasikan            | `"InsertionSortStrategy.sort belum diimplementasikan"`   |

## `GET /api/health`

Cek status server dan jumlah listing bersih yang ter-load.

### Response `200 OK`

```json
{
  "status": "ok",
  "total_listings": 48868
}
```

## `GET /api/benchmark-summary`

Mengembalikan isi `src/backend/benchmark_results.json` apa adanya (dihasilkan oleh `python -m src.backend.benchmark`).

### Response `200 OK`

```json
{
  "sizes": [100, 250, 500, 750, 1000, 2500, 5000],
  "scenarios": ["best", "average", "worst"],
  "repeats_small": 5,
  "repeats_large": 3,
  "small_limit": 1000,
  "warmup_runs": 1,
  "results": [
    {
      "algorithm": "merge",
      "scenario": "best",
      "size": 100,
      "repeats": 5,
      "warmup_runs": 1,
      "avg_execution_time_ms": 0.1672,
      "runs_ms": [0.17, 0.16, 0.17, 0.17, 0.16],
      "comparisons": 337
    }
  ]
}
```

Catatan: `results` hanya memuat algoritma yang lolos validasi saat benchmark dijalankan. `repeats` adalah `repeats_small` untuk `size <= small_limit`, selain itu `repeats_large`. Nilai di atas hanya contoh.

### Error Response

| Status | Kondisi                                  | `detail`                                                                          |
|--------|------------------------------------------|-----------------------------------------------------------------------------------|
| 404    | `benchmark_results.json` belum ada       | `"benchmark_results.json belum ada. Jalankan: python -m src.backend.benchmark"`   |

## Frontend Statis (`/`)

Jika `src/frontend/index.html` ada saat server dijalankan, folder `src/frontend` dilayani di `/` (route `/api/*` tetap diprioritaskan). Jika belum ada, server tetap berjalan normal tanpa route `/`. Restart server setelah menambahkan `index.html`.

## Catatan untuk Frontend

- Waktu `insertion` pada `size` besar (mis. 50.000) dapat sangat lama; tampilkan indikator loading.
- Ukuran uji yang disarankan: 100, 500, 1000, 5000, 10000, 50000.
- Jika frontend dilayani dari server yang sama, gunakan path relatif (mis. `fetch("/api/sort?...")`).

