// Use cases: one class per application action. Depend only on repository contracts.
import { Bookmark, ReadingProgress, QuizQuestion, SearchHit, Settings } from '../entities/index.js';

export const normalizeArabic = (s = '') =>
  String(s).replace(/[\u064B-\u0652\u0670\u0640\u200f]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase().trim();

export class GetGhazawat { constructor(c) { this.c = c; } async execute({ year = null, kind = null } = {}) {
  let l = await this.c.getGhazawat();
  if (year != null) l = l.filter((g) => g.yearHijri === year);
  if (kind) l = l.filter((g) => g.kind === kind);
  return l; } }
export class GetSaraya { constructor(c) { this.c = c; } execute() { return this.c.getSaraya(); } }
export class GetCaliphs { constructor(c) { this.c = c; } execute() { return this.c.getCaliphs(); } }
export class GetCompanions { constructor(c) { this.c = c; } async execute({ tenOnly = false } = {}) {
  const l = await this.c.getCompanions(); return tenOnly ? l.filter((x) => x.tenPromised) : l; } }
export class GetCompanion { constructor(c) { this.c = c; } async execute(id) { return (await this.c.getCompanions()).find((x) => x.id === id) ?? null; } }
export class GetSeerahChapters { constructor(c) { this.c = c; } execute() { return this.c.getSeerahChapters(); } }
export class GetStories { constructor(c) { this.c = c; } execute() { return this.c.getStories(); } }
export class GetStory { constructor(c) { this.c = c; } async execute(id) { return (await this.c.getStories()).find((s) => s.id === id) ?? null; } }
export class GetNarrative { constructor(c) { this.c = c; } execute() { return this.c.getNarrative(); } }
export class GetVideos { constructor(c) { this.c = c; } execute() { return this.c.getVideos(); } }
export class GetSources { constructor(c) { this.c = c; } execute() { return this.c.getSources(); } }
export class GetHijraRoute { constructor(c) { this.c = c; } execute() { return this.c.getHijraRoute(); } }
export class GetAudioTrack { constructor(c) { this.c = c; } execute(id) { return this.c.getAudioTrack(id); } }

/** Timeline groups every dated item by Hijri year. Years come from the data, never guessed. */
export class GetTimeline { constructor(c) { this.c = c; } async execute() {
  const gz = await this.c.getGhazawat(); const by = new Map();
  for (const g of gz) if (g.yearHijri != null) { if (!by.has(g.yearHijri)) by.set(g.yearHijri, []); by.get(g.yearHijri).push({ kind: 'ghazwa', id: g.id, title: g.name, place: g.place }); }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([year, items]) => ({ year, items })); } }

/** Deterministic "today's moment": rotates through sourced companion stands by day number. */
export class GetTodayMoment { constructor(c) { this.c = c; } async execute(date = new Date()) {
  const comps = (await this.c.getCompanions()).filter((x) => x.primaryStand);
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const comp = comps[((day % comps.length) + comps.length) % comps.length];
  return { companion: comp, stand: comp.primaryStand }; } }

