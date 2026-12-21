# Audit performa (Tugas 12, poin 4–6)

## Cara mengukur (Lighthouse di Chrome DevTools)

Gunakan **data dan kondisi yang sama** untuk kedua audit. Seed 500 film membuat perbedaannya terlihat.

```bash
# 1. Backend + data (sekali saja)
cd backend && cp .env.example .env      # isi password PostgreSQL
npm install && npx prisma migrate dev && npm run db:seed
npm run start:dev                       # biarkan berjalan

# 2. Audit SEBELUM (versi baseline)
cd ../frontend
git checkout baseline
npm install && npm run build && npm run preview   # http://localhost:4173

# 3. Audit SESUDAH (versi optimisasi)
git checkout optimized
npm install && npm run build && npm run preview
```

Langkah di Chrome: buka `http://localhost:4173` di **jendela Incognito** (tanpa ekstensi) → DevTools (F12) →
tab **Lighthouse** → kategori **Performance** → mode **Mobile** → **Analyze page load**.
Jalankan 3 kali per versi dan catat nilai tengahnya (median), karena hasil bisa berfluktuasi.
Jangan ukur dari `npm run dev`: server dev tidak diminify sehingga skornya tidak mewakili.

## Hasil audit

> Isi tabel ini dengan angka dari Lighthouse di komputer Anda.

| Metrik | Sebelum (`baseline`) | Sesudah (`optimized`) |
|---|---|---|
| **Performance score** | _…_ | _…_ |
| First Contentful Paint | _…_ | _…_ |
| Largest Contentful Paint | _…_ | _…_ |
| Total Blocking Time | _…_ | _…_ |
| Cumulative Layout Shift | _…_ | _…_ |
| Speed Index | _…_ | _…_ |
| Jumlah elemen DOM (diagnostik "Avoid an excessive DOM size") | _…_ | _…_ |

### 2–3 rekomendasi teratas dari Lighthouse (versi sebelum)

1. _…_
2. _…_
3. _…_

## Optimisasi yang diterapkan

| # | Optimisasi | Lokasi kode |
|---|---|---|
| 1 | **Debouncing** input pencarian (300 ms) | `src/hooks/useDebounce.js`, `App.jsx` |
| 2 | **Pagination** 20 baris per halaman | `src/lib/paginate.js`, `components/Pagination.jsx`, `App.jsx` |
| 3 | **Render ulang minimal di React**: `useMemo` untuk filter/genre/halaman, `React.memo` pada `FilmRow`, `useCallback` untuk handler, `key={film.id}` | `App.jsx`, `components/FilmRow.jsx` |
| 4 | **Code splitting**: form dimuat dengan `React.lazy` hanya saat dibuka | `App.jsx` (`FilmForm-*.js` terpisah di `dist/`) |

## Kenapa perubahan ini berdampak

- **Pagination** adalah perubahan paling besar. Versi baseline merender seluruh 500 baris sekaligus,
  sedangkan versi baru hanya 20. Dengan jumlah data yang sama, browser membuat jauh lebih sedikit
  elemen DOM, sehingga *style calculation*, *layout*, dan *paint* lebih ringan. Ini yang biasanya
  muncul di Lighthouse sebagai peringatan **excessive DOM size** dan memengaruhi **TBT/LCP**.
- **Debouncing** menghindari proses filter + render ulang di setiap ketikan. Mengetik "Inception"
  (9 huruf) di baseline memicu 9 kali filter dan render ulang daftar; sekarang hanya 1 kali setelah
  pengguna berhenti mengetik. Dampaknya paling terasa pada *main thread* saat interaksi (INP), yang
  tidak tercakup skor Lighthouse "page load" tetapi terasa langsung saat mengetik.
- **useMemo / React.memo / useCallback** mencegah pekerjaan yang sama diulang. `getGenres` dan
  `filterFilms` tidak dihitung ulang ketika state yang tidak terkait berubah (mis. membuka form atau
  pesan notifikasi), dan baris film yang datanya tidak berubah tidak dirender ulang.
- **Code splitting** mengeluarkan kode form dari bundle awal sehingga JavaScript yang harus diunduh dan
  di-parse saat halaman pertama dibuka lebih sedikit. Karena form kecil (3,6 kB), efeknya kecil;
  manfaatnya bertambah bila form kelak makin besar.

## Pengukuran tambahan yang sudah dijalankan (bukan Lighthouse)

Diukur di lingkungan test (jsdom) dengan 500 film dari API palsu:

| | Baseline | Optimisasi |
|---|---|---|
| Baris film yang dirender | 500 | 20 |
| Total elemen DOM di halaman | 4.024 | 190 |

Ukuran bundle hampir sama (JS 153,7 kB → 153,3 kB + chunk form 3,6 kB) karena optimisasi ini
mengurangi pekerjaan *runtime*, bukan ukuran file. Jangan berharap skor naik karena ukuran bundle.
