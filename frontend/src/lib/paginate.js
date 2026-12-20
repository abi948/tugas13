/**
 * KONTRAK paginate(items, page, pageSize)
 *
 * Seharusnya:
 *  - Mengembalikan potongan `items` untuk halaman `page` (mulai dari 1)
 *    beserta metadata: { items, page, pageSize, total, totalPages,
 *    hasPrev, hasNext, from, to }.
 *  - `page` di luar rentang dijepit (clamp) ke halaman valid terdekat,
 *    sehingga UI tidak pernah menampilkan halaman kosong yang tidak ada.
 *  - Daftar kosong menghasilkan totalPages = 1, from = 0, to = 0.
 *  - `from`/`to` adalah nomor urut data yang tampil (basis 1), dipakai
 *    untuk teks "Menampilkan 21–40 dari 500".
 *
 * Tidak seharusnya:
 *  - Mengubah array asli.
 *  - Menerima pageSize <= 0 atau bukan bilangan bulat (lempar RangeError).
 *  - Melempar error bila `items` bukan array (anggap daftar kosong).
 */
export function paginate(items, page = 1, pageSize = 20) {
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError('pageSize harus bilangan bulat >= 1');
  }

  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const requested = Number.isFinite(Number(page)) ? Math.trunc(Number(page)) : 1;
  const current = Math.min(Math.max(requested, 1), totalPages);

  const start = (current - 1) * pageSize;
  const slice = list.slice(start, start + pageSize);

  return {
    items: slice,
    page: current,
    pageSize,
    total,
    totalPages,
    hasPrev: current > 1,
    hasNext: current < totalPages,
    from: total === 0 ? 0 : start + 1,
    to: start + slice.length,
  };
}
