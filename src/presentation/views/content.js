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
  const l = await di.getSaraya.execute();
  return { html: `<h2>${t('saraya')} (${l.length})</h2><p class="s">لا تتوفر لدينا في المصدر تفاصيل لكل سرية: التفاصيل مذكورة فقط لأول أربع سرايا.</p>
    ${l.map((s) => `<div class="card item"><b>${s.order}. ${esc(s.name)}</b>${s.yearText ? `<span class="tag">${esc(s.yearText)}</span>` : ''}${s.leader ? `<div class="s">القائد: ${esc(s.leader)}</div>` : ''}</div>`).join('')}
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

export async function timelineView(di) {
  const tl = await di.getTimeline.execute();
  return { html: `<h2>${t('timeline')}</h2><p class="s">السنوات الهجرية من جدول الغزوات (مصدر ثانوي، غير مراجع).</p><ol class="tl">${tl.map((y) => `<li><b class="yr">${y.year} هـ</b><div>${y.items.map((i) => `<a href="#/ghazawat/${i.id}">${esc(i.title)}</a>`).join('')}</div></li>`).join('')}</ol>` };
}
