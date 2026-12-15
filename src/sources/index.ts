import { SHOW_DEMO_SOURCES, TMDB_API_KEY } from '../config';
import { registry } from '../core/registry';
import { AniListSource } from './AniListSource';
import { SourceAlphaAdapter } from './SourceAlphaAdapter';
import { SourceBetaAdapter } from './SourceBetaAdapter';
import { SourceGammaAdapter } from './SourceGammaAdapter';
import { TmdbSource } from './TmdbSource';

/**
 * ★ REGISTRE CENTRAL DES SOURCES ★
 * - Catalogues (fiches seulement) : AniList (animés), TMDB (films + séries, clé dans src/config.ts).
 * - Sources de lecture : VOS adaptateurs, à ajouter ici (une ligne chacun).
 * - Démo : Alpha/Beta/Gamma, désactivables via SHOW_DEMO_SOURCES.
 */
export function registerSources(): void {
  registry.register(new AniListSource());
  if (TMDB_API_KEY) registry.register(new TmdbSource());
  if (SHOW_DEMO_SOURCES) {
    registry.register(new SourceAlphaAdapter());
    registry.register(new SourceBetaAdapter());
    registry.register(new SourceGammaAdapter());
  }
  // registry.register(new MaSourceAdapter());
}
