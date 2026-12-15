import type { MediaKind, MediaRef, MediaSummary } from './types';
import { refKey } from './utils';

const read = <T>(k: string, fallback: T): T => {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } };

export const favorites = {
  all: () => read<MediaSummary[]>('mflix.favorites', []),
  has: (r: MediaRef) => favorites.all().some((m) => refKey(m) === refKey(r)),
  /** Retourne true si le média est maintenant en favori. */
  toggle(m: MediaSummary): boolean {
    const list = favorites.all();
    const i = list.findIndex((x) => refKey(x) === refKey(m));
    if (i >= 0) { list.splice(i, 1); write('mflix.favorites', list); return false; }
    list.unshift(m); write('mflix.favorites', list); return true;
  },
};

export interface HistoryEntry {
  ref: MediaRef; kind: MediaKind; title: string; poster: string;
  seasonKey: string; episodeId: string; label: string; position: number; updatedAt: number;
}
const HKEY = 'mflix.history';
export const history = {
  all: () => Object.values(read<Record<string, HistoryEntry>>(HKEY, {})).sort((a, b) => b.updatedAt - a.updatedAt),
  recent: (n: number) => history.all().slice(0, n),
  get: (r: MediaRef) => read<Record<string, HistoryEntry>>(HKEY, {})[refKey(r)],
  save(e: HistoryEntry) { const all = read<Record<string, HistoryEntry>>(HKEY, {}); all[refKey(e.ref)] = e; write(HKEY, all); },
  remove(r: MediaRef) { const all = read<Record<string, HistoryEntry>>(HKEY, {}); delete all[refKey(r)]; write(HKEY, all); },
};

export const prefs = {
  disabledSources: () => read<string[]>('mflix.disabledSources', []),
  setDisabledSources: (ids: string[]) => write('mflix.disabledSources', ids),
};
