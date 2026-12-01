// Data source: reads static JSON/audio files shipped with the app (works offline via the service worker).
export class JsonContentDataSource {
  constructor(baseUrl = './', fetchFn = (...a) => globalThis.fetch(...a)) { this.base = baseUrl; this.fetch = fetchFn; this.cache = new Map(); }
  async json(path) {
    if (!this.cache.has(path)) {
      this.cache.set(path, this.fetch(this.base + path).then((r) => { if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`); return r.json(); })
        .catch((e) => { this.cache.delete(path); throw e; }));
    }
    return this.cache.get(path);
  }
  audioUrl(id) { return `${this.base}assets/audio/${id}.mp3`; }
}
