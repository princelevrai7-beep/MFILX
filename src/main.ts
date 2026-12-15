import './styles.css';
import { App } from '@capacitor/app';
import { registerSources } from './sources';
import { icon, type IconName } from './ui/icons';
import { installLinkPolicy } from './ui/links';
import { nav, type NavReason, type Route, type ViewCtx } from './ui/router';
import { renderCatalog } from './ui/views/catalog';
import { renderDetail } from './ui/views/detail';
import { renderHome } from './ui/views/home';
import { renderLibrary } from './ui/views/library';
import { renderSources } from './ui/views/sources';

registerSources();
installLinkPolicy();

const TABS: { id: string; label: string; icon: IconName; route: Route }[] = [
  { id: 'home', label: 'Accueil', icon: 'home', route: { name: 'home' } },
  { id: 'anime', label: 'Animés', icon: 'anime', route: { name: 'catalog', kind: 'anime' } },
  { id: 'series', label: 'Séries', icon: 'series', route: { name: 'catalog', kind: 'series' } },
  { id: 'movie', label: 'Films', icon: 'movie', route: { name: 'catalog', kind: 'movie' } },
  { id: 'library', label: 'Perso', icon: 'library', route: { name: 'library' } },
];

document.getElementById('app')!.innerHTML =
  `<header class="top"><span class="logo"><img src="/logo.png" alt="">mflix</span><button class="round" data-act="search" aria-label="Rechercher">${icon('search')}</button></header>` +
  `<main id="view"></main>` +
  `<nav class="tabs">${TABS.map((t) => `<button data-tab="${t.id}">${icon(t.icon)}<span>${t.label}</span></button>`).join('')}</nav>`;

const view = document.getElementById('view')!;
let token = 0;

function render(reason: NavReason): void {
  const route = nav.current;
  const my = ++token;
  const scroll = view.scrollTop;
  const root = document.createElement('div');
  root.className = 'screen';
  view.replaceChildren(root);
  const ctx: ViewCtx = { root, alive: () => my === token };
  switch (route.name) {
    case 'home': void renderHome(ctx); break;
    case 'catalog': renderCatalog(ctx, route.kind); break;
    case 'library': renderLibrary(ctx); break;
    case 'sources': renderSources(ctx); break;
    case 'detail': void renderDetail(ctx, route.ref, route.kind); break;
  }
  view.scrollTop = reason === 'refresh' ? scroll : 0;

  const r = nav.root;
  const active = r.name === 'catalog' ? (r.kind === 'all' ? '' : r.kind) : r.name;
  document.querySelectorAll<HTMLElement>('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === active));
  document.querySelector('.top')!.classList.toggle('hide', route.name === 'detail');
}
nav.listen(render);

document.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('[data-open],[data-tab],[data-act]');
  if (!t) return;
  if (t.dataset.open) {
    nav.push({ name: 'detail', ref: { sourceId: t.dataset.open, id: t.dataset.id! }, kind: t.dataset.kind as 'anime' | 'series' | 'movie' });
  } else if (t.dataset.tab) {
    const tab = TABS.find((x) => x.id === t.dataset.tab);
    if (tab) nav.reset(tab.route);
  } else if (t.dataset.act === 'search') nav.push({ name: 'catalog', kind: 'all' });
  else if (t.dataset.act === 'back') nav.back();
  else if (t.dataset.act === 'sources') nav.push({ name: 'sources' });
});

// Bouton Retour Android : ferme le lecteur → revient en arrière → retourne à l'accueil → quitte.
void App.addListener('backButton', () => { if (!nav.back()) void App.exitApp(); });

render('reset');
