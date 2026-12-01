import { icon } from '../components/icons.js';
import { t } from '../i18n/index.js';
import { esc, gradeBadge, sourceLine, bmBtn, bindBookmarks, back, fmtTime } from '../components/util.js';
import { playerHtml, mountPlayer } from '../components/AudioPlayer.js';

const bmOn = async (di, kind, id) => di.isBookmarked.execute(kind, id);

export async function ghazawatView(di, [id]) {
  if (id) {
    const g = (await di.getGhazawat.execute()).find((x) => x.id === id); if (!g) return { html: `<p>${t('noResults')}</p>` };
    const on = await bmOn(di, 'ghazwa', g.id);
    return { html: `${back('#/ghazawat')}<article class="card"><h2>${esc(g.name)} <span class="tag">${esc(g.kind)}</span></h2>
      <div class="meta"><span>${t('date')}: ${esc(g.dateText)}</span><span>${t('place')}: ${esc(g.place)}</span>${g.muslims ? `<span>${t('muslims')}: ${esc(g.muslims)}</span>` : ''}${g.opponents ? `<span>${t('opponents')}: ${esc(g.opponents)}</span>` : ''}</div>
      ${g.background ? `<h3>${t('background')}</h3><p class="body">${esc(g.background)}</p>` : ''}<h3>${t('outcome')}</h3><p class="body pre">${esc(g.outcome)}</p>
      <div class="row">${gradeBadge(g.grade)} ${bmBtn('ghazwa', g.id, g.name, on)}</div>${sourceLine(g.source)}</article><a class="btn" href="#/tale/${g.id}">القصة الكاملة ${icon('chevL', { size: 16 })}</a>`, mount: (r) => bindBookmarks(r, di) };
  }
  const list = await di.getGhazawat.execute(); const years = [...new Set(list.map((g) => g.yearHijri).filter((y) => y != null))].sort((a, b) => a - b);
  return { html: `<h2>${t('ghazawat')} (${list.length})</h2><div class="chips" id="yrs"><button class="chip on" data-y="">${t('all')}</button>${years.map((y) => `<button class="chip" data-y="${y}">${y} هـ</button>`).join('')}</div>
    <div id="gzl">${list.map((g) => `<a class="card item" data-y="${g.yearHijri ?? ''}" href="#/ghazawat/${g.id}"><b>${g.order}. ${esc(g.name)}</b><span class="tag">${esc(g.dateText)}</span><div class="s">${esc(g.place)}</div></a>`).join('')}</div>
    <p class="note">تنبيه للمراجعة: في صحيح البخاري (حديث 4404 و3949 في ترقيم hadith-api) أن عدد غزوات النبي تسع عشرة غزوة (زيد بن أرقم)، وفي مسلم (4694) مثله عن جابر. القائمة هنا من ويكيبيديا وفيها ${list.length} عنصرًا لأنها تعدّ الغزوات والمعارك والأحداث، فالعدد يختلف باختلاف طريقة العدّ. يراجعه الشيخ.</p>
    <p class="note">${gradeBadge(list[0]?.grade)} ${sourceLine(list[0]?.source)}</p>`,
    mount: (r) => r.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
      r.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c)); const y = c.dataset.y;
      r.querySelectorAll('#gzl .item').forEach((i) => { i.hidden = !!y && i.dataset.y !== y; }); })) };
}

export async function sarayaView(di) {
  const l = await di.getSaraya.execute(); const st = await di.getStories.execute();
  return { html: `<h2>${t('saraya')} (${l.length})</h2><p class="s">لكل سرية قصة كاملة من ابن سعد وابن كثير. اضغط للقراءة والاستماع، وفي آخر كل قصة النواقص المعلنة.</p>
    ${l.map((s) => { const x = st.find((y) => y.id === s.id); return `<a class="card item" href="#/tale/${s.id}"><b>${s.order}. ${esc(x?.name ?? s.name)}</b>${x?.meta?.['التَّارِيخُ'] ? `<span class="tag">${esc(x.meta['التَّارِيخُ'])}</span>` : ''}${x?.meta?.['القَائِدُ'] ? `<div class="s">القائد: ${esc(x.meta['القَائِدُ'])}</div>` : ''}</a>`; }).join('')}
    <p class="note">${gradeBadge(l[0].grade)} ${sourceLine(l[0].source)}</p>` };
}

