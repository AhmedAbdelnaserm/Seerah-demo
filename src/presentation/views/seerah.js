import { t } from '../i18n/index.js';
import { esc, gradeBadge, sourceLine, bmBtn, bindBookmarks, back } from '../components/util.js';
import { playerHtml, mountPlayer } from '../components/AudioPlayer.js';
import { routeMapSvg, osmLink } from '../components/RouteMap.js';
import { icon } from '../components/icons.js';

const EVID_ROUTE = (id) => `#/seerah/${({ bi: 'birth', mi: 'mission', me: 'meccan' })[id.split('-')[0]]}/${id}`;
const readMin = (words) => Math.max(1, Math.round(words / 160));

export async function seerahView(di, [chId, evId], ctx) {
  const [nar, chapters, prog] = await Promise.all([di.getNarrative.execute(), di.getSeerahChapters.execute(), di.getProgress.execute()]);
  if (!chId) {
    const last = prog?.kind === 'chapter' ? nar.find((c) => c.id === prog.id) : null;
    const eras = [...new Set(nar.map((c) => c.era))];
    return { html: `<div class="chead"><span class="eyebrow">من المولد إلى الوفاة</span><h2>السيرة النبوية</h2><p class="s">${nar.length} فصلًا بترتيب زمني. لكل فصل نص مسموع بصوت حامد، ومصدره ودرجته. الفصول المأخوذة من ويكيبيديا موسومة «غير مراجع»، والأحاديث المرتبطة بها نصوص حرفية من الصحيحين.</p></div>
      ${last ? `<a class="card" href="#/seerah/${last.id}"><span class="eyebrow">${t('continueReading')}</span><div><b>${esc(last.title)}</b></div></a>` : ''}
      ${eras.map((e) => `<div class="era"><h2>${esc(nar.find((c) => c.era === e).eraTitle)}</h2></div><ol class="chlist">${nar.filter((c) => c.era === e).map((c) => `<li><a href="#/seerah/${c.id}" class="${prog?.kind === 'chapter' && prog.id === c.id ? 'done' : ''}"><span class="num">${c.order}</span><b>${esc(c.title)}</b><div class="s"><span>${icon('clock', { size: 14 })} ${readMin(c.words)} د</span>${c.evidence.length ? `<span class="badge sahih">${icon('check', { size: 12 })} ${c.evidence.length} من الصحيحين</span>` : ''}</div></a></li>`).join('')}</ol>`).join('')}
      <div class="era"><h2>مواد إضافية</h2></div>
      <a class="card item" href="#/tale/p-muhammad"><b>اسم النبي ﷺ ونسبه الكامل ونشأته</b><div class="s">من أسد الغابة · غير مراجع</div></a>
      <a class="card item" href="#/tales"><b>قصص الصحابة والغزوات كاملة</b><div class="s">من المصادر التراثية · غير مراجع</div></a>
      <a class="card item" href="#/seerah/hijra"><b>تفاصيل الهجرة (19 قسمًا)</b><div class="s">من ويكيبيديا · غير مراجع</div></a>
      <a class="card item" href="#/story"><b>قصة الهجرة المسموعة مع الخريطة</b><div class="s">${t('map')}</div></a>` };
  }
  const ni = nar.findIndex((c) => c.id === chId);
  if (ni >= 0) return narrativeChapter(di, nar, ni, chapters, ctx);
  const ch = chapters.find((c) => c.id === chId); if (!ch) return { html: `<p>${t('noResults')}</p>` };
  if (!evId) return { html: `${back('#/seerah')}<h2>${esc(ch.title)}</h2>${ch.events.map((e) => `<a class="card item lvl${e.level}" href="#/seerah/${ch.id}/${e.id}"><b>${e.order}. ${esc(e.title)}</b></a>`).join('')}${ch.intro?.text ? `<p class="note">${esc(ch.intro.text)}</p>` : ''}<p class="note">${gradeBadge(ch.events[0].grade)} ${sourceLine(ch.events[0].source)}</p>` };
  return evidenceView(di, ch, evId, ctx);
}

