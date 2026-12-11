import csv
import random
from pathlib import Path

CSV_PATH = Path(__file__).resolve().parent.parent / "data" / "AB_NYC_2019.csv"

FIELDS = ["id", "name", "neighbourhood_group", "neighbourhood", "room_type", "price"]


def load_clean_dataset() -> list[dict]:
    """Baca AB_NYC_2019.csv, buang baris rusak/kosong dan price <= 0."""
    rows: list[dict] = []
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        for raw in csv.DictReader(f):
            try:
                price = int(float(raw["price"]))
                row_id = int(raw["id"])
            except (KeyError, TypeError, ValueError):
                continue
            if price <= 0:
                continue
            record = {
                "id": row_id,
                "name": (raw.get("name") or "").strip(),
                "neighbourhood_group": (raw.get("neighbourhood_group") or "").strip(),
                "neighbourhood": (raw.get("neighbourhood") or "").strip(),
                "room_type": (raw.get("room_type") or "").strip(),
                "price": price,
            }
            if not all(record[k] != "" for k in FIELDS if k != "price"):
                continue
            rows.append(record)
    return rows


def prepare_dataset(all_data: list[dict], size: int, scenario: str, seed: int = 42) -> list[dict]:
    """Siapkan data uji berukuran `size` untuk skenario best/average/worst.

    CATATAN: pemakaian `sorted()` di fungsi ini HANYA untuk menyiapkan
    skenario data uji (urutan awal input). Ini BUKAN bagian dari algoritma
    yang diukur dan tidak berada di dalam timer.
    """
    rng = random.Random(seed)

    if size <= len(all_data):
        sample = rng.sample(all_data, size)
    else:
        # Bootstrap: duplikasi acak dengan pengembalian
        sample = rng.choices(all_data, k=size)

    if scenario == "average":
        return sample

    if scenario == "worst":
        # Terurut terbalik (descending)
        return sorted(sample, key=lambda r: r["price"], reverse=True)

    if scenario == "best":
        # Hampir terurut: 95% ascending + 5% acak di akhir
        # (simulasi listing baru yang ditambahkan secara incremental).
        split = int(size * 0.95)
        ordered = sorted(sample[:split], key=lambda r: r["price"])
        return ordered + sample[split:]

    raise ValueError(f"Skenario tidak dikenal: {scenario}")
