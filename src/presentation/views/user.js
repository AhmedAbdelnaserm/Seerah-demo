import { t, setLang, getLang } from '../i18n/index.js';
import { esc, gradeBadge, sourceLine, back } from '../components/util.js';
import { icon } from '../components/icons.js';

const KIND = { ghazwa: 'غزوة', saraya: 'سرية', caliph: 'خليفة', companion: 'صحابي', seerah: 'سيرة', stand: 'موقف', chapter: 'فصل', tale: 'قصة' };

export async function homeView(di) {
  const [prog, today, gz, comps, nar] = await Promise.all([di.getProgress.execute(), di.getTodayMoment.execute(), di.getGhazawat.execute(), di.getCompanions.execute(), di.getNarrative.execute()]);
  const tile = (href, ic, label, sub) => `<a class="card tile" href="${href}">${icon(ic, { size: 26 })}<b>${label}</b><span class="s">${sub}</span></a>`;
  const cont = prog && prog.route && prog.kind === 'chapter' ? prog : null;
  return { html: `<section class="hero"><span class="eyebrow">من المولد إلى الوفاة</span><h1>السيرة النبوية</h1>
      <p>${nar.length} فصلًا بترتيب زمني، بصوت حامد، مع المصدر والدرجة لكل نص.</p>
      <a class="btn primary" href="${cont ? esc(cont.route) : '#/seerah/n-01'}">${icon('play', { size: 18, fill: true })} ${cont ? `${t('continueReading')}: ${esc(cont.title)}` : 'ابدأ من البداية'}</a></section>
    <div class="grid">${tile('#/seerah', 'book', t('seerah'), `${nar.length} فصلًا`)}${tile('#/ghazawat', 'sword', t('ghazawat'), `${gz.length} · والسرايا 19`)}
    ${tile('#/companions', 'users', t('companions'), `${comps.length} موقفًا`)}${tile('#/ten', 'star', t('ten'), '10')}${tile('#/timeline', 'clock', t('timeline'), 'بالسنة الهجرية')}${tile('#/quiz', 'quiz', t('quiz'), 'اختبر نفسك')}</div>
    <a class="card" href="#/companions/${today.companion.id}"><span class="eyebrow">${t('todayMoment')}</span><div><b>${esc(today.companion.name)}</b>: ${esc(today.stand.title)}</div><div class="row">${gradeBadge(today.stand.grade)}</div></a>
    <a class="card tile wide" href="#/videos">${icon('play', { size: 26 })}<div><b>الفيديوهات</b><div class="s">مقاطع قصيرة بخرايط متحركة</div></div></a>
    <a class="card tile wide" href="#/story">${icon('map', { size: 26 })}<div><b>${t('story')}</b><div class="s">${t('map')}</div></div></a>` };
}

export async function searchView(di, _a, ctx) {
  return { html: `<h2>${t('search')}</h2><input id="q" class="search" type="search" placeholder="${t('searchPlaceholder')}" autocomplete="off" aria-label="${t('search')}"><div id="res"></div>`,
    mount: (r) => { const q = r.querySelector('#q'), out = r.querySelector('#res'); let tm; q.focus();
      q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(async () => { const hits = await di.searchContent.execute(q.value);
        out.innerHTML = q.value.trim().length < 2 ? '' : hits.length ? hits.map((h) => `<a class="card item" href="${esc(h.route)}"><span class="tag">${KIND[h.kind] ?? ''}</span> <b>${esc(h.title)}</b><div class="s">${esc(h.snippet)}</div></a>`).join('') : `<p>${t('noResults')}</p>`; }, 150); }); } };
}

export async function bookmarksView(di) {
  const l = await di.listBookmarks.execute();
  const route = (b) => ({ ghazwa: `#/ghazawat/${b.id}`, stand: `#/companions/${b.id.replace(/-1$/, '')}`, seerah: `#/seerah/${({ bi: 'birth', mi: 'mission', me: 'meccan' })[b.id.split('-')[0]] ?? 'hijra'}/${b.id}`, chapter: `#/seerah/${b.id}`, tale: `#/tale/${b.id.replace(/-\d+$/, '')}` }[b.kind] ?? '#/');
  return { html: `<h2>${t('bookmarks')}</h2>${l.length ? l.map((b) => `<a class="card item" href="${route(b)}"><span class="tag">${KIND[b.kind] ?? b.kind}</span> <b>${esc(b.title)}</b></a>`).join('') : `<p>${t('empty')}</p>`}` };
}

