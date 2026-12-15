/**
 * POLITIQUE DES LIENS EXTERNES — un seul endroit pour décider.
 * Par défaut, tout lien http(s) cliqué dans l'app est BLOQUÉ.
 * Ajoutez un domaine à OPEN_EXTERNALLY pour qu'il s'ouvre dans le navigateur du téléphone.
 * Les iframes de lecteur sont en plus sandboxées sans `allow-popups` (voir player.ts) :
 * les pop-ups publicitaires y sont donc bloqués.
 */
const OPEN_EXTERNALLY: string[] = [];

export function installLinkPolicy(): void {
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (!/^https?:$/.test(url.protocol) || url.origin === location.origin) return;
    e.preventDefault();
    if (OPEN_EXTERNALLY.some((d) => url.hostname === d || url.hostname.endsWith('.' + d))) {
      window.open(url.href, '_blank', 'noopener');
    }
  });
}
