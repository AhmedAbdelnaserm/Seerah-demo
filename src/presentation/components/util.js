import { t } from '../i18n/index.js';
import { icon } from './icons.js';
export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const gradeBadge = (g) => !g ? '' : `<span class="badge ${esc(g.level)}" title="${esc(g.basis)}">${icon(g.level === 'unverified' ? 'alert' : 'check', { size: 14 })}${esc(g.label)}</span>`;
export const sourceLine = (s) => !s ? '' : `<div class="src">${t('source')}: ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}${s.reference ? ` · ${esc(s.reference)}` : ''}${s.verifyUrl ? ` · <a href="${esc(s.verifyUrl)}" target="_blank" rel="noopener">${t('verifyAt')}</a>` : ''}</div>`;
export const bmBtn = (kind, id, title, on) => `<button class="bm ${on ? 'on' : ''}" data-bm data-kind="${esc(kind)}" data-id="${esc(id)}" data-title="${esc(title)}" aria-pressed="${on ? 'true' : 'false'}">${icon('star', { size: 16, fill: on })} <span>${on ? t('bookmarked') : t('bookmark')}</span></button>`;
export async function bindBookmarks(root, di) {
  root.querySelectorAll('[data-bm]').forEach((b) => b.addEventListener('click', async (e) => {
    e.preventDefault(); e.stopPropagation();
    const on = await di.toggleBookmark.execute({ kind: b.dataset.kind, id: b.dataset.id, title: b.dataset.title });
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.innerHTML = `${icon('star', { size: 16, fill: on })} <span>${on ? t('bookmarked') : t('bookmark')}</span>`;
  }));
}
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const back = (href, label) => `<a class="back" href="${href}">${icon('chevR', { size: 18 })} ${label ?? t('backTo')}</a>`;