async function narrativeChapter(di, nar, i, chapters, ctx) {
  const c = nar[i]; const track = await di.getAudioTrack.execute(c.id); const pl = track ? playerHtml(track, `n-${c.id}`) : null;
  const on = await di.isBookmarked.execute('chapter', c.id); const prog = await di.getProgress.execute();
  const evs = c.evidence.map((id) => chapters.flatMap((x) => x.events).find((e) => e.id === id)).filter(Boolean);
  const prev = nar[i - 1], next = nar[i + 1]; const startAt = prog?.kind === 'chapter' && prog.id === c.id ? prog.positionSec : 0;
  return { html: `${back('#/seerah', t('seerah'))}
    <div class="chead"><span class="eyebrow">${esc(c.eraTitle)} · الفصل ${c.order} من ${nar.length}</span><h2>${esc(c.title)}</h2>
    <div class="row">${gradeBadge(c.grade)} ${bmBtn('chapter', c.id, c.title, on)}</div>${sourceLine(c.source)}</div>
    ${pl ? pl.bar + `<article class="card">${pl.text}</article>` : `<article class="card">${c.paras.map((p) => `<p class="body">${esc(p)}</p>`).join('')}</article>`}
    ${c.excerpt ? '<p class="note">هذا الفصل مقتطف من القسم المذكور في المصدر، وليس نصه الكامل.</p>' : ''}
    <p class="note">${esc(c.grade.basis)}</p>
    ${evs.length ? `<h3>الدليل من الصحيحين (نص حرفي)</h3>${evs.map((e) => `<details class="card evid"><summary><span>${esc(e.title)}</span><span class="badge sahih">${icon('check', { size: 12 })} ${esc(e.source.title)} ${esc(e.source.number)}</span></summary>
      <p class="body" dir="rtl">${esc(e.paras[0].length > 700 ? e.paras[0].slice(0, e.paras[0].lastIndexOf(' ', 700)) + ' …' : e.paras[0])}</p>
      <div class="row"><a class="btn" href="${EVID_ROUTE(e.id)}">النص الكامل والصوت ${icon('chevL', { size: 16 })}</a></div>${sourceLine(e.source)}${e.titleNote ? `<div class="s">${esc(e.titleNote)}</div>` : ''}</details>`).join('')}` : ''}
    <div class="pager">${prev ? `<a class="btn" href="#/seerah/${prev.id}">${icon('chevR', { size: 16 })} ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/seerah/${next.id}">${esc(next.title)} ${icon('chevL', { size: 16 })}</a>` : ''}</div>`,
    mount: (r) => { bindBookmarks(r, di);
      di.saveProgress.execute({ kind: 'chapter', id: c.id, title: c.title, positionSec: startAt, route: `#/seerah/${c.id}` });
      if (track) { const p = mountPlayer(r, track, { id: `n-${c.id}`, startAt, onPause: (pos) => di.saveProgress.execute({ kind: 'chapter', id: c.id, title: c.title, positionSec: pos, route: `#/seerah/${c.id}` }) }); ctx?.onLeave(() => p.destroy()); } } };
}

async function evidenceView(di, ch, evId, ctx) {
  const i = ch.events.findIndex((e) => e.id === evId); const e = ch.events[i]; if (!e) return { html: `<p>${t('noResults')}</p>` };
  const on = await di.isBookmarked.execute('seerah', e.id);
  const track = e.source?.verifyUrl ? await di.getAudioTrack.execute(e.id) : null; const pl = track ? playerHtml(track, `ev-${e.id}`) : null;
  const prev = ch.events[i - 1], next = ch.events[i + 1];
  return { html: `${back(`#/seerah/${ch.id}`)}<article class="card"><h2>${esc(e.title)}</h2>${e.titleNote ? `<p class="s">${esc(e.titleNote)}</p>` : ''}${pl ? pl.bar + pl.text : e.paras.map((p) => `<p class="body" dir="rtl">${esc(p)}</p>`).join('')}
    <div class="row">${gradeBadge(e.grade)} ${bmBtn('seerah', e.id, e.title, on)}</div>${sourceLine(e.source)}</article>
    <div class="pager">${prev ? `<a class="btn" href="#/seerah/${ch.id}/${prev.id}">${icon('chevR', { size: 16 })} ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/seerah/${ch.id}/${next.id}">${esc(next.title)} ${icon('chevL', { size: 16 })}</a>` : ''}</div>`,
    mount: (r) => { bindBookmarks(r, di); di.saveProgress.execute({ kind: 'seerah', id: e.id, title: e.title, positionSec: 0, route: `#/seerah/${ch.id}/${e.id}` });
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
