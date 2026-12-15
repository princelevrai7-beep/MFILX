import type {
  CatalogQuery, Episode, MediaDetails, MediaKind, MediaStatus, MediaSummary, PlayerOption, Season, SourceAdapter,
} from '../../core/types';
import { sleep } from '../../core/utils';
import { art, demoEmbed } from './art';

/** [titre, type, année, genres (séparés par /), statut, note] */
export type Seed = [string, MediaKind, number, string, MediaStatus, number];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const hueOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

/**
 * Base commune des sources FACTICES. Ne copiez pas ce fichier pour une vraie source :
 * partez de `../_TemplateSource.ts`.
 */
export abstract class MockSource implements SourceAdapter {
  abstract readonly id: string;
  abstract readonly name: string;
  protected abstract seeds: Seed[];
  /** Les épisodes dont l'id se termine par ce motif font échouer les lecteurs (démo du fallback). */
  protected failOn?: RegExp;
  protected badSecondPlayer = false;

  get kinds(): MediaKind[] { return [...new Set(this.seeds.map((s) => s[1]))]; }

  private summary(s: Seed): MediaSummary {
    return {
      sourceId: this.id, id: slug(s[0]), kind: s[1], title: s[0], year: s[2],
      genres: s[3].split('/'), status: s[4], rating: s[5], poster: art(s[0], hueOf(s[0])),
    };
  }

  async getCatalog(q: CatalogQuery): Promise<MediaSummary[]> {
    await sleep(250 + Math.random() * 450);
    if ((q.page ?? 1) > 1) return [];
    const needle = q.query?.trim().toLowerCase();
    return this.seeds.map((s) => this.summary(s)).filter((m) =>
      (!q.kind || m.kind === q.kind) && (!q.status || m.status === q.status) &&
      (!q.genre || m.genres.includes(q.genre)) && (!needle || m.title.toLowerCase().includes(needle)));
  }

  async getDetails(id: string, kind: MediaKind): Promise<MediaDetails> {
    await sleep(300);
    const seed = this.seeds.find((s) => slug(s[0]) === id && s[1] === kind);
    if (!seed) throw new Error('Média introuvable dans cette source');
    const mk = (n: number, version: string | undefined, count: number): Season => {
      const tag = version ? `-${version.toLowerCase()}` : '';
      const episodes: Episode[] = Array.from({ length: count }, (_, i) => ({
        id: `s${n}${tag}-e${i + 1}`, number: i + 1, title: `Épisode ${i + 1}`, duration: '24 min',
      }));
      return { number: n, label: `Saison ${n}`, version, episodes };
    };
    const seasons: Season[] =
      kind === 'movie' ? [{ number: 1, label: 'Film', episodes: [{ id: 'movie', number: 1, title: seed[0], duration: '1 h 52' }] }]
      : kind === 'anime' ? [mk(1, 'VOSTFR', 12), mk(1, 'VF', 12), mk(2, 'VOSTFR', 10)]
      : [mk(1, undefined, 8), mk(2, undefined, 8)];
    return {
      ...this.summary(seed), backdrop: art(seed[0], hueOf(seed[0]), true), seasons,
      synopsis: 'Données de démonstration. Dans une vraie source, ce texte vient de votre parser : résumé, contexte, personnages. Remplacez ce mock par votre adaptateur.',
    };
  }

  async getPlayers(_id: string, episodeId: string): Promise<PlayerOption[]> {
    await sleep(350);
    if (this.failOn?.test(episodeId)) throw new Error(`${this.name} : lecteurs indisponibles (panne simulée)`);
    const players: PlayerOption[] = [{ id: 'p1', label: 'Lecteur 1', type: 'embed', url: demoEmbed(`${this.name} · ${episodeId}`) }];
    players.push(this.badSecondPlayer
      ? { id: 'p2', label: 'Lecteur 2', type: 'direct', url: 'https://invalid.invalid/video.mp4' } // échec volontaire
      : { id: 'p2', label: 'Lecteur 2', type: 'embed', url: demoEmbed(`${this.name} · secours · ${episodeId}`) });
    return players;
  }

  async ping(): Promise<void> { await sleep(120 + Math.random() * 300); }
}
