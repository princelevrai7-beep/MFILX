import { fetchCatalog } from '../../core/catalog';
import { GENRES } from '../../core/genres';
import { registry } from '../../core/registry';
import { KIND_LABEL, STATUS_LABEL, type CatalogQuery, type MediaKind, type MediaStatus, type MediaSummary } from '../../core/types';
import { esc } from '../../core/utils';
import { card, emptyState, notice, skeletons } from '../components';
import { icon } from '../icons';
import type { ViewCtx } from '../router';

const TITLES = { anime: 'Animés', series: 'Séries', movie: 'Films', all: 'Recherche' } as const;

export function renderCatalog({ root, alive }: ViewCtx, kind: MediaKind | 'all'): void {
  const f: { kind: MediaKind | 'all'; query: string; genre: string; status: string; source: string } =
    { kind, query: '', genre: '', status: '', source: '' };

  const opt = (v: string, label: string, cur: string) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
  root.innerHTML =
    `<h1 class="ptitle">${TITLES[kind]}</h1>` +
    `<div class="searchbar">${icon('search', 18)}<input id="q" type="search" placeholder="Rechercher un titre…" enterkeyhint="search" autocomplete="off"></div>` +
    `<div class="filters">` +
    (kind === 'all' ? `<select id="fk">${opt('all', 'Toutes catégories', 'all')}${(['anime', 'series', 'movie'] as const).map((k) => opt(k, KIND_LABEL[k] + 's', '')).join('')}</select>` : '') +
    `<select id="fg">${opt('', 'Tous genres', '')}${GENRES.map((g) => opt(g, g, '')).join('')}</select>` +
    `<select id="fs">${opt('', 'Tous statuts', '')}${(['ongoing', 'finished'] as const).map((s) => opt(s, STATUS_LABEL[s], '')).join('')}</select>` +
    `<select id="fo">${opt('', 'Toutes sources', '')}${registry.enabled().map((a) => opt(a.id, a.name, '')).join('')}</select></div>` +
    `<div id="res"></div>`;

  const res = root.querySelector<HTMLElement>('#res')!;
  const cards = (items: MediaSummary[]) =>
    items.map((m) => card(m, `<span class="src">${esc(registry.get(m.sourceId)?.name ?? m.sourceId)}</span>`)).join('');
  let seq = 0;
  let page = 1;

  async function load(more = false): Promise<void> {
    const my = ++seq;
    const btn = res.querySelector<HTMLButtonElement>('#more');
    if (more) { page++; if (btn) btn.disabled = true; } else { page = 1; res.innerHTML = `<div class="grid">${skeletons(6)}</div>`; }
    const q: CatalogQuery & { sourceId?: string } = {
      kind: f.kind === 'all' ? undefined : f.kind, query: f.query || undefined, genre: f.genre || undefined,
      status: (f.status || undefined) as MediaStatus | undefined, sourceId: f.source || undefined, page,
    };
    const { items, errors } = await fetchCatalog(q);
    if (!alive() || my !== seq) return;
    if (more) {
      res.querySelector('#g')?.insertAdjacentHTML('beforeend', cards(items));
      if (!items.length) res.querySelector('.morewrap')?.remove(); else if (btn) btn.disabled = false;
      return;
    }
    const warn = errors.length ? notice(`Sans réponse : ${errors.map((e) => esc(e.name)).join(', ')}.`) : '';
    res.innerHTML = warn + (items.length
      ? `<div class="grid" id="g">${cards(items)}</div><div class="morewrap"><button class="btn" id="more">Charger plus</button></div>`
      : emptyState('Aucun résultat', 'Essayez un autre titre ou retirez un filtre.'));
  }

  res.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('#more')) void load(true); });
  let timer: number | undefined;
  root.querySelector('#q')!.addEventListener('input', (e) => {
    f.query = (e.target as HTMLInputElement).value;
    clearTimeout(timer); timer = window.setTimeout(() => void load(), 350);
  });
  const bind = (id: string, key: 'kind' | 'genre' | 'status' | 'source') =>
    root.querySelector(id)?.addEventListener('change', (e) => { (f as Record<string, string>)[key] = (e.target as HTMLSelectElement).value; void load(); });
  bind('#fk', 'kind'); bind('#fg', 'genre'); bind('#fs', 'status'); bind('#fo', 'source');
  void load();
}
