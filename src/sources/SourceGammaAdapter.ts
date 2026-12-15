import { MockSource, type Seed } from './mock/MockSource';

/** Source FACTICE n°3 : films + séries. Ses épisodes n°3 tombent en « panne » (démo du message d'erreur + changement de source). */
export class SourceGammaAdapter extends MockSource {
  readonly id = 'gamma';
  readonly name = 'Source Gamma';
  protected failOn = /-e3$/;
  protected seeds: Seed[] = [
    ['Neon Requiem', 'movie', 2025, 'Science-fiction/Thriller', 'finished', 8.6],
    ['Les Veilleurs', 'series', 2024, 'Thriller/Drame', 'ongoing', 8.8],
    ['Sable et Acier', 'movie', 2023, 'Aventure/Action', 'finished', 7.7],
    ['Jardins Suspendus', 'series', 2022, 'Romance/Drame', 'finished', 7.5],
    ['L’Heure Bleue', 'movie', 2020, 'Drame/Romance', 'finished', 8.0],
    ['Frontière 49', 'series', 2025, 'Science-fiction/Action', 'ongoing', 8.3],
  ];
}
