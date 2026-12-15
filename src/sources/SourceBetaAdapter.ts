import { MockSource, type Seed } from './mock/MockSource';

/** Source FACTICE n°2 : séries + animés. Son « Lecteur 2 » échoue volontairement (démo du fallback). */
export class SourceBetaAdapter extends MockSource {
  readonly id = 'beta';
  readonly name = 'Source Beta';
  protected badSecondPlayer = true;
  protected seeds: Seed[] = [
    ['Les Veilleurs', 'series', 2024, 'Thriller/Drame', 'ongoing', 8.8],
    ['Atlas Noir', 'series', 2023, 'Policier/Mystère', 'finished', 8.2],
    ['Vallée des Ombres', 'series', 2025, 'Fantastique/Drame', 'ongoing', 8.5],
    ['Station Onze', 'series', 2022, 'Science-fiction/Drame', 'finished', 8.0],
    ['Cendres de Kaïros', 'anime', 2024, 'Action/Fantastique', 'ongoing', 8.9],
    ['Pâtisserie du Bout du Monde', 'anime', 2023, 'Slice of life/Comédie', 'finished', 7.6],
    ['Code Archange', 'series', 2021, 'Action/Thriller', 'finished', 7.3],
  ];
}
