import { registry } from './registry';
import type { CatalogQuery, MediaSummary } from './types';
import { errMsg, withTimeout } from './utils';

export interface CatalogResult {
  items: MediaSummary[];
  errors: { sourceId: string; name: string; message: string }[];
}

/** Interroge toutes les sources actives en parallèle. Une source en échec n'empêche jamais les autres. */
export async function fetchCatalog(q: CatalogQuery & { sourceId?: string } = {}): Promise<CatalogResult> {
  const targets = registry.enabled().filter(
    (a) => (!q.sourceId || a.id === q.sourceId) && (!q.kind || a.kinds.includes(q.kind)),
  );
  const settled = await Promise.allSettled(targets.map((a) => withTimeout(a.getCatalog(q), 8000, 'Source trop lente')));
  const items: MediaSummary[] = [];
  const errors: CatalogResult['errors'] = [];
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') items.push(...r.value);
    else errors.push({ sourceId: targets[i].id, name: targets[i].name, message: errMsg(r.reason) });
  });
  return { items, errors };
}
