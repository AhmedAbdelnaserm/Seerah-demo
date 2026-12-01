// Run: node --test tests/   (no dependencies). Tests use cases against the real JSON through the real data layer.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { buildContainer } from '../src/core/di.js'; import { normalizeArabic } from '../src/domain/usecases/index.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (url) => { const p = path.join(root, url.replace(/^.*?(data|assets)\//, '$1/')); return fs.existsSync(p) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) } : { ok: false, status: 404 }; };
const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const di = () => buildContainer({ base: 'file:///x/', storage: mem() });

test('ghazawat: 28 items, every one has source + unverified grade', async () => {
  const l = await di().getGhazawat.execute(); assert.equal(l.length, 28);
  for (const g of l) { assert.ok(g.source.url.startsWith('https://')); assert.equal(g.grade.level, 'unverified'); }
});
test('ghazawat filter by year', async () => { const l = await di().getGhazawat.execute({ year: 5 }); assert.ok(l.length >= 3 && l.every((g) => g.yearHijri === 5)); });
test('companions: 12 items, stands carry sahih grade + verify link (verbatim check is tools/verify_content.py)', async () => {
  const l = await di().getCompanions.execute(); assert.equal(l.length, 12);
  for (const c of l) { const s = c.primaryStand; assert.equal(s.grade.level, 'sahih'); assert.ok(s.source.verifyUrl.includes(String(s.source.number))); assert.ok(s.text.length > 20); }
  assert.equal((await di().getCompanions.execute({ tenOnly: true })).length, 10);
});
test('search finds by name, diacritics-insensitive', async () => {
  const r = await di().searchContent.execute('أبو عبيده'); assert.ok(r.some((h) => h.kind === 'companion')); assert.equal(normalizeArabic('بَدْرٍ'), 'بدر');
  assert.ok((await di().searchContent.execute('بدر')).some((h) => h.kind === 'ghazwa'));
  assert.deepEqual(await di().searchContent.execute('ب'), []);
});
test('bookmarks toggle and persist; progress saved', async () => {
  const d = di(); assert.equal(await d.toggleBookmark.execute({ kind: 'ghazwa', id: 'gz-05', title: 'بدر' }), true);
  assert.equal((await d.listBookmarks.execute()).length, 1); assert.equal(await d.isBookmarked.execute('ghazwa', 'gz-05'), true);
  assert.equal(await d.toggleBookmark.execute({ kind: 'ghazwa', id: 'gz-05', title: 'بدر' }), false); assert.equal((await d.listBookmarks.execute()).length, 0);
  await d.saveProgress.execute({ kind: 'story', id: 'hijra', title: 'x', positionSec: 12.5 }); assert.equal((await d.getProgress.execute()).positionSec, 12.5);
});
test('settings update', async () => { const d = di(); const s = await d.updateSettings.execute({ theme: 'light', fontScale: 1.15 }); assert.equal(s.theme, 'light'); assert.equal((await d.getSettings.execute()).fontScale, 1.15); });
test('quiz: correct answers match data, options unique', async () => {
  const d = di(); const gz = await d.getGhazawat.execute(); let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const qs = await d.generateQuiz.execute({ count: 12, rng }); assert.equal(qs.length, 12);
  for (const q of qs) { assert.equal(new Set(q.options).size, q.options.length); const g = gz.find((x) => `q-${x.id}` === q.id); if (g) assert.equal(q.options[q.answerIndex], `${g.yearHijri} هـ`); }
});
test('today moment is deterministic per date', async () => { const d = di(); const a = await d.getTodayMoment.execute(new Date(2026, 11, 1)), b = await d.getTodayMoment.execute(new Date(2026, 11, 1)); assert.equal(a.companion.id, b.companion.id); });
test('audio track word lookup', async () => { const t = await di().getAudioTrack.execute('hijra'); assert.ok(t.words.length > 100); assert.equal(t.wordIndexAt(0.0), -1); assert.equal(t.wordIndexAt(1e6), t.words.length - 1); });
test('timeline sorted ascending', async () => { const tl = await di().getTimeline.execute(); assert.deepEqual(tl.map((x) => x.year), [...tl.map((x) => x.year)].sort((a, b) => a - b)); });
test('layers: domain imports nothing from data/presentation', () => {
  for (const f of ['entities', 'repositories', 'usecases']) { const s = fs.readFileSync(path.join(root, `src/domain/${f}/index.js`), 'utf8'); assert.ok(!/from '\.\.\/\.\.\/(data|presentation)/.test(s)); assert.ok(!/document\.|window\.|localStorage/.test(s)); } });
