export type MediaKind = 'anime' | 'series' | 'movie';
export type MediaStatus = 'ongoing' | 'finished';

export const KIND_LABEL: Record<MediaKind, string> = { anime: 'Animé', series: 'Série', movie: 'Film' };
export const STATUS_LABEL: Record<MediaStatus, string> = { ongoing: 'En cours', finished: 'Terminé' };

/** Identifie un média de façon unique : la source + l'id propre à cette source. */
export interface MediaRef { sourceId: string; id: string }

/** Ce que renvoie un catalogue / une recherche (carte d'affiche). */
export interface MediaSummary extends MediaRef {
  kind: MediaKind;
  title: string;
  poster: string;
  year: number;
  genres: string[];
  status: MediaStatus;
  rating?: number;
}

export interface Episode { id: string; number: number; title: string; duration?: string }

/** `version` sert aux animés (ex. "VOSTFR" / "VF"). Laissez-le vide si inutile. */
export interface Season { number: number; label: string; version?: string; episodes: Episode[] }

/** Convention : un film = 1 saison "Film" contenant 1 épisode dont l'id est "movie". */
export interface MediaDetails extends MediaSummary { backdrop: string; synopsis: string; seasons: Season[] }

export type PlayerType = 'embed' | 'direct';
export interface PlayerOption { id: string; label: string; type: PlayerType; url: string }

export interface CatalogQuery {
  kind?: MediaKind;
  query?: string;
  genre?: string;
  status?: MediaStatus;
  page?: number;
}

/** Contrat que chaque source doit respecter. */
export interface SourceAdapter {
  readonly id: string;
  readonly name: string;
  readonly kinds: MediaKind[];
  /** true = source qui ne fournit que des fiches (pas de lecteur) : la lecture est alors cherchée dans vos autres sources. */
  readonly metadataOnly?: boolean;
  /** Catalogue ET recherche : si `query` est renseigné, c'est une recherche. */
  getCatalog(q: CatalogQuery): Promise<MediaSummary[]>;
  getDetails(id: string, kind: MediaKind): Promise<MediaDetails>;
  /** `episodeId` = "movie" pour un film. */
  getPlayers(id: string, episodeId: string): Promise<PlayerOption[]>;
  /** Test rapide pour l'écran de debug : doit rejeter si la source est injoignable. */
  ping(): Promise<void>;
}
