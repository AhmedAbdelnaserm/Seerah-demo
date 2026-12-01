import { t } from '../i18n/index.js';
import { esc, gradeBadge, sourceLine, bmBtn, bindBookmarks, back } from '../components/util.js';
import { playerHtml, mountPlayer } from '../components/AudioPlayer.js';
import { routeMapSvg, osmLink } from '../components/RouteMap.js';

export async function seerahView(di, [chId, evId]) {
  const chapters = await di.getSeerahChapters.execute();
  if (!chId) return { html: `<h2>${t('seerah')}</h2><p class="s">المراحل: المولد، البعثة، العهد المكي، الهجرة. كل نص معه مصدره ودرجته. المراحل الثلاث الأولى نصوص حديثية من الصحيحين فقط، والهجرة (من ويكيبيديا) غير موثقة بعد.</p>
    ${chapters.map((c) => `<a class="card item" href="#/seerah/${c.id}"><b>${esc(c.title)}</b><div class="s">${esc(c.summary)} · ${c.events.length}</div></a>`).join('')}
    <a class="card item" href="#/story"><b>🎧 ${t('story')}</b><div class="s">${t('map')}</div></a>` };
  const ch = chapters.find((c) => c.id === chId); if (!ch) return { html: `<p>${t('noResults')}</p>` };
  if (!evId) return { html: `${back('#/seerah')}<h2>${esc(ch.title)}</h2>${ch.events.map((e) => `<a class="card item lvl${e.level}" href="#/seerah/${ch.id}/${e.id}"><b>${e.order}. ${esc(e.title)}</b>${e.id.includes('-') && ch.id !== 'hijra' ? `<div class="s">${esc(e.source.title)} ${e.source.number ?? ''} · ${esc(e.grade.label)}</div>` : ''}</a>`).join('')}${ch.intro?.text ? `<p class="note">${esc(ch.intro.text)}</p>` : ''}${ch.id === 'hijra' ? `<p class="note">${gradeBadge(ch.events[0].grade)} ${sourceLine(ch.events[0].source)}</p>` : ''}` };
  const i = ch.events.findIndex((e) => e.id === evId); const e = ch.events[i]; if (!e) return { html: `<p>${t('noResults')}</p>` };
  const on = await di.isBookmarked.execute('seerah', e.id);
  const track = e.source?.verifyUrl ? await di.getAudioTrack.execute(e.id) : null; const pl = track ? playerHtml(track, `ev-${e.id}`) : null;
  const prev = ch.events[i - 1], next = ch.events[i + 1];
  return { html: `${back(`#/seerah/${ch.id}`)}<article class="card"><h2>${esc(e.title)}</h2>${e.titleNote ? `<p class="s">${esc(e.titleNote)}</p>` : ''}${pl ? pl.bar + pl.text : e.paras.map((p) => `<p class="body" dir="rtl">${esc(p)}</p>`).join('')}
    <div class="row">${gradeBadge(e.grade)} ${bmBtn('seerah', e.id, e.title, on)}</div>${sourceLine(e.source)}</article>
    <div class="pager">${prev ? `<a class="btn" href="#/seerah/${ch.id}/${prev.id}">‹ ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/seerah/${ch.id}/${next.id}">${esc(next.title)} ›</a>` : ''}</div>`,
    mount: (r, ctx) => { bindBookmarks(r, di); di.saveProgress.execute({ kind: 'seerah', id: e.id, title: e.title, positionSec: 0, route: `#/seerah/${ch.id}/${e.id}` });
      if (track) { const p = mountPlayer(r, track, { id: `ev-${e.id}` }); ctx?.onLeave(() => p.destroy()); } } };
}

export async function storyView(di, _args, ctx) {
  const [track, route, prog] = await Promise.all([di.getAudioTrack.execute('hijra'), di.getHijraRoute.execute(), di.getProgress.execute()]);
  if (!track) return { html: `<p>${t('noResults')}</p>` };
  const sentences = []; let s = 0; track.words.forEach((w, i) => { if (/[.؛]$/.test(w[2]) || i === track.words.length - 1) { sentences.push({ from: s, to: i }); s = i + 1; } });
  const pl = playerHtml(track, 'story'); const startAt = prog?.kind === 'story' ? prog.positionSec : 0;
  return { html: `${back('#/seerah')}<h2>${t('story')}</h2>
    <div class="stage card" id="stage" aria-live="polite"><div class="stage-text" id="stage-text"></div><div class="stage-map">${routeMapSvg(route, 0)}</div></div>
    ${pl.bar}${pl.text}<p class="s">${t('mapNote')} <a href="${osmLink(route)}" target="_blank" rel="noopener">${t('osmOpen')}</a></p>
    <p class="s">المصدر: <a href="https://ar.wikipedia.org/wiki/الهجرة_النبوية" target="_blank" rel="noopener">ويكيبيديا: الهجرة النبوية</a> ${gradeBadge({ level: 'unverified', label: t('unverified'), basis: 'مصدر ثانوي' })}</p><p class="s">${t('ttsNote')}</p>
    <div class="route-src">${route.map((p) => `<div class="s">${esc(p.name)}: ${p.lat.toFixed(4)}, ${p.lon.toFixed(4)} · <a href="${esc(p.source.url)}" target="_blank" rel="noopener">${esc(p.source.title)}</a></div>`).join('')}</div>`,
    mount: (r) => {
      const stage = r.querySelector('#stage-text'); const dot = r.querySelector('#route-dot'); let lastSent = -1;
      const dur = track.words.at(-1)[0] + track.words.at(-1)[1];
      const pts = [...r.querySelectorAll('.map .pt')].map((c) => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
      const place = (f) => { const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); const tot = segs.reduce((a, b) => a + b, 0); let d = f * tot, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; } const k = segs[i] ? d / segs[i] : 0; dot.setAttribute('cx', pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k); dot.setAttribute('cy', pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k); };
      const p = mountPlayer(r, track, { id: 'story', startAt,
        onTick: (x, wi) => { const si = sentences.findIndex((q) => wi >= q.from && wi <= q.to); if (si !== lastSent && si >= 0) { lastSent = si; stage.classList.remove('in'); void stage.offsetWidth; stage.textContent = track.words.slice(sentences[si].from, sentences[si].to + 1).map((w) => w[2]).join(' '); stage.classList.add('in'); } place(Math.min(x / dur, 1)); },
        onPause: (pos) => di.saveProgress.execute({ kind: 'story', id: 'hijra', title: t('story'), positionSec: pos, route: '#/story' }) });
      ctx.onLeave(() => p.destroy());
    } };
}
