import { ScreenOrientation } from '@capacitor/screen-orientation';
import { fetchCatalog } from '../core/catalog';
import { registry } from '../core/registry';
import { history } from '../core/storage';
import type { Episode, MediaDetails, PlayerOption, Season } from '../core/types';
import { errMsg, esc, norm, seasonKey, withTimeout } from '../core/utils';
import { toast } from './components';
import { icon } from './icons';
import { nav } from './router';

const LOAD_TIMEOUT_MS = 10000;

/**
 * Lecteur plein écran (overlay). Gère : choix du lecteur, épisode précédent/suivant, plein écran + rotation,
 * sauvegarde de progression, et fallback propre (lecteur suivant / réessayer / autre source) sans jamais planter.
 */
export function openPlayer(details: MediaDetails, season: Season, episode: Episode): void {
  let cur = { source: details.sourceId, id: details.id, details, season, episode };
  let players: PlayerOption[] = [];
  let idx = 0;
  let timer: number | undefined;
  let saveTick = 0;
  let run = 0; // invalide les chargements obsolètes

  const el = document.createElement('div');
  el.className = 'player';
  el.innerHTML =
    `<div class="ptop"><button class="round" data-p="close" aria-label="Fermer">${icon('close')}</button><div class="grow"><p class="ct" id="pt"></p><p class="cs" id="ps"></p></div></div>` +
    `<div class="stage" id="stage"></div>` +
    `<div class="pbar"><button class="btn" data-p="prev">${icon('prev', 18)} Précédent</button>` +
    `<button class="round" data-p="full" aria-label="Plein écran">${icon('full')}</button>` +
    `<button class="btn" data-p="next">Suivant ${icon('next', 18)}</button></div>` +
    `<div class="chips" id="pl"></div>`;
  document.body.append(el);
  const $ = <T extends HTMLElement>(id: string) => el.querySelector<T>(id)!;
  const stage = $('#stage');

  const playlist = () => {
    const d = cur.details;
    return d.seasons.filter((s) => s.version === cur.season.version).flatMap((s) => s.episodes.map((e) => ({ s, e })));
  };
  const position = () => playlist().findIndex((x) => x.e.id === cur.episode.id && x.s === cur.season);
  const label = () => (cur.details.kind === 'movie' ? 'Film' : `${cur.season.label}${cur.season.version ? ' ' + cur.season.version : ''} · Épisode ${cur.episode.number}`);

  function clear(): void { run++; clearTimeout(timer); stage.replaceChildren(); }

  function fail(message: string): void {
    clearTimeout(timer);
    stage.innerHTML =
      `<div class="fail"><p class="et">Lecture impossible</p><p>${esc(message)}</p><div class="actions">` +
      (idx + 1 < players.length ? `<button class="btn primary" data-p="nextplayer">Essayer ${esc(players[idx + 1].label)}</button>` : '') +
      `<button class="btn" data-p="retry">${icon('retry', 16)} Réessayer</button>` +
      `<button class="btn" data-p="altsource">Changer de source</button></div></div>`;
  }

  function select(i: number): void {
    clear();
    idx = i;
    const my = run;
    const p = players[i];
    $('#pl').innerHTML = players.map((x, k) => `<button class="chip${k === i ? ' on' : ''}" data-p="pick" data-i="${k}">${esc(x.label)}</button>`).join('');
    stage.innerHTML = '<div class="spin"></div>';
    timer = window.setTimeout(() => run === my && fail('Le lecteur ne répond pas. Essayez-en un autre.'), LOAD_TIMEOUT_MS);
    const ok = () => { if (run !== my) return; clearTimeout(timer); stage.querySelector('.spin')?.remove(); };
    const bad = () => run === my && fail('Ce lecteur a échoué au chargement.');

    if (p.type === 'embed') {
      const f = document.createElement('iframe');
      // Pas de allow-popups ni allow-top-navigation : l'iframe ne peut ni ouvrir de pop-up ni rediriger l'app.
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-forms');
      f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
      f.allowFullscreen = true;
      f.referrerPolicy = 'no-referrer';
      f.onload = ok; f.onerror = bad; f.src = p.url;
      stage.append(f);
    } else {
      const v = document.createElement('video');
      v.controls = true; v.playsInline = true; v.autoplay = true; v.preload = 'metadata';
      v.onloadeddata = () => { ok(); const h = history.get({ sourceId: cur.source, id: cur.id }); if (h && h.episodeId === cur.episode.id && h.position > 5) v.currentTime = h.position; };
      v.onerror = bad;
      v.ontimeupdate = () => { if (Date.now() - saveTick > 5000) { saveTick = Date.now(); save(v.currentTime); } };
      v.src = p.url;
      stage.append(v);
    }
  }

  function save(position = 0): void {
    const d = cur.details;
    history.save({
      ref: { sourceId: cur.source, id: cur.id }, kind: d.kind, title: d.title, poster: d.poster,
      seasonKey: seasonKey(cur.season), episodeId: cur.episode.id, label: label(), position, updatedAt: Date.now(),
    });
  }

  async function load(): Promise<void> {
    clear();
    const my = run;
    $('#pt').textContent = cur.details.title;
    $('#ps').textContent = label();
    const pos = position(); const list = playlist();
    el.querySelector<HTMLButtonElement>('[data-p=prev]')!.disabled = pos <= 0;
    el.querySelector<HTMLButtonElement>('[data-p=next]')!.disabled = pos < 0 || pos >= list.length - 1;
    stage.innerHTML = '<div class="spin"></div>';
    save(0);
    try {
      const src = registry.get(cur.source);
      if (!src) throw new Error('Source introuvable');
      if (src.metadataOnly) {
        if (await altSource()) return; // altSource relance load() sur la source qui a un lecteur
        throw new Error('Ce catalogue ne fournit pas de lecteur et aucune de vos sources ne propose ce titre. Ajoutez une source dans src/sources.');
      }
      players = await withTimeout(src.getPlayers(cur.id, cur.episode.id), 9000, 'La source ne répond pas');
      if (run !== my) return;
      if (!players.length) throw new Error('Aucun lecteur disponible pour cet épisode');
      select(0);
    } catch (e) {
      if (run !== my) return;
      players = []; $('#pl').innerHTML = '';
      fail(errMsg(e));
    }
  }

  /** Cherche la même œuvre dans une autre source active et bascule dessus à l'identique (saison/épisode). */
  async function altSource(): Promise<boolean> {
    toast('Recherche dans les autres sources…');
    const { items } = await fetchCatalog({ kind: cur.details.kind, query: cur.details.title });
    const tried = new Set([cur.source]);
    const cand = items.find((m) => !tried.has(m.sourceId) && !registry.get(m.sourceId)?.metadataOnly && norm(m.title) === norm(cur.details.title));
    if (!cand) { toast('Aucune autre source ne propose ce titre'); return false; }
    try {
      const d = await withTimeout(registry.get(cand.sourceId)!.getDetails(cand.id, cand.kind), 10000);
      const s = d.seasons.find((x) => x.number === cur.season.number && x.version === cur.season.version) ?? d.seasons.find((x) => x.number === cur.season.number) ?? d.seasons[0];
      const e = s.episodes.find((x) => x.number === cur.episode.number) ?? s.episodes[0];
      cur = { source: d.sourceId, id: d.id, details: d, season: s, episode: e };
      void load();
      return true;
    } catch (e) { toast(`Autre source indisponible : ${errMsg(e)}`); return false; }
  }

  const step = (delta: number) => {
    const list = playlist(); const n = list[position() + delta];
    if (n) { cur = { ...cur, season: n.s, episode: n.e }; void load(); }
  };

  async function toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch { toast('Plein écran indisponible sur ce lecteur'); }
  }
  const onFs = async () => {
    try {
      if (document.fullscreenElement) await ScreenOrientation.lock({ orientation: 'landscape' });
      else await ScreenOrientation.unlock();
    } catch { /* navigateur de bureau : pas de verrouillage d'orientation */ }
  };
  document.addEventListener('fullscreenchange', onFs);

  function close(): void {
    clear();
    document.removeEventListener('fullscreenchange', onFs);
    if (document.fullscreenElement) void document.exitFullscreen();
    void ScreenOrientation.unlock().catch(() => undefined);
    nav.removeOverlay(close);
    el.remove();
    nav.refresh(); // met à jour « Reprendre » sur la fiche
  }
  nav.addOverlay(close);

  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p]');
    if (!b) return;
    switch (b.dataset.p) {
      case 'close': close(); break;
      case 'prev': step(-1); break;
      case 'next': step(1); break;
      case 'full': void toggleFullscreen(); break;
      case 'pick': select(Number(b.dataset.i)); break;
      case 'nextplayer': select(idx + 1); break;
      case 'retry': void load(); break;
      case 'altsource': void altSource(); break;
    }
  });
  void load();
}
