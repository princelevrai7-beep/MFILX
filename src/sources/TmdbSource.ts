import { TMDB_API_KEY } from '../config';
import { http } from '../core/http';
import type { CatalogQuery, MediaDetails, MediaKind, MediaSummary, PlayerOption, Season, SourceAdapter } from '../core/types';

/**
 * CATALOGUE films + séries (fiches uniquement) via l'API TMDB — clé gratuite à mettre dans src/config.ts.
 * Aucune vidéo : la lecture est cherchée dans VOS sources (voir `metadataOnly`).
 */
const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';
const MOVIE_GENRES: Record<string, number> = { Action: 28, Aventure: 12, 'Comédie': 35, Drame: 18, Fantastique: 14, Horreur: 27, 'Mystère': 9648, Romance: 10749, 'Science-fiction': 878, Thriller: 53 };
const TV_GENRES: Record<string, number> = { Action: 10759, Aventure: 10759, 'Comédie': 35, Drame: 18, Fantastique: 10765, 'Mystère': 9648, 'Science-fiction': 10765 };

interface TItem {
  id: number; title?: string; name?: string; release_date?: string; first_air_date?: string; overview?: string;
  poster_path: string | null; backdrop_path?: string | null; genre_ids?: number[]; vote_average?: number;
}
interface TMovie extends TItem { genres: { name: string }[]; runtime: number | null }
interface TShow extends TItem { genres: { name: string }[]; status: string; seasons: { season_number: number; episode_count: number }[] }
interface TGenres { genres: { id: number; name: string }[] }
type Sub = 'movie' | 'series';

export class TmdbSource implements SourceAdapter {
  readonly id = 'tmdb';
  readonly name = 'TMDB';
  readonly kinds: MediaKind[] = ['movie', 'series'];
  readonly metadataOnly = true;
  private genreNames: Promise<Map<number, string>> | null = null;

