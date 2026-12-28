const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_CSV_PATH = path.resolve(__dirname, "..", "..", "data", "AB_NYC_2019.csv");

/**
 * Parser CSV RFC-4180 (mendukung tanda kutip ganda, koma, dan newline dalam field).
 */
function parseCsvRecords(content) {
  const records = [];
  let fields = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else if (ch === "\r") {
      if (content[i + 1] === "\n") i++;
      fields.push(current);
      records.push(fields);
      fields = [];
      current = "";
    } else if (ch === "\n") {
      fields.push(current);
      records.push(fields);
      fields = [];
      current = "";
    } else {
      current += ch;
    }
  }

  if (current.length > 0 || fields.length > 0) {
    fields.push(current);
    records.push(fields);
  }
  return records;
}

/**
 * SRP & ISP: Repository khusus memuat, membersihkan, dan menyediakan ringkasan dataset CSV.
 */
class CsvListingRepository {
  constructor(csvPath = DEFAULT_CSV_PATH) {
    this._csvPath = csvPath;
    this._listings = this._loadCleanDataset();
    this._summary = this._buildSummary(this._listings);
  }

  getAll() {
    return this._listings;
  }

  getSummary() {
    return this._summary;
  }

  _loadCleanDataset() {
    const raw = fs.readFileSync(this._csvPath, "utf-8");
    const records = parseCsvRecords(raw);
    if (records.length === 0) return [];

    const header = records[0].map((h) => h.trim());
    const idx = {
      id: header.indexOf("id"),
      name: header.indexOf("name"),
      neighbourhood_group: header.indexOf("neighbourhood_group"),
      neighbourhood: header.indexOf("neighbourhood"),
      room_type: header.indexOf("room_type"),
      price: header.indexOf("price"),
    };

    for (const [col, pos] of Object.entries(idx)) {
      if (pos === -1) throw new Error(`Kolom CSV tidak ditemukan: ${col}`);
    }

    const rows = [];
    const minCols = Math.max(...Object.values(idx)) + 1;

    for (let r = 1; r < records.length; r++) {
      const f = records[r];
      if (f.length < minCols) continue;

      const id = Number.parseInt(f[idx.id].trim(), 10);
      const price = Math.trunc(Number.parseFloat(f[idx.price].trim()));
      if (!Number.isFinite(id) || !Number.isFinite(price) || price <= 0) continue;

      const name = f[idx.name].trim();
      const neighbourhood_group = f[idx.neighbourhood_group].trim();
      const neighbourhood = f[idx.neighbourhood].trim();
      const room_type = f[idx.room_type].trim();

      if (!name || !neighbourhood_group || !neighbourhood || !room_type) continue;

      rows.push({ id, name, neighbourhood_group, neighbourhood, room_type, price });
    }
    return rows;
  }

  _buildSummary(listings) {
    const boroughMap = new Map();
    const roomTypeMap = new Map();
    let minPrice = listings.length ? Infinity : 0;
    let maxPrice = 0;

    for (const item of listings) {
      boroughMap.set(item.neighbourhood_group, (boroughMap.get(item.neighbourhood_group) || 0) + 1);
      roomTypeMap.set(item.room_type, (roomTypeMap.get(item.room_type) || 0) + 1);
      if (item.price < minPrice) minPrice = item.price;
      if (item.price > maxPrice) maxPrice = item.price;
    }

    const toSortedList = (map) =>
      Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));

    return {
      total_listings: listings.length,
      min_price: minPrice,
      max_price: maxPrice,
      boroughs: toSortedList(boroughMap),
      room_types: toSortedList(roomTypeMap),
    };
  }
}

module.exports = { CsvListingRepository, DEFAULT_CSV_PATH };
