import { talesView, taleView } from './views/tales.js';
import { icon } from './components/icons.js';
import { buildContainer } from '../core/di.js';
import { t, setLang } from './i18n/index.js';
import { ghazawatView, sarayaView, caliphsView, companionsView, timelineView } from './views/content.js';
import { seerahView, storyView } from './views/seerah.js';
import { videosView } from './views/videos.js';
import { homeView, searchView, bookmarksView, quizView, sourcesView, settingsView } from './views/user.js';

const di = buildContainer({ base: new URL('../../', import.meta.url).href });
const root = document.getElementById('view'); let leaveFns = [];
const ctx = { onLeave: (f) => leaveFns.push(f), applySettings, rerender: () => render() };

const ROUTES = { '': homeView, home: homeView, seerah: seerahView, story: storyView, tales: talesView, tale: taleView, videos: videosView, ghazawat: ghazawatView, saraya: sarayaView, caliphs: caliphsView,
  companions: (d, a, c) => companionsView(d, a, {}, c), ten: (d, a, c) => companionsView(d, a, { tenOnly: true }, c), timeline: timelineView, search: searchView, bookmarks: bookmarksView, quiz: quizView, sources: sourcesView, settings: settingsView };
const NAV = [['home', 'home', 'home'], ['seerah', 'book', 'seerah'], ['ghazawat', 'sword', 'ghazawat'], ['companions', 'users', 'companions'], ['quiz', 'quiz', 'quiz']];
const ACTIONS = [['search', 'search', 'search'], ['bookmarks', 'star', 'bookmarks'], ['settings', 'gear', 'settings']];

function applySettings(s) {
  setLang(s.lang); document.documentElement.lang = s.lang; document.documentElement.dir = 'rtl';
  const dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.documentElement.style.setProperty('--fs', s.fontScale);
  document.title = t('appName'); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0a101c' : '#f6f1e6');
  document.getElementById('banner').textContent = t('demoBanner');
  document.getElementById('nav').innerHTML = NAV.map(([r, ic, k]) => `<a href="#/${r}" data-r="${r}">${icon(ic, { size: 22 })}<span>${t(k)}</span></a>`).join('');
  document.getElementById('actions').innerHTML = ACTIONS.map(([r, ic, k]) => `<a class="iconbtn" href="#/${r}" data-r="${r}" aria-label="${t(k)}" title="${t(k)}">${icon(ic, { size: 22 })}</a>`).join('');
  document.getElementById('title').textContent = t('appName');
  markNav();
}
function markNav() { const cur = (location.hash.slice(2).split('/')[0]) || 'home'; document.querySelectorAll('#actions a').forEach((a) => a.classList.toggle('on', a.dataset.r === cur));
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.r === cur || (a.dataset.r === 'ghazawat' && ['saraya', 'timeline'].includes(cur)) || (a.dataset.r === 'companions' && ['ten', 'caliphs'].includes(cur)) || (a.dataset.r === 'seerah' && ['story', 'videos'].includes(cur)) || false)); }

async function render() {
  leaveFns.forEach((f) => { try { f(); } catch {} }); leaveFns = [];
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); const [name = '', ...args] = parts; const view = ROUTES[name] ?? homeView;
  root.innerHTML = '<p class="s">…</p>';
  try { const res = await view(di, args, ctx); root.innerHTML = res.html; root.scrollTop = 0; window.scrollTo(0, 0); await res.mount?.(root, ctx); }
  catch (e) { console.error(e); root.innerHTML = `<div class="card"><b>خطأ في التحميل</b><div class="s">${String(e.message).replace(/</g, '&lt;')}</div></div>`; window.__seerahError = String(e.message); }
  markNav(); document.body.dataset.ready = name || 'home';
}
window.addEventListener('hashchange', render);
(async () => {
  applySettings(await di.getSettings.execute());
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', async () => applySettings(await di.getSettings.execute()));
  await render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
