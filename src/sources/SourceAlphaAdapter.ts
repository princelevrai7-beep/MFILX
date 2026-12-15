import { MockSource, type Seed } from './mock/MockSource';

/** Source FACTICE n°1 : animés + films. Lecteurs toujours fonctionnels. */
export class SourceAlphaAdapter extends MockSource {
  readonly id = 'alpha';
  readonly name = 'Source Alpha';
  protected seeds: Seed[] = [
    ['Cendres de Kaïros', 'anime', 2024, 'Action/Fantastique', 'ongoing', 8.9],
    ['Lames du Crépuscule', 'anime', 2022, 'Action/Drame', 'finished', 8.4],
    ['Orbite Sakura', 'anime', 2023, 'Romance/Science-fiction', 'finished', 8.1],
    ['Le Dernier Phare', 'movie', 2024, 'Drame/Mystère', 'finished', 7.9],
    ['Neon Requiem', 'movie', 2025, 'Science-fiction/Thriller', 'finished', 8.6],
    ['Maître des Brumes', 'anime', 2025, 'Fantastique/Aventure', 'ongoing', 8.7],
    ['Horizon Zéro Heure', 'movie', 2021, 'Action/Aventure', 'finished', 7.4],
    ['Ronde de Minuit', 'anime', 2021, 'Mystère/Thriller', 'finished', 7.8],
  ];
}
