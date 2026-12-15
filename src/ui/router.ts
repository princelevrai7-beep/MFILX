import type { MediaKind, MediaRef } from '../core/types';

export type Route =
  | { name: 'home' }
  | { name: 'catalog'; kind: MediaKind | 'all' }
  | { name: 'library' }
  | { name: 'sources' }
  | { name: 'detail'; ref: MediaRef; kind: MediaKind };

export type NavReason = 'push' | 'back' | 'reset' | 'refresh';
export interface ViewCtx { root: HTMLElement; alive: () => boolean }

/** Pile de navigation maison + pile d'« overlays » (lecteur) : le bouton Retour Android les dépile dans l'ordre. */
class Nav {
  private stack: Route[] = [{ name: 'home' }];
  private overlays: Array<() => void> = [];
  private listeners = new Set<(r: NavReason) => void>();

  get current(): Route { return this.stack[this.stack.length - 1]; }
  get root(): Route { return this.stack[0]; }
  listen(cb: (r: NavReason) => void) { this.listeners.add(cb); }
  private emit(r: NavReason) { this.listeners.forEach((cb) => cb(r)); }

  push(r: Route) { this.stack.push(r); this.emit('push'); }
  reset(r: Route) { this.stack = [r]; this.emit('reset'); }
  refresh() { this.emit('refresh'); }

  addOverlay(close: () => void) { this.overlays.push(close); }
  removeOverlay(close: () => void) { this.overlays = this.overlays.filter((c) => c !== close); }

  /** Renvoie false si l'app doit se fermer. */
  back(): boolean {
    const top = this.overlays[this.overlays.length - 1];
    if (top) { top(); return true; }
    if (this.stack.length > 1) { this.stack.pop(); this.emit('back'); return true; }
    if (this.stack[0].name !== 'home') { this.reset({ name: 'home' }); return true; }
    return false;
  }
}
export const nav = new Nav();
