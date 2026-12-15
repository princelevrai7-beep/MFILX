import type { SourceAdapter } from './types';
import { prefs } from './storage';
import { errMsg, withTimeout } from './utils';

export interface SourceHealth { ok: boolean; ms?: number; error?: string; at: number }

class SourceRegistry {
  private adapters = new Map<string, SourceAdapter>();
  private healthMap = new Map<string, SourceHealth>();

  register(a: SourceAdapter): void {
    if (this.adapters.has(a.id)) throw new Error(`Source déjà enregistrée : ${a.id}`);
    this.adapters.set(a.id, a);
  }
  all = () => [...this.adapters.values()];
  get = (id: string) => this.adapters.get(id);
  isEnabled = (id: string) => !prefs.disabledSources().includes(id);
  enabled = () => this.all().filter((a) => this.isEnabled(a.id));
  setEnabled(id: string, on: boolean): void {
    const off = new Set(prefs.disabledSources());
    if (on) off.delete(id); else off.add(id);
    prefs.setDisabledSources([...off]);
  }
  health = (id: string) => this.healthMap.get(id);

  async test(id: string): Promise<SourceHealth> {
    const a = this.adapters.get(id);
    const t0 = performance.now();
    let h: SourceHealth;
    try {
      if (!a) throw new Error('Source inconnue');
      await withTimeout(a.ping(), 6000, 'Aucune réponse en 6 s');
      h = { ok: true, ms: Math.round(performance.now() - t0), at: Date.now() };
    } catch (e) {
      h = { ok: false, error: errMsg(e), at: Date.now() };
    }
    this.healthMap.set(id, h);
    return h;
  }
}
export const registry = new SourceRegistry();
