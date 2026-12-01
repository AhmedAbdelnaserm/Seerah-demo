import { t } from '../i18n/index.js';
import { esc, fmtTime } from './util.js';
import { icon } from './icons.js';

/** Renders text as clickable word spans and a player that highlights the current word. */
export function playerHtml(track, id = 'ap') {
  const words = track.words.map((w, i) => `<span class="w" data-i="${i}">${esc(w[2])}</span>`).join(' ');
  return { text: `<div class="reader" id="${id}-text" dir="rtl">${words}</div>`,
    bar: `<div class="player card" id="${id}-bar"><div class="pb"><button class="play" id="${id}-play" aria-label="${t('play')}">${icon('play', { size: 22, fill: true })}</button>
      <input type="range" id="${id}-seek" min="0" max="1000" value="0" aria-label="seek"><span class="tm" id="${id}-tm">0:00</span>
      <select id="${id}-speed" aria-label="${t('speed')}"><option value="0.8">0.8x</option><option value="1" selected>1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option></select></div></div>` };
}
export function mountPlayer(root, track, { id = 'ap', startAt = 0, onTick = () => {}, onPause = () => {} } = {}) {
  const au = new Audio(track.url); au.preload = 'auto';
  const $ = (s) => root.querySelector(`#${id}-${s}`); const spans = [...root.querySelectorAll(`#${id}-text .w`)];
  let cur = -1, raf = 0;
  const paint = () => {
    const x = au.currentTime, i = track.wordIndexAt(x);
    if (i !== cur) { spans[cur]?.classList.remove('cur'); if (i >= 0) { spans[i].classList.add('cur'); spans[i].scrollIntoView({ block: 'center', behavior: 'smooth' }); } cur = i; onTick(x, i); }
    const d = au.duration || track.words.at(-1)[0] + 1; $('seek').value = Math.round((x / d) * 1000); $('tm').textContent = `${fmtTime(x)} / ${fmtTime(d)}`;
    if (!au.paused) raf = requestAnimationFrame(paint);
  };
  const setPlayingUi = (p) => { $('play').innerHTML = p ? icon('pause', { size: 22 }) : icon('play', { size: 22, fill: true }); $('play').setAttribute('aria-label', p ? t('pause') : t('play')); };
  $('play').onclick = () => (au.paused ? au.play() : au.pause());
  au.onplay = () => { setPlayingUi(true); raf = requestAnimationFrame(paint); };
  au.onpause = () => { setPlayingUi(false); cancelAnimationFrame(raf); paint(); onPause(au.currentTime); };
  au.onended = () => { setPlayingUi(false); onPause(0); };
  $('seek').oninput = (e) => { const d = au.duration || 1; au.currentTime = (e.target.value / 1000) * d; paint(); };
  $('speed').onchange = (e) => { au.playbackRate = +e.target.value; };
  spans.forEach((s) => s.addEventListener('click', () => { au.currentTime = track.words[+s.dataset.i][0]; paint(); }));
  if (startAt) au.addEventListener('loadedmetadata', () => { au.currentTime = startAt; paint(); }, { once: true });
  return { audio: au, seekTo: (t0) => { au.currentTime = t0; paint(); }, destroy() { au.pause(); cancelAnimationFrame(raf); au.src = ''; } };
}
