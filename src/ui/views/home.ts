import { fetchCatalog } from '../../core/catalog';
import { history } from '../../core/storage';
import { KIND_LABEL } from '../../core/types';
import { esc } from '../../core/utils';
import { card, notice, section, skeletons } from '../components';
import { icon } from '../icons';
import type { ViewCtx } from '../router';

export async function renderHome({ root, alive }: ViewCtx): Promise<void> {
  root.innerHTML = `<div class="hero sk"></div><section class="sec"><div class="hscroll">${skeletons(5)}</div></section>`;
  const { items, errors } = await fetchCatalog();
  if (!alive()) return;

  // Une même œuvre peut exister dans plusieurs sources : on n'affiche que la mieux notée sur l'accueil.
  const seen = new Set<string>();
  const unique = items.filter((m) => !seen.has(m.kind + m.title) && !!seen.add(m.kind + m.title));
  const trending = [...unique].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const fresh = [...unique].sort((a, b) => b.year - a.year).slice(0, 10);
  const top = trending[0];
  const resume = history.recent(10);

  let html = '';
  if (errors.length) html += notice(`${errors.length} source(s) n'ont pas répondu : ${errors.map((e) => esc(e.name)).join(', ')}.`);
  if (top) {
    html += `<div class="hero" style="background-image:url('${esc(top.poster)}')"><div class="shade"></div><div class="herotxt">` +
      `<span class="pill">${KIND_LABEL[top.kind]} · ★ ${top.rating?.toFixed(1)}</span><h1>${esc(top.title)}</h1>` +
      `<p>${esc(top.genres.join(', '))}</p><button class="btn primary" data-open="${esc(top.sourceId)}" data-id="${esc(top.id)}" data-kind="${top.kind}">${icon('play', 18)} Voir la fiche</button></div></div>`;
  }
  if (resume.length) {
    html += section('Reprendre la lecture', resume.map((h) =>
      `<div class="card wide" role="button" data-open="${esc(h.ref.sourceId)}" data-id="${esc(h.ref.id)}" data-kind="${h.kind}">` +
      `<div class="poster"><img src="${esc(h.poster)}" alt="" loading="lazy"></div>` +
      `<p class="ct">${esc(h.title)}</p><p class="cs">${esc(h.label)}</p></div>`).join(''));
  }
  html += `<div class="tiles">${(['anime', 'series', 'movie'] as const).map((k) =>
    `<button class="tile" data-tab="${k}">${icon(k, 24)}<span>${KIND_LABEL[k]}s</span></button>`).join('')}</div>`;
  html += section('Tendances', trending.slice(0, 10).map((m) => card(m)).join(''));
  for (const k of ['anime', 'series', 'movie'] as const) {
    const list = unique.filter((m) => m.kind === k).slice(0, 14);
    if (list.length) html += section(`${KIND_LABEL[k]}s populaires`, list.map((m) => card(m)).join(''));
  }
  html += section('Nouveautés', fresh.map((m) => card(m)).join(''));
  root.innerHTML = html;
}
