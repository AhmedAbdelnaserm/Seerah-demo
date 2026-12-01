// Data source: tiny key/value store over localStorage (or any Storage-like object, e.g. in tests).
export class LocalStorageDataSource {
  constructor(storage = globalThis.localStorage, prefix = 'seerah.') { this.s = storage; this.p = prefix; }
  read(key, fallback) { try { const v = this.s.getItem(this.p + key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } }
  write(key, value) { try { this.s.setItem(this.p + key, JSON.stringify(value)); return true; } catch { return false; } }
}
