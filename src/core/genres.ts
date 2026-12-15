/** Genres proposés dans les filtres (français). Chaque source les traduit vers ses propres genres. */
export const GENRES = ['Action', 'Aventure', 'Comédie', 'Drame', 'Fantastique', 'Horreur', 'Mystère', 'Romance', 'Science-fiction', 'Thriller'];

const EN: Record<string, string> = {
  Action: 'Action', Aventure: 'Adventure', 'Comédie': 'Comedy', Drame: 'Drama', Fantastique: 'Fantasy',
  Horreur: 'Horror', 'Mystère': 'Mystery', Romance: 'Romance', 'Science-fiction': 'Sci-Fi', Thriller: 'Thriller',
};
const FR: Record<string, string> = {
  ...Object.fromEntries(Object.entries(EN).map(([fr, en]) => [en, fr])),
  'Slice of Life': 'Tranche de vie', Sports: 'Sport', Supernatural: 'Surnaturel', Psychological: 'Psychologique',
  'Mahou Shoujo': 'Magical girl', Music: 'Musique',
};
export const toEn = (g: string) => EN[g] ?? g;
export const toFr = (g: string) => FR[g] ?? g;
