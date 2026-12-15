import { http } from '../core/http';
import type {
  CatalogQuery, MediaDetails, MediaKind, MediaSummary, PlayerOption, SourceAdapter,
} from '../core/types';

/**
 * ═══════════════ MODÈLE DE SOURCE — à copier, renommer, remplir ═══════════════
 * 1. Copiez ce fichier : `MaSourceAdapter.ts` (classe `MaSourceAdapter`).
 * 2. Remplissez `id` (unique, sans espace), `name`, `kinds`, et les 4 méthodes.
 * 3. Enregistrez-la dans `src/sources/index.ts`.
 * Ce fichier N'EST PAS enregistré : il ne change rien à l'app tant que vous ne le branchez pas.
 */
export class TemplateSource implements SourceAdapter {
  readonly id = 'template';
  readonly name = 'Ma source';
  readonly kinds: MediaKind[] = ['anime', 'series', 'movie'];

  // TODO : URL de base de VOTRE site (à vous de la renseigner).
  private readonly baseUrl = '';

  /** Catalogue ou recherche. Doit renvoyer des `MediaSummary` (voir core/types.ts). */
  async getCatalog(q: CatalogQuery): Promise<MediaSummary[]> {
    // TODO : choisissez l'URL selon q.kind / q.query / q.genre / q.page.
    void q;
    const doc = await http.getHtml(`${this.baseUrl}/…`);
    // TODO : extraire, pour chaque carte : id (propre à la source), title, poster, year, genres, status, kind.
    void doc;
    return [];
  }

  /** Fiche détaillée : synopsis, fond, et surtout la liste des saisons / versions / épisodes. */
  async getDetails(id: string, kind: MediaKind): Promise<MediaDetails> {
    // TODO : charger la page du média `id`, puis construire `seasons`.
    // Film : une saison "Film" avec un épisode d'id "movie". Animé : renseignez `version` ("VOSTFR", "VF").
    void id; void kind;
    throw new Error('Non implémenté');
  }

  /** Lecteurs d'un épisode (ou "movie"). `embed` = URL à mettre dans une iframe, `direct` = fichier vidéo (mp4…). */
  async getPlayers(id: string, episodeId: string): Promise<PlayerOption[]> {
    // TODO : retrouver les URLs de lecteurs, puis par exemple :
    // return [{ id: 'p1', label: 'Lecteur 1', type: 'embed', url }];
    void id; void episodeId;
    return [];
  }

  /** Doit rejeter si la source est injoignable (utilisé par l'écran « Sources »). */
  async ping(): Promise<void> {
    await http.getText(this.baseUrl);
  }
}