export async function caliphsView(di) {
  const l = await di.getCaliphs.execute(); const comps = await di.getCompanions.execute();
  return { html: `<h2>${t('caliphs')}</h2>${l.map((c) => { const has = comps.find((x) => x.id === c.id);
    return `<div class="card"><h3>${c.order}. ${esc(c.name)}</h3><div class="meta"><span>${t('caliphate')}: ${esc(c.caliphate)}</span><span>${t('life')}: ${esc(c.life)}</span></div>
    ${has ? `<a class="btn" href="#/companions/${c.id}">${t('stand')} ${icon('chevL', { size: 16 })}</a>` : ''} ${gradeBadge(c.grade)}</div>`; }).join('')}<p class="note">${sourceLine(l[0].source)}</p>` };
}

export async function companionsView(di, [id], { tenOnly = false } = {}) {
  if (id) {
    const c = await di.getCompanion.execute(id); if (!c) return { html: `<p>${t('noResults')}</p>` };
    let mounts = []; let body = '';
    for (const s of c.stands) {
      const track = await di.getAudioTrack.execute(s.id); const on = await bmOn(di, 'stand', s.id);
      const pl = track ? playerHtml(track, `ap-${s.id}`) : null; mounts.push({ s, track });
      body += `<article class="card"><span class="tag">${esc(s.tag)}</span><h3>${esc(s.title)}</h3><p class="s">${esc(s.titleNote)}</p>
        ${pl ? pl.text + pl.bar : `<p class="body" dir="rtl">${esc(s.text)}</p>`}
        <div class="row">${gradeBadge(s.grade)} ${bmBtn('stand', s.id, `${c.name}: ${s.title}`, on)}</div>${sourceLine(s.source)}<p class="s">${t('gradeNote')}</p></article>`;
    }
    return { html: `${back(tenOnly ? '#/ten' : '#/companions')}<h2>${esc(c.name)} ${c.tenPromised ? '<span class="tag">العشرة المبشرون</span>' : ''}</h2>
      ${c.life ? `<div class="meta"><span>${t('life')}: ${esc(c.life)}</span><span>${t('burial')}: ${esc(c.burial)}</span></div><div>${gradeBadge(c.lifeGrade)} ${sourceLine(c.lifeSource)}</div>` : '<p class="s">لا توجد بيانات تاريخ حياة في مصادرنا الحالية لهذا الصحابي.</p>'}
      ${body}<a class="btn" href="#/tale/c-${c.id}">القصة الكاملة ${icon('chevL', { size: 16 })}</a><p class="s">${t('ttsNote')}</p>`,
      mount: (r, ctx) => { bindBookmarks(r, di); const players = mounts.filter((m) => m.track).map((m) => mountPlayer(r, m.track, { id: `ap-${m.s.id}`,
        onPause: (pos) => di.saveProgress.execute({ kind: 'stand', id: m.s.id, title: `${c.name}: ${m.s.title}`, positionSec: pos }) })); ctx.onLeave(() => players.forEach((p) => p.destroy())); } };
  }
  const l = await di.getCompanions.execute({ tenOnly });
  return { html: `<h2>${tenOnly ? t('ten') : t('companions')} (${l.length})</h2>${l.map((c) => `<a class="card item" href="#/companions/${c.id}"><b>${esc(c.name)}</b>${c.tenPromised ? `<span class="tag">${icon('star', { size: 12, fill: true })} العشرة</span>` : ''}
    <div class="s">${esc(c.primaryStand.title)}</div><div>${gradeBadge(c.primaryStand.grade)}</div></a>`).join('')}<p class="s">${t('gradeNote')}</p>` };
}

