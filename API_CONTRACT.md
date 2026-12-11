# API Contract

Base URL (lokal): `http://127.0.0.1:8000`

## `GET /api/sort`

Mengurutkan listing berdasarkan `price` ascending dengan algoritma terpilih, lalu mengembalikan waktu eksekusi, jumlah perbandingan, dan `limit` data teratas.

### Query Parameters

| Nama        | Tipe   | Wajib | Default | Keterangan                                       |
|-------------|--------|-------|---------|--------------------------------------------------|
| `algorithm` | string | ya    | -       | `insertion` atau `merge`                         |
| `size`      | int    | ya    | -       | Jumlah data yang diuji (> 0; boleh > jumlah data asli, memakai bootstrap) |
| `scenario`  | string | ya    | -       | `best`, `average`, atau `worst`                  |
| `limit`     | int    | tidak | `50`    | Jumlah baris hasil terurut yang dikembalikan     |

### Contoh Request

```
GET /api/sort?algorithm=merge&size=1000&scenario=average&limit=3
```

### Contoh Response `200 OK`

```json
{
  "algorithm": "merge",
  "scenario": "average",
  "size": 1000,
  "execution_time_ms": 3.2541,
  "comparisons": 8700,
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

Catatan: `sorted_data` hanya berisi `limit` elemen pertama dari hasil urut penuh. `execution_time_ms` hanya mengukur proses sort (bukan baca CSV / copy array). Nilai di atas hanyalah contoh dummy.

### Error Response

`422 Unprocessable Entity` untuk parameter tidak valid:

```json
{
  "detail": "algorithm harus 'insertion' atau 'merge'"
}
```

### Catatan untuk Frontend

- Waktu `insertion` pada `size` besar (mis. 50.000+) dapat sangat lama; tampilkan indikator loading.
- Ukuran uji yang disarankan: 100, 500, 1000, 5000, 10000, 50000.
