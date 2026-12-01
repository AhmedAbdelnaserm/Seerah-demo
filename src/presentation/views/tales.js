import { t } from '../i18n/index.js';
import { esc, gradeBadge, bmBtn, bindBookmarks, back } from '../components/util.js';
import { playerHtml, mountPlayer } from '../components/AudioPlayer.js';
import { icon } from '../components/icons.js';

const TYPES = [['prophet', 'النبي ﷺ'], ['companion', 'الصحابة'], ['caliph', 'الخلفاء الراشدون'], ['ghazwa', 'الغزوات'], ['saraya', 'السرايا']];
const REL = (id) => (/^(gz|sr)-/.test(id) ? `#/tale/${id}` : `#/tale/c-${id}`);
const readMin = (w) => Math.max(1, Math.round(w / 160));
const srcLine = (s) => `<div class="src">${t('source')}: ${esc(s.work)} · ${esc(s.locator)}</div>`;

export async function talesView(di) {
  const all = await di.getStories.execute();
  return { html: `<div class="chead"><span class="eyebrow">القصص الكاملة</span><h2>قصص الصحابة والغزوات</h2><p class="s">${all.length} قصة. كل قصة مقسمة إلى أقسام، لكل قسم مصدره ودرجته وصوته.</p></div>
    ${TYPES.map(([k, label]) => { const l = all.filter((s) => s.type === k); return l.length ? `<div class="era"><h2>${label}</h2></div><ol class="chlist">${l.map((s) => `<li><a href="#/tale/${s.id}"><b>${esc(s.name)}</b><div class="s">${esc(s.summary)}</div><div class="s"><span>${icon('clock', { size: 14 })} ${readMin(s.words)} د</span><span>${s.sections.length} أقسام</span></div></a></li>`).join('')}</ol>` : ''; }).join('')}` };
}

export async function taleView(di, [id], ctx) {
  const s = id && await di.getStory.execute(id); if (!s) return { html: `${back('#/tales')}<p>${t('noResults')}</p>` };
  const all = await di.getStories.execute();
  const tracks = await Promise.all(s.sections.map((x) => di.getAudioTrack.execute(x.id)));
  const marks = await Promise.all(s.sections.map((x) => di.isBookmarked.execute('tale', x.id)));
  const rel = (s.related ?? []).map((r) => ({ r, st: all.find((x) => x.id === r || x.id === `c-${r}`) })).filter((x) => x.st);
  const body = s.sections.map((x, i) => { const pl = tracks[i] ? playerHtml(tracks[i], `tp-${x.id}`) : null;
    return `<article class="card tale"><h3>${i + 1}. ${esc(x.title)}</h3>${pl ? pl.bar + pl.text : `<p class="body" dir="rtl">${esc(x.text)}</p>`}
      <div class="row">${gradeBadge(x.grade)} ${bmBtn('tale', x.id, `${s.name}: ${x.title}`, marks[i])}</div>${srcLine(x.source)}</article>`; }).join('');
  return { html: `${back('#/tales')}<div class="chead"><h2>${esc(s.name)}</h2><p class="s">${esc(s.summary)}</p>
    <div class="meta">${Object.entries(s.meta).map(([k, v]) => `<span><b>${esc(k)}:</b> ${esc(v)}</span>`).join('')}</div><div class="row">${gradeBadge(s.grade)}</div></div>
    ${body}
    ${s.gaps?.length ? `<div class="card"><h3>نواقص معلنة</h3>${s.gaps.map((g) => `<p class="s">${esc(g)}</p>`).join('')}</div>` : ''}
    ${rel.length ? `<h3>مرتبط</h3><div class="chips">${rel.map((x) => `<a class="chip" href="#/tale/${x.st.id}">${esc(x.st.name)}</a>`).join('')}</div>` : ''}
    <p class="s">${t('ttsNote')}</p>`,
    mount: (r) => { bindBookmarks(r, di); const ps = tracks.map((tr, i) => tr && mountPlayer(r, tr, { id: `tp-${s.sections[i].id}` })).filter(Boolean); ctx?.onLeave(() => ps.forEach((p) => p.destroy())); } };
}
