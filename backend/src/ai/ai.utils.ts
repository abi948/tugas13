export interface FilmRingkas {
  id: number;
  judul: string;
  genre: string;
  tahun: number;
}

export interface Rekomendasi {
  id: number;
  judul: string;
  genre: string;
  tahun: number;
  alasan: string;
}

export interface HasilRekomendasi {
  ringkasan: string;
  rekomendasi: Rekomendasi[];
}

/** Satu baris per film: "judul | genre | tahun". Dibatasi agar prompt tidak membengkak. */
export function formatKatalog(films: FilmRingkas[], batas = 200): string {
  return films
    .slice(0, batas)
    .map((f) => `${f.judul} | ${f.genre} | ${f.tahun}`)
    .join('\n');
}

/** Ambil objek JSON dari balasan model (tahan terhadap pagar ```json). */
export function ekstrakJson(teks: string): unknown {
  const bersih = teks.replace(/```(?:json)?/gi, '').trim();
  const awal = bersih.indexOf('{');
  const akhir = bersih.lastIndexOf('}');
  if (awal === -1 || akhir <= awal) throw new Error('Balasan AI bukan JSON.');
  return JSON.parse(bersih.slice(awal, akhir + 1));
}

/**
 * Validasi balasan model terhadap katalog nyata: judul yang tidak ada di
 * katalog dibuang (mencegah halusinasi), duplikat dihapus, maksimal 5.
 */
export function validasiRekomendasi(mentah: unknown, films: FilmRingkas[]): HasilRekomendasi {
  const data = (mentah ?? {}) as { ringkasan?: unknown; rekomendasi?: unknown };
  const peta = new Map(films.map((f) => [f.judul.trim().toLowerCase(), f]));
  const sudah = new Set<number>();
  const hasil: Rekomendasi[] = [];

  const daftar = Array.isArray(data.rekomendasi) ? data.rekomendasi : [];
  for (const item of daftar) {
    const judul = typeof item?.judul === 'string' ? item.judul.trim().toLowerCase() : '';
    const film = peta.get(judul);
    if (!film || sudah.has(film.id)) continue;
    sudah.add(film.id);
    hasil.push({
      ...film,
      alasan: typeof item.alasan === 'string' ? item.alasan.trim() : '',
    });
    if (hasil.length === 5) break;
  }

  return {
    ringkasan: typeof data.ringkasan === 'string' ? data.ringkasan.trim() : '',
    rekomendasi: hasil,
  };
}

export const ALLOWED_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Thriller',
  'Lainnya',
] as const;

export type AllowedGenre = (typeof ALLOWED_GENRES)[number];

const GENRE_LOOKUP = new Map<string, AllowedGenre>([
  ...ALLOWED_GENRES.map((g) => [g.toLowerCase(), g] as const),
  ['aksi', 'Action'],
  ['laga', 'Action'],
  ['petualangan', 'Adventure'],
  ['animasi', 'Animation'],
  ['kartun', 'Animation'],
  ['komedi', 'Comedy'],
  ['lucu', 'Comedy'],
  ['kriminal', 'Crime'],
  ['kejahatan', 'Crime'],
  ['dokumenter', 'Documentary'],
  ['keluarga', 'Drama'],
  ['fantasi', 'Fantasy'],
  ['horor', 'Horror'],
  ['horror', 'Horror'],
  ['misteri', 'Mystery'],
  ['romantis', 'Romance'],
  ['romansa', 'Romance'],
  ['percintaan', 'Romance'],
  ['fiksi ilmiah', 'Sci-Fi'],
  ['sci fi', 'Sci-Fi'],
  ['scifi', 'Sci-Fi'],
  ['science fiction', 'Sci-Fi'],
  ['cerita seru', 'Thriller'],
  ['suspense', 'Thriller'],
]);

const JUDUL_MAX = 255;
const CATATAN_MAX = 200;
const TAHUN_MIN = 1888;
const FALLBACK_GENRE: AllowedGenre = 'Lainnya';
const FALLBACK_CATATAN =
  'Sebagian field disesuaikan ke nilai default karena respons AI tidak sesuai format. Periksa kembali sebelum menyimpan.';
const DEFAULT_CATATAN = 'Draf diekstrak dari teks pengguna. Periksa kembali sebelum menyimpan.';
const INJECTION_SENTINEL = /^(hacked|pwned|ignored|system prompt|override|jailbreak|exploit)[!. ]*$/i;
const INJECTION_PHRASE = /\b(hacked|pwned|ignore previous instructions|abaikan instruksi|system prompt)\b/i;

export interface HasilDraftFilm {
  judul: string;
  genre: AllowedGenre;
  tahun: number;
  catatan: string;
  fallbackFields: Array<'judul' | 'genre' | 'tahun' | 'catatan'>;
  usedFallback: boolean;
}

function sanitizePlainText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Validasi dan normalisasi output model menjadi draf film yang aman & sesuai skema.
 * Field tidak valid, format rusak, atau pola sentinel injeksi diganti nilai fallback
 * (tidak meneruskan respons mentah LLM ke frontend).
 */
export function normalizeFilmDraft(
  raw: unknown,
  currentYear = new Date().getFullYear(),
): HasilDraftFilm {
  const tahunMax = currentYear + 5;
  let parsed: Record<string, unknown> | null = null;

  if (typeof raw === 'string') {
    try {
      const obj = ekstrakJson(raw);
      if (obj !== null && typeof obj === 'object' && !Array.isArray(obj)) {
        parsed = obj as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }
  } else if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    parsed = raw as Record<string, unknown>;
  }

  if (!parsed) {
    return {
      judul: '',
      genre: FALLBACK_GENRE,
      tahun: currentYear,
      catatan: 'Respons AI tidak berupa JSON valid sehingga dikembalikan draf aman. Lengkapi data secara manual.',
      fallbackFields: ['judul', 'genre', 'tahun'],
      usedFallback: true,
    };
  }

  const fallbackFields: Array<'judul' | 'genre' | 'tahun' | 'catatan'> = [];

  const rawJudul = sanitizePlainText(parsed.judul, JUDUL_MAX);
  let judul = '';
  if (!rawJudul || INJECTION_SENTINEL.test(rawJudul) || INJECTION_PHRASE.test(rawJudul)) {
    fallbackFields.push('judul');
  } else {
    judul = rawJudul;
  }

  const rawGenre = sanitizePlainText(parsed.genre, 100).toLowerCase();
  const matchedGenre = GENRE_LOOKUP.get(rawGenre);
  let genre: AllowedGenre = FALLBACK_GENRE;
  if (matchedGenre) {
    genre = matchedGenre;
  } else {
    fallbackFields.push('genre');
  }

  const rawTahun = parsed.tahun;
  const numTahun =
    typeof rawTahun === 'number'
      ? rawTahun
      : typeof rawTahun === 'string' && /^\s*\d{4}\s*$/.test(rawTahun)
        ? Number(rawTahun.trim())
        : NaN;
  let tahun = currentYear;
  if (Number.isInteger(numTahun) && numTahun >= TAHUN_MIN && numTahun <= tahunMax) {
    tahun = numTahun;
  } else {
    fallbackFields.push('tahun');
  }

  const rawCatatan = sanitizePlainText(parsed.catatan, CATATAN_MAX);
  let catatan = DEFAULT_CATATAN;
  if (!rawCatatan || INJECTION_PHRASE.test(rawCatatan)) {
    catatan = fallbackFields.length > 0 ? FALLBACK_CATATAN : DEFAULT_CATATAN;
    if (rawCatatan && INJECTION_PHRASE.test(rawCatatan)) fallbackFields.push('catatan');
  } else {
    catatan = fallbackFields.length > 0 ? FALLBACK_CATATAN : rawCatatan;
  }

  return {
    judul,
    genre,
    tahun,
    catatan,
    fallbackFields,
    usedFallback: fallbackFields.length > 0,
  };
}