export class SearchContent {
  constructor(c) { this.c = c; }
  async execute(query, limit = 40) {
    const q = normalizeArabic(query); if (q.length < 2) return [];
    const [gz, sr, cal, comp, ch, nar] = await Promise.all([this.c.getGhazawat(), this.c.getSaraya(), this.c.getCaliphs(), this.c.getCompanions(), this.c.getSeerahChapters(), this.c.getNarrative()]);
    const hits = []; const snip = (t) => { const n = normalizeArabic(t); const i = n.indexOf(q); return i < 0 ? '' : String(t).replace(/\s+/g, ' ').slice(Math.max(0, i - 20), i + 90); };
    const test = (...f) => f.some((x) => x && normalizeArabic(x).includes(q));
    for (const g of gz) if (test(g.name, g.place, g.outcome, g.background)) hits.push(new SearchHit({ kind: 'ghazwa', id: g.id, title: g.name, snippet: snip(g.outcome) || g.place, route: `#/ghazawat/${g.id}` }));
    for (const s of sr) if (test(s.name, s.leader)) hits.push(new SearchHit({ kind: 'saraya', id: s.id, title: s.name, snippet: s.leader ?? '', route: '#/saraya' }));
    for (const c of cal) if (test(c.name)) hits.push(new SearchHit({ kind: 'caliph', id: c.id, title: c.name, snippet: c.caliphate, route: '#/caliphs' }));
    for (const p of comp) {
      if (test(p.name, ...p.stands.map((s) => s.title), ...p.stands.map((s) => s.text), ...p.stands.map((s) => s.tag))) {
        const st = p.stands.find((s) => test(s.title, s.text, s.tag)) ?? p.stands[0];
        hits.push(new SearchHit({ kind: 'companion', id: p.id, title: p.name, snippet: snip(st.text) || st.title, route: `#/companions/${p.id}` }));
      }
    }
    for (const n of nar) if (test(n.title, ...n.paras)) hits.push(new SearchHit({ kind: 'chapter', id: n.id, title: n.title, snippet: snip(n.paras.find((x) => test(x)) ?? ''), route: `#/seerah/${n.id}` }));
    for (const chp of ch) for (const e of chp.events) if (test(e.title, ...e.paras)) {
      const para = e.paras.find((x) => test(x)) ?? ''; hits.push(new SearchHit({ kind: 'seerah', id: e.id, title: e.title, snippet: snip(para), route: `#/seerah/${chp.id}/${e.id}` })); }
    return hits.slice(0, limit);
  }
}

export class ListBookmarks { constructor(u) { this.u = u; } execute() { return this.u.getBookmarks(); } }
export class ToggleBookmark { constructor(u) { this.u = u; } async execute({ kind, id, title }) {
  const l = await this.u.getBookmarks(); const i = l.findIndex((b) => b.kind === kind && b.id === id);
  let next, on; if (i >= 0) { next = l.filter((_, k) => k !== i); on = false; } else { next = [...l, new Bookmark({ kind, id, title, at: Date.now() })]; on = true; }
  await this.u.saveBookmarks(next); return on; } }
export class IsBookmarked { constructor(u) { this.u = u; } async execute(kind, id) { return (await this.u.getBookmarks()).some((b) => b.kind === kind && b.id === id); } }
export class SaveReadingProgress { constructor(u) { this.u = u; } execute(p) { return this.u.saveProgress(new ReadingProgress({ ...p, at: Date.now() })); } }
export class GetReadingProgress { constructor(u) { this.u = u; } execute() { return this.u.getProgress(); } }
export class GetSettings { constructor(u) { this.u = u; } execute() { return this.u.getSettings(); } }
export class UpdateSettings { constructor(u) { this.u = u; } async execute(patch) { const cur = await this.u.getSettings(); const next = new Settings({ ...cur, ...patch }); await this.u.saveSettings(next); return next; } }

/** Quiz built only from the sourced data (years of ghazawat, order of caliphs). rng injectable for tests. */
export class GenerateQuiz {
  constructor(c) { this.c = c; }
  async execute({ count = 8, rng = Math.random } = {}) {
    const [gz, cal] = await Promise.all([this.c.getGhazawat(), this.c.getCaliphs()]);
    const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
    const qs = [];
    const dated = gz.filter((g) => g.yearHijri != null && g.kind === 'غزوة');
    for (const g of shuffle(dated)) {
      const years = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((y) => y !== g.yearHijri)).slice(0, 3);
      const options = shuffle([g.yearHijri, ...years]);
      qs.push(new QuizQuestion({ id: `q-${g.id}`, prompt: `في أي سنة هجرية كانت ${g.name}؟`, options: options.map((y) => `${y} هـ`), answerIndex: options.indexOf(g.yearHijri), source: g.source }));
    }
    for (const c of cal) {
      const names = cal.map((x) => x.name); const options = shuffle(names);
      qs.push(new QuizQuestion({ id: `q-${c.id}`, prompt: `من هو الخليفة الراشد رقم ${c.order} (بالترتيب)؟`, options, answerIndex: options.indexOf(c.name), source: c.source }));
    }
    return shuffle(qs).slice(0, count);
  }
}
