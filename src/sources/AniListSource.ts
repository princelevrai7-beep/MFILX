import { http } from '../core/http';
import { toEn, toFr } from '../core/genres';
import type { CatalogQuery, MediaDetails, MediaKind, MediaSummary, PlayerOption, SourceAdapter } from '../core/types';

/**
 * CATALOGUE d'animés (fiches uniquement) via l'API publique AniList : sans clé, sans compte.
 * Cette source ne fournit AUCUNE vidéo. Au moment de lire un épisode, l'app cherche le même titre
 * dans VOS sources (celles qui renvoient de vrais lecteurs).
 */
const ENDPOINT = 'https://graphql.anilist.co';
const FIELDS = 'id title{romaji english} coverImage{extraLarge large} bannerImage startDate{year} genres status averageScore episodes format description(asHtml:false) nextAiringEpisode{episode}';
const LIST = `query($page:Int,$search:String,$genre:String,$status:MediaStatus,$sort:[MediaSort]){Page(page:$page,perPage:30){media(type:ANIME,search:$search,genre:$genre,status:$status,sort:$sort,isAdult:false){${FIELDS}}}}`;
const ONE = `query($id:Int){Media(id:$id,type:ANIME){${FIELDS}}}`;

interface AlMedia {
  id: number; title: { romaji: string | null; english: string | null };
  coverImage: { extraLarge: string | null; large: string | null }; bannerImage: string | null;
  startDate: { year: number | null }; genres: string[]; status: string; averageScore: number | null;
  episodes: number | null; format: string | null; description: string | null; nextAiringEpisode: { episode: number } | null;
}

export class AniListSource implements SourceAdapter {
  readonly id = 'anilist';
  readonly name = 'AniList';
  readonly kinds: MediaKind[] = ['anime'];
  readonly metadataOnly = true;

  private summary(m: AlMedia): MediaSummary {
    return {
      sourceId: this.id, id: String(m.id), kind: 'anime',
      title: m.title.english ?? m.title.romaji ?? `Anime ${m.id}`,
      poster: m.coverImage.large ?? m.coverImage.extraLarge ?? '',
      year: m.startDate.year ?? 0, genres: m.genres.map(toFr),
      status: m.status === 'RELEASING' || m.status === 'NOT_YET_RELEASED' ? 'ongoing' : 'finished',
      rating: m.averageScore ? Math.round(m.averageScore) / 10 : undefined,
    };
  }

  async getCatalog(q: CatalogQuery): Promise<MediaSummary[]> {
    const search = q.query?.trim() || undefined;
    const r = await http.postJson<{ data: { Page: { media: AlMedia[] } } }>(ENDPOINT, {
      query: LIST,
      variables: {
        page: q.page ?? 1, search, genre: q.genre ? toEn(q.genre) : undefined,
        status: q.status === 'ongoing' ? 'RELEASING' : q.status === 'finished' ? 'FINISHED' : undefined,
        sort: search ? ['SEARCH_MATCH'] : ['TRENDING_DESC', 'POPULARITY_DESC'],
      },
    });
    return r.data.Page.media.map((m) => this.summary(m));
  }

  async getDetails(id: string): Promise<MediaDetails> {
    const r = await http.postJson<{ data: { Media: AlMedia } }>(ENDPOINT, { query: ONE, variables: { id: Number(id) } });
    const m = r.data.Media;
    const count = Math.max(1, m.episodes ?? (m.nextAiringEpisode ? m.nextAiringEpisode.episode - 1 : 12));
    const s = this.summary(m);
    return {
      ...s, backdrop: m.bannerImage ?? m.coverImage.extraLarge ?? s.poster,
      synopsis: (m.description ?? 'Pas de synopsis disponible.').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      seasons: [{
        number: 1, label: m.format === 'MOVIE' ? 'Film' : 'Saison 1',
        episodes: Array.from({ length: count }, (_, i) => ({ id: `e${i + 1}`, number: i + 1, title: `Épisode ${i + 1}` })),
      }],
    };
  }

  async getPlayers(_id: string, _episodeId: string): Promise<PlayerOption[]> { return []; }

  async ping(): Promise<void> {
    await http.postJson(ENDPOINT, { query: '{Page(perPage:1){media(type:ANIME){id}}}' });
  }
}
