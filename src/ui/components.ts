import { KIND_LABEL, type MediaSummary } from '../core/types';
import { esc } from '../core/utils';

export const card = (m: MediaSummary, badge = ''): string =>
  `<div class="card" role="button" data-open="${esc(m.sourceId)}" data-id="${esc(m.id)}" data-kind="${m.kind}">` +
  `<div class="poster"><img src="${esc(m.poster)}" alt="" loading="lazy" decoding="async"><span class="tag">${KIND_LABEL[m.kind]}</span>${badge}</div>` +
  `<p class="ct">${esc(m.title)}</p><p class="cs">${m.year || '—'}${m.rating ? ` · ★ ${m.rating.toFixed(1)}` : ''}</p></div>`;

export const section = (title: string, inner: string, scroll = true) =>
  `<section class="sec"><h2>${esc(title)}</h2><div class="${scroll ? 'hscroll' : 'grid'}">${inner}</div></section>`;

const skCard = '<div class="card"><div class="poster sk"></div><p class="ct sk line"></p><p class="cs sk line short"></p></div>';
export const skeletons = (n = 6) => skCard.repeat(n);

export const notice = (html: string) => `<div class="notice">${html}</div>`;
export const emptyState = (title: string, hint: string) =>
  `<div class="empty"><p class="et">${esc(title)}</p><p>${esc(hint)}</p></div>`;

let toastTimer: number | undefined;
export function toast(msg: string): void {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.append(el); }
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el?.classList.remove('on'), 2400);
}
