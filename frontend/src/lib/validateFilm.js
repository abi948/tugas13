/**
 * KONTRAK validateFilm(input, now?)
 *
 * Seharusnya:
 *  - judul  : wajib diisi (setelah di-trim), maksimal 255 karakter.
 *  - genre  : wajib diisi (setelah di-trim), maksimal 100 karakter.
 *  - tahun  : wajib diisi, bilangan bulat (angka atau string angka),
 *             antara 1888 (film pertama) dan tahun berjalan + 5.
 *  - Mengembalikan { valid, errors, values }.
 *    `values` adalah data yang sudah dinormalisasi (judul/genre di-trim,
 *    tahun menjadi number) dan siap dikirim ke API.
 *
 * Tidak seharusnya:
 *  - Menerima judul/genre yang hanya berisi spasi.
 *  - Menerima tahun desimal (2010.5), teks ("abc"), atau di luar rentang.
 *  - Melempar error untuk input null/undefined/bukan objek
 *    (cukup mengembalikan valid: false).
 *  - Mengubah (mutate) objek input.
 */
export const JUDUL_MAX = 255;
export const GENRE_MAX = 100;
export const TAHUN_MIN = 1888;
export const TAHUN_BATAS_DEPAN = 5;

export function validateFilm(input, now = new Date()) {
  const src = input !== null && typeof input === 'object' ? input : {};
  const errors = {};

  const judul = typeof src.judul === 'string' ? src.judul.trim() : '';
  const genre = typeof src.genre === 'string' ? src.genre.trim() : '';

  if (judul === '') errors.judul = 'Judul wajib diisi.';
  else if (judul.length > JUDUL_MAX)
    errors.judul = `Judul maksimal ${JUDUL_MAX} karakter.`;

  if (genre === '') errors.genre = 'Genre wajib diisi.';
  else if (genre.length > GENRE_MAX)
    errors.genre = `Genre maksimal ${GENRE_MAX} karakter.`;

  const tahunMax = now.getFullYear() + TAHUN_BATAS_DEPAN;
  const rawTahun = typeof src.tahun === 'string' ? src.tahun.trim() : src.tahun;
  const tahun = rawTahun === '' || rawTahun == null ? NaN : Number(rawTahun);

  if (rawTahun === '' || rawTahun == null) {
    errors.tahun = 'Tahun wajib diisi.';
  } else if (!Number.isInteger(tahun)) {
    errors.tahun = 'Tahun harus berupa bilangan bulat.';
  } else if (tahun < TAHUN_MIN || tahun > tahunMax) {
    errors.tahun = `Tahun harus antara ${TAHUN_MIN} dan ${tahunMax}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: { judul, genre, tahun },
  };
}