  private get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    const bearer = TMDB_API_KEY.length > 40; // « Jeton d'accès en lecture » (long) vs « Clé d'API » (32 caractères)
    return http.getJson<T>(`${API}${path}`, {
      params: { language: 'fr-FR', ...(bearer ? {} : { api_key: TMDB_API_KEY }), ...params },
      headers: bearer ? { Authorization: `Bearer ${TMDB_API_KEY}` } : undefined,
    });
  }

  private names(): Promise<Map<number, string>> {
    this.genreNames ??= Promise.all([this.get<TGenres>('/genre/movie/list'), this.get<TGenres>('/genre/tv/list')])
      .then(([a, b]) => new Map([...a.genres, ...b.genres].map((g) => [g.id, g.name] as [number, string])))
      .catch(() => { this.genreNames = null; return new Map<number, string>(); });
    return this.genreNames;
  }

  private poster = (p: string | null) => (p ? `${IMG}/w342${p}` : '');
  private year = (i: TItem) => Number((i.release_date ?? i.first_air_date ?? '').slice(0, 4)) || 0;

  private async list(sub: Sub, q: CatalogQuery): Promise<MediaSummary[]> {
    const tv = sub === 'series';
    const path = tv ? 'tv' : 'movie';
    const page = String(q.page ?? 1);
    let data: { results: TItem[] };
    if (q.query?.trim()) {
      data = await this.get(`/search/${path}`, { query: q.query.trim(), page, include_adult: 'false' });
    } else {
      const params: Record<string, string> = { sort_by: 'popularity.desc', page, include_adult: 'false', 'vote_count.gte': '100' };
      if (q.genre) {
        const gid = (tv ? TV_GENRES : MOVIE_GENRES)[q.genre];
        if (!gid) return [];
        params.with_genres = String(gid);
      }
      if (q.status) {
        if (!tv && q.status === 'ongoing') return []; // un film n'est jamais « en cours »
        if (tv) params.with_status = q.status === 'ongoing' ? '0' : '3';
      }
      data = await this.get(`/discover/${path}`, params);
    }
    const names = await this.names();
    return data.results.filter((r) => r.poster_path).map((r) => ({
      sourceId: this.id, id: `${tv ? 't' : 'm'}${r.id}`, kind: sub, title: (tv ? r.name : r.title) ?? 'Sans titre',
      poster: this.poster(r.poster_path), year: this.year(r),
      genres: (r.genre_ids ?? []).map((i) => names.get(i)).filter((x): x is string => !!x),
      status: tv && q.status !== 'finished' ? 'ongoing' : 'finished',
      rating: r.vote_average ? Math.round(r.vote_average * 10) / 10 : undefined,
    }));
  }

  async getCatalog(q: CatalogQuery): Promise<MediaSummary[]> {
    const subs: Sub[] = q.kind === 'movie' ? ['movie'] : q.kind === 'series' ? ['series'] : ['movie', 'series'];
    return (await Promise.all(subs.map((s) => this.list(s, q)))).flat();
  }

  async getDetails(id: string, kind: MediaKind): Promise<MediaDetails> {
    const raw = id.slice(1);
    if (kind === 'movie') {
      const m = await this.get<TMovie>(`/movie/${raw}`);
      const title = m.title ?? 'Sans titre';
      const h = m.runtime ? `${Math.floor(m.runtime / 60)} h ${String(m.runtime % 60).padStart(2, '0')}` : undefined;
      return {
        sourceId: this.id, id, kind, title, poster: this.poster(m.poster_path), year: this.year(m),
        genres: m.genres.map((g) => g.name), status: 'finished', rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : undefined,
        backdrop: m.backdrop_path ? `${IMG}/w780${m.backdrop_path}` : this.poster(m.poster_path),
        synopsis: m.overview || 'Pas de synopsis disponible.',
        seasons: [{ number: 1, label: 'Film', episodes: [{ id: 'movie', number: 1, title, duration: h }] }],
      };
    }
    const t = await this.get<TShow>(`/tv/${raw}`);
    const real = t.seasons.filter((s) => s.season_number > 0 && s.episode_count > 0);
    if (!real.length) throw new Error('Aucun épisode référencé pour cette série');
    const seasons = await Promise.all(real.map(async (s): Promise<Season> => {
      const base = { number: s.season_number, label: `Saison ${s.season_number}` };
      try {
        const d = await this.get<{ episodes: { episode_number: number; name: string; runtime: number | null }[] }>(`/tv/${raw}/season/${s.season_number}`);
        return { ...base, episodes: d.episodes.map((e) => ({
          id: `s${s.season_number}-e${e.episode_number}`, number: e.episode_number,
          title: e.name || `Épisode ${e.episode_number}`, duration: e.runtime ? `${e.runtime} min` : undefined,
        })) };
      } catch { // détail d'une saison indisponible : on génère la liste à partir du nombre d'épisodes
        return { ...base, episodes: Array.from({ length: s.episode_count }, (_, i) => ({ id: `s${s.season_number}-e${i + 1}`, number: i + 1, title: `Épisode ${i + 1}` })) };
      }
    }));
    return {
      sourceId: this.id, id, kind, title: t.name ?? 'Sans titre', poster: this.poster(t.poster_path), year: this.year(t),
      genres: t.genres.map((g) => g.name), status: t.status === 'Ended' || t.status === 'Canceled' ? 'finished' : 'ongoing',
      rating: t.vote_average ? Math.round(t.vote_average * 10) / 10 : undefined,
      backdrop: t.backdrop_path ? `${IMG}/w780${t.backdrop_path}` : this.poster(t.poster_path),
      synopsis: t.overview || 'Pas de synopsis disponible.', seasons,
    };
  }

  async getPlayers(_id: string, _episodeId: string): Promise<PlayerOption[]> { return []; }

  async ping(): Promise<void> { await this.get('/configuration'); }
}
