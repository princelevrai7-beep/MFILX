import { favorites, history } from '../../core/storage';
import { esc } from '../../core/utils';
import { card, emptyState } from '../components';
import { icon } from '../icons';
import type { ViewCtx } from '../router';

let tab: 'fav' | 'hist' = 'fav';

export function renderLibrary({ root }: ViewCtx): void {
  const draw = () => {
    const favs = favorites.all();
    const hist = history.all();
    root.innerHTML =
      `<div class="phead"><h1 class="ptitle">Bibliothèque</h1><button class="round" data-act="sources" aria-label="Sources">${icon('gear')}</button></div>` +
      `<div class="seg"><button class="${tab === 'fav' ? 'on' : ''}" data-t="fav">Favoris (${favs.length})</button><button class="${tab === 'hist' ? 'on' : ''}" data-t="hist">Historique (${hist.length})</button></div>` +
      (tab === 'fav'
        ? favs.length ? `<div class="grid">${favs.map((m) => card(m)).join('')}</div>` : emptyState('Aucun favori', 'Touchez « Favori » sur une fiche pour la retrouver ici.')
        : hist.length ? `<ul class="hist">${hist.map((h) =>
          `<li><div class="hrow" role="button" data-open="${esc(h.ref.sourceId)}" data-id="${esc(h.ref.id)}" data-kind="${h.kind}">` +
          `<img src="${esc(h.poster)}" alt=""><div><p class="ct">${esc(h.title)}</p><p class="cs">${esc(h.label)}</p></div></div>` +
          `<button class="round sm" data-rm="${esc(h.ref.sourceId)}|${esc(h.ref.id)}" aria-label="Retirer">${icon('close', 16)}</button></li>`).join('')}</ul>`
          : emptyState('Rien à reprendre', 'Votre progression apparaîtra ici dès le premier épisode lancé.'));
    root.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t as typeof tab; draw(); }));
    root.querySelectorAll<HTMLElement>('[data-rm]').forEach((b) => b.addEventListener('click', () => {
      const [sourceId, id] = b.dataset.rm!.split('|'); history.remove({ sourceId, id }); draw();
    }));
  };
  draw();
}
