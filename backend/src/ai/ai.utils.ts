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
