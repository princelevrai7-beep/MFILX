import { Capacitor, CapacitorHttp } from '@capacitor/core';

export interface HttpOptions { headers?: Record<string, string>; params?: Record<string, string> }

/**
 * Client HTTP à utiliser dans vos adaptateurs.
 * - Sur Android (APK) : requête NATIVE via CapacitorHttp → pas de contrainte CORS.
 * - Dans le navigateur (`npm run dev`) : fetch classique, donc soumis au CORS.
 *   Si besoin en dev, remplacez `fetch(u…)` par un appel vers votre propre proxy.
 */
export const http = {
  async getText(url: string, opts: HttpOptions = {}): Promise<string> {
    if (Capacitor.isNativePlatform()) {
      const r = await CapacitorHttp.get({ url, headers: opts.headers, params: opts.params, responseType: 'text' });
      if (r.status >= 400) throw new Error(`HTTP ${r.status}`);
      return typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
    }
    const u = new URL(url);
    Object.entries(opts.params ?? {}).forEach(([k, v]) => u.searchParams.set(k, v));
    const r = await fetch(u, { headers: opts.headers });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  },
  async getJson<T>(url: string, opts: HttpOptions = {}): Promise<T> {
    return JSON.parse(await this.getText(url, opts)) as T;
  },
  async postJson<T>(url: string, body: unknown, opts: HttpOptions = {}): Promise<T> {
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json', ...opts.headers };
    if (Capacitor.isNativePlatform()) {
      const r = await CapacitorHttp.post({ url, headers, data: body });
      if (r.status >= 400) throw new Error(`HTTP ${r.status}`);
      return (typeof r.data === 'string' ? JSON.parse(r.data) : r.data) as T;
    }
    const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  },
  /** Pratique pour parser du HTML : `http.getHtml(url).then(d => d.querySelectorAll('.item'))` */
  async getHtml(url: string, opts: HttpOptions = {}): Promise<Document> {
    return new DOMParser().parseFromString(await this.getText(url, opts), 'text/html');
  },
};
