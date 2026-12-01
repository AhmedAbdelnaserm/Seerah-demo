// Real-browser test: node tests/e2e/e2e.mjs  (needs puppeteer-core + Chrome; set CHROME and PUPPETEER_PATH)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const require = createRequire(process.env.PUPPETEER_PATH || '/tmp/pt/'); const puppeteer = require('puppeteer-core');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'); const OUT = process.env.SHOTS || '/tmp/shots';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const st = fs.statSync(f); const range = q.headers.range; const h = { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  if (range) { const [a, b] = range.replace('bytes=', '').split('-'); const s = +a, e = b ? +b : st.size - 1; r.writeHead(206, { ...h, 'Content-Range': `bytes ${s}-${e}/${st.size}`, 'Content-Length': e - s + 1 }); fs.createReadStream(f, { start: s, end: e }).pipe(r); }
  else { r.writeHead(200, { ...h, 'Content-Length': st.size }); fs.createReadStream(f).pipe(r); } }).listen(0);
const port = server.address().port; const BASE = `http://localhost:${port}/`;
const results = []; const ok = (name, cond, extra = '') => { results.push({ name, pass: !!cond, extra }); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-gpu'] });
async function run(label, vp) {
  const ctxb = await browser.createBrowserContext(); const page = await ctxb.newPage(); await page.setViewport(vp);
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('requestfailed', (r) => { const u = r.url(); if (u.endsWith('.mp4')) return; errs.push('reqfail ' + u + ' ' + (r.failure()?.errorText || '')); });
  const go = async (hash) => { await page.goto(BASE + (hash ? '#' + hash : ''), { waitUntil: 'networkidle0' }); if (hash) { await page.evaluate((h) => { location.hash = h; }, hash); } await sleep(350); };
  const shot = (n) => page.screenshot({ path: `${OUT}/${label}-${n}.png` });
  await go(''); ok(`[${label}] home renders`, await page.$('.grid .tile')); await shot('home');
  const routes = ['/seerah', '/seerah/hijra', '/seerah/hijra/hj-13', '/seerah/n-01', '/seerah/n-16', '/seerah/n-29', '/seerah/birth', '/seerah/mission/mi-01', '/seerah/meccan/me-05', '/seerah/meccan/me-09', '/ghazawat', '/ghazawat/gz-05', '/saraya', '/caliphs', '/companions', '/companions/abu-ubayda', '/ten', '/timeline', '/quiz', '/sources', '/settings', '/bookmarks', '/search', '/story', '/videos', '/videos/v-hijra'];
  for (const r of routes) { await go(r); const err = await page.evaluate(() => window.__seerahError); const n = await page.evaluate(() => document.querySelector('#view').innerText.length); ok(`[${label}] route ${r}`, !err && n > 2, err ?? ''); if (['/ghazawat/gz-05', '/companions/abu-ubayda', '/ghazawat', '/story', '/caliphs', '/timeline', '/saraya'].includes(r)) await shot(r.slice(1).replace(/\//g, '_')); }
  // no horizontal overflow
  for (const r of ['/', '/ghazawat', '/companions/uthman', '/story']) { await go(r); const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(`[${label}] no horizontal overflow ${r}`, ov <= 1, `overflow=${ov}`); }
  // ghazawat filter
  await go('/ghazawat'); const total = await page.$$eval('#gzl .item', (a) => a.length); await page.click('.chip[data-y="5"]'); const vis = await page.$$eval('#gzl .item', (a) => a.filter((x) => !x.hidden).length);
  ok(`[${label}] ghazawat year filter`, total === 28 && vis >= 3 && vis < 28, `${vis}/${total}`);
  // search
  await go('/search'); await page.type('#q', 'بدر'); await sleep(500); const hits = await page.$$eval('#res .item', (a) => a.length); ok(`[${label}] search 'بدر'`, hits >= 3, `${hits} hits`); await shot('search');
  await page.$eval('#q', (e) => (e.value = '')); await page.type('#q', 'أمين'); await sleep(500); ok(`[${label}] search 'أمين' finds companion`, (await page.$$eval('#res .item', (a) => a.map((x) => x.innerText).join('|'))).includes('أبو عبيدة'));
  // bookmarks persist across reload
  await go('/ghazawat/gz-11'); await page.waitForSelector('[data-bm]'); await page.$eval('[data-bm]', (b) => b.click()); await sleep(150); ok(`[${label}] bookmark on`, await page.$eval('[data-bm]', (b) => b.classList.contains('on')));
  await go('/companions/saad'); await page.waitForSelector('[data-bm]'); await page.$eval('[data-bm]', (b) => b.click()); await sleep(300);
  await page.reload({ waitUntil: 'networkidle0' }); await go('/bookmarks'); const bms = await page.$$eval('#view .item', (a) => a.map((x) => x.innerText));
  ok(`[${label}] bookmarks persist after reload`, bms.length === 2, bms.join(' | ')); await shot('bookmarks');
  await page.click('#view .item'); await sleep(400); ok(`[${label}] bookmark opens its page`, await page.evaluate(() => /ghazawat|companions/.test(location.hash)));
  await go('/ghazawat/gz-11'); await page.waitForSelector('[data-bm]'); await page.$eval('[data-bm]', (b) => b.click()); await sleep(150); await go('/bookmarks'); ok(`[${label}] bookmark removal`, (await page.$$eval('#view .item', (a) => a.length)) === 1);
  // theme
  await go('/settings'); await page.click('.chip[data-v="light"]'); await sleep(250); const lt = await page.evaluate(() => document.documentElement.dataset.theme); await shot('settings-light');
  await page.reload({ waitUntil: 'networkidle0' }); const lt2 = await page.evaluate(() => document.documentElement.dataset.theme); ok(`[${label}] light theme persists`, lt === 'light' && lt2 === 'light');
  await go(''); await shot('home-light'); await go('/settings'); await page.click('.chip[data-v="dark"]'); await sleep(250); ok(`[${label}] dark theme`, (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await page.click('.chip[data-k="lang"][data-v="en"]'); await sleep(300); ok(`[${label}] language switch (UI)`, (await page.$eval('#title', (e) => e.textContent)).includes('Seerah')); await page.click('.chip[data-k="lang"][data-v="ar"]'); await sleep(250);
  // audio: new primary-source seerah event with highlight
  await go('/seerah/meccan/me-05'); await page.click('#ev-me-05-play'); await sleep(2500);
  const au2 = await page.evaluate(() => ({ cur: document.querySelectorAll('.w.cur').length, tm: document.querySelector('#ev-me-05-tm').textContent }));
  ok(`[${label}] seerah event audio plays + highlight`, au2.cur === 1 && !au2.tm.startsWith('0:00'), JSON.stringify(au2)); await shot('seerah-event-taif');
  await go('/seerah/birth'); await shot('seerah-birth'); await go('/seerah'); await shot('seerah-index');
  // chapter audio: narrative chapter with word highlight
  await go('/seerah/n-08'); await page.click('#n-n-08-play'); await sleep(3000);
  const ch = await page.evaluate(() => ({ cur: document.querySelectorAll('.w.cur').length, tm: document.querySelector('#n-n-08-tm')?.textContent || '', txt: (document.querySelector('.reader')?.textContent || '').length }));
  ok(`[${label}] chapter audio plays + highlight`, ch.cur >= 1 && !ch.tm.startsWith('0:00') && ch.txt > 200, JSON.stringify(ch)); await shot('seerah-chapter-audio');
  await page.click('#n-n-08-play'); await sleep(300);
  // audio: companion stand with highlight
  await go('/companions/abu-ubayda'); await page.click('#ap-abu-ubayda-1-play'); await sleep(2500);
  const au = await page.evaluate(() => ({ cur: document.querySelectorAll('.w.cur').length, tm: document.querySelector('#ap-abu-ubayda-1-tm').textContent, idx: [...document.querySelectorAll('.w')].findIndex((x) => x.classList.contains('cur')) }));
  ok(`[${label}] audio plays + word highlight advances`, au.cur === 1 && au.idx > 0 && !au.tm.startsWith('0:00'), JSON.stringify(au)); await shot('audio-companion');
  await page.click('#ap-abu-ubayda-1-play'); // pause
  // story
  await go('/story'); await page.click('#story-play'); await sleep(4000); const st = await page.evaluate(() => ({ txt: document.querySelector('#stage-text').textContent.length, cur: document.querySelectorAll('#story-text .w.cur').length, cx: document.querySelector('#route-dot').getAttribute('cx') }));
  ok(`[${label}] story stage text + highlight + map dot`, st.txt > 10 && st.cur === 1 && st.cx, JSON.stringify(st)); await shot('story-playing');
  await page.click('#story-play'); await sleep(300);
  await page.click('#story-text .w:nth-child(60)'); await sleep(500); const sk = await page.evaluate(() => document.querySelector('#story-tm').textContent); ok(`[${label}] click word seeks`, !sk.startsWith('0:00'), sk);
  await go(''); ok(`[${label}] home shows continue card after listening`, await page.$('.hero')); await shot('home-continue');
  // videos
  await go('/videos'); const vc = await page.$$('.vidcard');
  ok(`[${label}] videos list shows cards`, vc.length >= 4, 'cards=' + vc.length); await shot('videos-list');
  await go('/videos/v-badr'); await sleep(1200);
  const vd = await page.evaluate(() => { const v = document.querySelector('#vid'); return v ? { src: v.currentSrc || v.querySelector('source')?.src, rs: v.readyState, dur: Math.round(v.duration || 0), poster: !!v.poster } : null; });
  ok(`[${label}] video element loads metadata`, !!vd && vd.rs >= 1 && vd.dur > 60 && vd.poster, JSON.stringify(vd));
  await page.evaluate(() => { const v = document.querySelector('#vid'); v.muted = true; return v.play().catch(() => {}); }); await sleep(1500);
  const vt = await page.evaluate(() => document.querySelector('#vid').currentTime);
  ok(`[${label}] video plays`, vt > 0.2, 't=' + vt.toFixed(2)); await shot('videos-player');
  // quiz
  await go('/quiz'); await page.click('#start'); await sleep(500); let correct = 0;
  for (let i = 0; i < 8; i++) { const opts = await page.$$('.opt'); if (!opts.length) break; await opts[0].click(); await sleep(80); correct += await page.$$eval('.opt.ok', (a) => a.length); await page.click('#nx'); await sleep(120); }
  ok(`[${label}] quiz completes 8 questions`, (await page.$eval('#qz', (e) => e.innerText)).includes('8'), await page.$eval('#qz', (e) => e.innerText.replace(/\n/g, ' ').slice(0, 40))); await shot('quiz-end');
  // offline
  await go(''); await sleep(1500); const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r?.active; }); ok(`[${label}] service worker active`, sw);
  await page.reload({ waitUntil: 'networkidle0' }); await page.setOfflineMode(true); await page.goto(BASE + '#/ghazawat', { waitUntil: 'networkidle0' }); await sleep(500);
  ok(`[${label}] works offline (ghazawat list)`, (await page.$$eval('#gzl .item', (a) => a.length)) === 28); await shot('offline-ghazawat');
  await go('/companions/umar'); await page.setOfflineMode(false);
  ok(`[${label}] no console/network errors`, errs.length === 0, errs.slice(0, 3).join(' || '));
  await ctxb.close();
}
await run('mobile', { width: 390, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await run('desktop', { width: 1280, height: 900 });
await browser.close(); server.close();
const f = results.filter((r) => !r.pass); console.log(`\n${results.length - f.length}/${results.length} passed`); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1)); process.exit(f.length ? 1 : 0);
