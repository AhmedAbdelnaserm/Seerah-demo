import { esc, gradeBadge, sourceLine, back } from '../components/util.js';
import { icon } from '../components/icons.js';

const ERA = { birth: 'المولد والنشأة', mecca: 'العهد المكي', medina: 'العهد المدني' };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export async function videosView(di, args = []) {
  const list = await di.getVideos.execute();
  if (!list.length) return { html: `<h2>الفيديوهات</h2><p class="s">لا توجد فيديوهات في هذه النسخة.</p>` };

  const id = args[0];
  if (id) {
    const v = list.find((x) => x.id === id) || list[0];
    const others = list.filter((x) => x.id !== v.id);
    return {
      html: `${back('#/videos', 'كل الفيديوهات')}
      <h2>${esc(v.title)}</h2>
      <div class="row">${gradeBadge(v.grade)}<span class="tag">${ERA[v.era] ?? ''}</span><span class="tag">${mmss(v.durSec)}</span></div>
      <div class="vidwrap"><video id="vid" controls playsinline preload="metadata" poster="${esc(v.poster)}"><source src="${esc(v.src)}" type="video/mp4">متصفحك لا يدعم تشغيل الفيديو.</video></div>
      <div class="card"><p class="note">${esc(v.note || '')}</p><div class="row">${sourceLine(v.source)}</div>
        <div class="s">الصوت: ${esc(v.voice || 'ar-SA-HamedNeural')} · المحتوى ملخّص من مصدر ثانوي ودرجته «غير مُراجَع»، ويحتاج مراجعة الشيخ.</div>
        <a class="btn" href="#/seerah/${esc(v.chapterId)}">${icon('book', { size: 18 })} اقرأ الفصل كاملًا</a></div>
      ${others.length ? `<h3>فيديوهات أخرى</h3><div class="grid">${others.map(card).join('')}</div>` : ''}`,
      mount: (r) => {
        const el = r.querySelector('#vid');
        el?.addEventListener('error', () => { const w = r.querySelector('.vidwrap'); if (w) w.insertAdjacentHTML('afterend', '<p class="s">تعذّر تشغيل الفيديو على هذا الجهاز. جرّب تحديث الصفحة أو افتح الرابط في متصفح آخر.</p>'); });
      },
    };
  }

  return {
    html: `<h2>الفيديوهات</h2>
    <p class="s">مقاطع قصيرة: خريطة متحركة وخط عربي وصوت حامد. لا يوجد فيها أي تجسيد للنبي ﷺ ولا للصحابة، وكل مقطع مبني على نص فصل منقول من مصدره.</p>
    <div class="grid">${list.map(card).join('')}</div>
    <div class="card"><div class="s">كل المقاطع مصدرها ملخّص من ويكيبيديا العربية (مصدر ثانوي)، ودرجتها «غير مُراجَع»، وتحتاج مراجعة الشيخ قبل النشر. الأحاديث المرتبطة بالفصول من الصحيحين.</div></div>`,
  };
}

function card(v) {
  return `<a class="card tile vidcard" href="#/videos/${esc(v.id)}">
    <div class="poster"><img src="${esc(v.poster)}" alt="" loading="lazy"><span class="pl">${icon('play', { size: 22, fill: true })}</span><span class="dur">${mmss(v.durSec)}</span></div>
    <b>${esc(v.title)}</b><span class="s">${ERA[v.era] ?? ''}</span></a>`;
}
