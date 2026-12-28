/**
 * OCP (Open/Closed Principle): Registry untuk mendaftarkan dan mengambil SortStrategy.
 * Menambah algoritma baru cukup memanggil register(new StrategyBaru()) tanpa mengubah service/controller.
 */
class StrategyRegistry {
  constructor(initialStrategies = []) {
    this._strategies = new Map();
    for (const strategy of initialStrategies) {
      this.register(strategy);
    }
  }

  register(strategy) {
    if (!strategy || typeof strategy.name !== "string" || typeof strategy.sort !== "function") {
      throw new Error("Objek yang didaftarkan harus mematuhi kontrak SortStrategy.");
    }
    this._strategies.set(strategy.name.toLowerCase(), strategy);
    return this;
  }

  has(name) {
    return this._strategies.has(String(name || "").toLowerCase());
  }

  get(name) {
    const key = String(name || "").toLowerCase();
    const strategy = this._strategies.get(key);
    if (!strategy) {
      throw new Error(`Algoritma '${name}' tidak terdaftar.`);
    }
    return strategy;
  }

  list() {
    return Array.from(this._strategies.values());
  }

  names() {
    return Array.from(this._strategies.keys());
  }
}

module.exports = { StrategyRegistry };
