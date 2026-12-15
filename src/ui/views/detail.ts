import { favorites, history } from '../../core/storage';
import { registry } from '../../core/registry';
import { KIND_LABEL, STATUS_LABEL, type MediaDetails, type MediaKind, type MediaRef, type Season } from '../../core/types';
import { errMsg, esc, seasonKey, withTimeout } from '../../core/utils';
import { toast } from '../components';
import { icon } from '../icons';
import { openPlayer } from '../player';
import type { ViewCtx } from '../router';

export async function renderDetail({ root, alive }: ViewCtx, ref: MediaRef, kind: MediaKind): Promise<void> {
  root.innerHTML = `<div class="backdrop sk"></div><div class="pad"><p class="sk line"></p><p class="sk line short"></p></div>`;
  let d: MediaDetails;
  try {
    const src = registry.get(ref.sourceId);
    if (!src) throw new Error('Source introuvable ou supprimée');
    d = await withTimeout(src.getDetails(ref.id, kind), 10000, 'La source met trop de temps à répondre');
  } catch (e) {
    if (!alive()) return;
    root.innerHTML = `<div class="empty"><p class="et">Impossible de charger la fiche</p><p>${esc(errMsg(e))}</p>` +
      `<button class="btn" data-act="back">Retour</button></div>`;
    return;
  }
  if (!alive()) return;

  const saved = history.get(ref);
  const versions = [...new Set(d.seasons.map((s) => s.version).filter((v): v is string => !!v))];
  let version = versions.includes(saved?.seasonKey.split('-')[1] ?? '') ? saved!.seasonKey.split('-')[1] : versions[0];
  const inVersion = () => d.seasons.filter((s) => s.version === version);
  let season: Season = d.seasons.find((s) => seasonKey(s) === saved?.seasonKey) ?? inVersion()[0] ?? d.seasons[0];

  const play = (s: Season, epId: string) => { const ep = s.episodes.find((e) => e.id === epId); if (ep) openPlayer(d, s, ep); };

  function draw(): void {
    const fav = favorites.has(d);
    const isMovie = d.kind === 'movie';
    const resumeEp = saved && season && saved.seasonKey === seasonKey(season) ? saved.episodeId : null;
    root.innerHTML =
      `<div class="backdrop" style="background-image:url('${esc(d.backdrop)}')"><div class="shade"></div>` +
      `<button class="round" data-act="back" aria-label="Retour">${icon('back')}</button></div>` +
      `<div class="pad"><h1 class="dtitle">${esc(d.title)}</h1>` +
      `<p class="meta">${KIND_LABEL[d.kind]} · ${d.year || '—'} · ${STATUS_LABEL[d.status]} · ${esc(registry.get(d.sourceId)?.name ?? d.sourceId)}</p>` +
      `<p class="meta">${esc(d.genres.join(', '))}</p>` +
      `<div class="actions"><button class="btn primary" id="go">${icon('play', 18)} ${saved ? 'Reprendre' : 'Lecture'}</button>` +
      `<button class="btn${fav ? ' on' : ''}" id="fav">${icon('heart', 18)} ${fav ? 'Dans mes favoris' : 'Favori'}</button></div>` +
      `<p class="syn">${esc(d.synopsis)}</p>` +
      (isMovie ? '' :
        (versions.length > 1 ? `<div class="chips">${versions.map((v) => `<button class="chip${v === version ? ' on' : ''}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : '') +
        (inVersion().length > 1 || (!versions.length && d.seasons.length > 1)
          ? `<div class="chips">${(versions.length ? inVersion() : d.seasons).map((s) => `<button class="chip${s === season ? ' on' : ''}" data-s="${esc(seasonKey(s))}">${esc(s.label)}</button>`).join('')}</div>` : '') +
        `<ul class="eps">${season.episodes.map((e) =>
          `<li><button class="ep${e.id === resumeEp ? ' cur' : ''}" data-ep="${esc(e.id)}"><span class="n">${e.number}</span><span class="t">${esc(e.title)}</span><span class="d">${esc(e.duration ?? '')}</span>${icon('play', 16)}</button></li>`).join('')}</ul>`) +
      `</div>`;

    root.querySelector('#go')!.addEventListener('click', () => {
      const s = d.seasons.find((x) => seasonKey(x) === saved?.seasonKey) ?? season;
      play(s, saved?.episodeId ?? s.episodes[0].id);
    });
    root.querySelector('#fav')!.addEventListener('click', () => { toast(favorites.toggle(d) ? 'Ajouté aux favoris' : 'Retiré des favoris'); draw(); });
    root.querySelectorAll<HTMLElement>('[data-v]').forEach((b) => b.addEventListener('click', () => { version = b.dataset.v!; season = inVersion()[0]; draw(); }));
    root.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => b.addEventListener('click', () => { season = d.seasons.find((s) => seasonKey(s) === b.dataset.s) ?? season; draw(); }));
    root.querySelectorAll<HTMLElement>('[data-ep]').forEach((b) => b.addEventListener('click', () => play(season, b.dataset.ep!)));
  }
  draw();
}