const NUMW = { 'اثنتين': 2, 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثمان': 8, 'تسع': 9, 'عشر': 10 };
const strip = (x) => String(x ?? '').replace(/[\u064B-\u0652\u0670]/g, '');
const yearOf = (st, g) => { if (g?.yearHijri != null) return g.yearHijri; const m = strip(st?.meta?.['التَّارِيخُ']).match(/سنة\s+([^\s]+)/); return m ? NUMW[m[1]] ?? null : null; };
const gregOf = (h) => Math.round(621.57 + h * 0.97023);

export async function timelineView(di) {
  const [stories, gz] = await Promise.all([di.getStories.execute(), di.getGhazawat.execute()]);
  const items = stories.filter((x) => x.type === 'ghazwa' || x.type === 'saraya').map((st) => {
    const g = st.type === 'ghazwa' ? gz.find((x) => x.id === st.id) : null; const m = st.meta ?? {};
    return { st, kind: st.type, year: yearOf(st, g), order: g?.order ?? Number(st.id.slice(3)), date: m['التَّارِيخُ'], place: m['المَكَانُ'], lead: m['القَائِدُ'], res: m['النَّتِيجَةُ'] };
  }).sort((a, b) => (a.year ?? 99) - (b.year ?? 99) || (a.kind === b.kind ? a.order - b.order : a.kind === 'ghazwa' ? -1 : 1));
  const years = [...new Set(items.map((i) => i.year))];
  const card = (i) => `<a class="ev ${i.kind}" href="#/tale/${i.st.id}" data-k="${i.kind}"><div class="evh"><span class="tag">${i.kind === 'ghazwa' ? 'غَزْوَةٌ' : 'سَرِيَّةٌ'}</span><b>${esc(i.st.name)}</b></div>
    <div class="evd">${i.date ? `<span>${icon('clock', { size: 14 })} ${esc(i.date)}</span>` : ''}${i.year != null ? `<span class="gr">≈ ${gregOf(i.year)} م (تقريبي)</span>` : ''}</div>
    <p class="evs">${esc(i.st.summary)}</p>
    <dl class="evm">${i.place ? `<dt>المكان</dt><dd>${esc(i.place)}</dd>` : ''}${i.lead ? `<dt>القائد</dt><dd>${esc(i.lead)}</dd>` : ''}${i.res ? `<dt>النتيجة</dt><dd>${esc(i.res)}</dd>` : ''}</dl><span class="evgo">اقرأ القصة كاملة ${icon('chevL', { size: 14 })}</span></a>`;
  return { html: `<div class="chead"><span class="eyebrow">الخط الزمني</span><h2>${t('timeline')}</h2><p class="s">${items.length} حدثًا من الغزوات والسرايا مرتبة بالسنة الهجرية. التاريخ الميلادي تقريبي من السنة فقط. التواريخ من المصادر المذكورة في كل قصة وبعضها محل خلاف فيراجعها الشيخ.</p>
    <div class="chips" id="tlf"><button class="chip on" data-k="">الكل</button><button class="chip" data-k="ghazwa">الغزوات</button><button class="chip" data-k="saraya">السرايا</button></div></div>
    ${years.map((y) => `<section class="tly" data-y="${y ?? ''}"><div class="era"><h2>${y != null ? `${y} هـ` : 'سنة غير محددة في المصدر'}</h2></div>${items.filter((i) => i.year === y).map(card).join('')}</section>`).join('')}`,
    mount: (r) => r.querySelectorAll('#tlf .chip').forEach((c) => c.addEventListener('click', () => {
      r.querySelectorAll('#tlf .chip').forEach((x) => x.classList.toggle('on', x === c)); const k = c.dataset.k;
      r.querySelectorAll('.ev').forEach((e) => { e.hidden = !!k && e.dataset.k !== k; });
      r.querySelectorAll('.tly').forEach((sec) => { sec.hidden = ![...sec.querySelectorAll('.ev')].some((e) => !e.hidden); }); })) };
}
