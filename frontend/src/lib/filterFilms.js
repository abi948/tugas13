/**
 * KONTRAK filterFilms(films, { query, genre })
 *
 * Seharusnya:
 *  - Mencari `query` pada judul dan tahun, tanpa membedakan huruf besar/kecil,
 *    mengabaikan spasi di tepi, dan tidak peka terhadap tanda diakritik.
 *  - Jika `genre` bukan ALL_GENRES, hanya film dengan genre yang sama persis
 *    (tanpa membedakan huruf besar/kecil) yang lolos.
 *  - Query kosong + genre ALL_GENRES mengembalikan semua film.
 *  - Urutan asli film dipertahankan.
 *
 * Tidak seharusnya:
 *  - Mengubah array asli (selalu mengembalikan array baru).
 *  - Melempar error bila `films` bukan array (kembalikan []).
 *  - Mencocokkan query ke genre (genre disaring lewat parameter `genre`).
 *
 * KONTRAK getGenres(films)
 *  - Mengembalikan daftar genre unik, terurut A–Z, tanpa nilai kosong.
 */
export const ALL_GENRES = 'Semua';

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export function filterFilms(films, { query = '', genre = ALL_GENRES } = {}) {
  if (!Array.isArray(films)) return [];

  const q = normalize(query);
  const g = normalize(genre);
  const semuaGenre = genre === ALL_GENRES || g === '';

  return films.filter((film) => {
    if (!film) return false;
    if (!semuaGenre && normalize(film.genre) !== g) return false;
    if (q === '') return true;
    return normalize(film.judul).includes(q) || String(film.tahun ?? '').includes(q);
  });
}

export function getGenres(films) {
  if (!Array.isArray(films)) return [];
  const set = new Set();
  for (const film of films) {
    const genre = typeof film?.genre === 'string' ? film.genre.trim() : '';
    if (genre) set.add(genre);
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'id'));
}