export async function quizView(di, _a, ctx) {
  return { html: `<h2>${t('quiz')}</h2><div id="qz"><p class="s">أسئلة مولّدة من بيانات الغزوات والخلفاء (مصدر ثانوي غير مراجع).</p><button class="btn" id="start">${t('quizStart')}</button></div>`,
    mount: (r) => { const box = r.querySelector('#qz'); const run = async () => { const qs = await di.generateQuiz.execute({ count: 8 }); let i = 0, score = 0;
      const show = () => { if (i >= qs.length) { box.innerHTML = `<div class="card"><h3>${t('quizScore')}: ${score} / ${qs.length}</h3><button class="btn" id="again">${t('again')}</button></div>`; box.querySelector('#again').onclick = run; return; }
        const q = qs[i]; box.innerHTML = `<div class="card"><div class="s">${i + 1} / ${qs.length}</div><h3>${esc(q.prompt)}</h3>${q.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}<div id="fb" class="s"></div></div>`;
        box.querySelectorAll('.opt').forEach((b) => b.onclick = () => { const ok = +b.dataset.k === q.answerIndex; if (ok) score++; box.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (+x.dataset.k === q.answerIndex) x.classList.add('ok'); }); if (!ok) b.classList.add('bad');
          box.querySelector('#fb').innerHTML = `${ok ? t('correct') : t('wrong')} ${sourceLine(q.source)} <button class="btn" id="nx">${t('next')}</button>`; box.querySelector('#nx').onclick = () => { i++; show(); }; }); };
      show(); }; r.querySelector('#start').onclick = run; } };
}

export async function sourcesView(di) {
  const s = await di.getSources.execute();
  return { html: `<h2>${t('sources')}</h2>${s.map((x) => `<div class="card"><b>${esc(x.name)}</b> <span class="tag">${x.type === 'primary' ? 'أصلي' : x.type === 'secondary' ? 'ثانوي' : 'بيانات'}</span>
    <div class="s">${esc(x.license)}</div>${x.note ? `<div class="s">${esc(x.note)}</div>` : ''}<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url)}</a></div>`).join('')}
    <div class="card"><h3>حدود هذه النسخة</h3><ul class="body"><li>المحتوى الديني يحتاج مراجعة متخصص قبل أي نشر.</li><li>درجة "صحيح" مبنية على أن الحديث في صحيح البخاري أو مسلم، لا حكم مستقل.</li><li>عناوين المواقف تلخيص من المطوّر.</li><li>تشكيل نص الهجرة من إعداد المطوّر.</li><li>الصوت آلي وليس قارئاً بشرياً.</li></ul></div>` };
}

export async function settingsView(di, _a, ctx) {
  const s = await di.getSettings.execute();
  const opt = (k, cur, items) => items.map(([v, l]) => `<button class="chip ${cur === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${l}</button>`).join('');
  return { html: `<h2>${t('settings')}</h2><div class="card"><h3>${t('theme')}</h3><div class="chips">${opt('theme', s.theme, [['auto', t('auto')], ['dark', t('dark')], ['light', t('light')]])}</div>
    <h3>${t('language')}</h3><div class="chips">${opt('lang', s.lang, [['ar', 'العربية'], ['en', 'English']])}</div>
    <h3>${t('fontSize')}</h3><div class="chips">${opt('fontScale', String(s.fontScale), [['0.9', 'A-'], ['1', 'A'], ['1.15', 'A+'], ['1.3', 'A++']])}</div></div>
    <p class="s">${t('ttsNote')}</p>`,
    mount: (r) => r.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', async () => { const v = b.dataset.k === 'fontScale' ? +b.dataset.v : b.dataset.v; const n = await di.updateSettings.execute({ [b.dataset.k]: v }); ctx.applySettings(n); ctx.rerender(); })) };
}
