# Testing (Tugas 12, poin 1–3)

Framework: **Vitest** (proyek berbasis Vite). Pola setiap test: **Arrange – Act – Assert**.

```bash
cd frontend
npm test              # ringkas
npm run test:verbose  # daftar semua test case (untuk screenshot)
```

## Fungsi yang diuji dan kontraknya

Kontrak lengkap juga ada sebagai komentar di atas tiap fungsi (`frontend/src/lib/`).

### 1. `validateFilm(input, now?)` — `src/lib/validateFilm.js`
Dipakai form tambah/ubah film sebelum data dikirim ke API.

| Seharusnya | Tidak seharusnya |
|---|---|
| `judul` dan `genre` wajib diisi setelah di-trim; maks. 255 / 100 karakter | Menerima judul/genre berisi spasi saja |
| `tahun` bilangan bulat (angka atau string angka) antara 1888 dan tahun berjalan + 5 | Menerima tahun desimal, teks, atau di luar rentang |
| Mengembalikan `{ valid, errors, values }` dengan `values` sudah dinormalisasi (trim, `tahun` → number) | Melempar error untuk `null`/`undefined` |
| | Mengubah objek input |

### 2. `filterFilms(films, { query, genre })` dan `getGenres(films)` — `src/lib/filterFilms.js`
Dipakai kolom pencarian dan chip genre.

| Seharusnya | Tidak seharusnya |
|---|---|
| Mencari di judul dan tahun, tidak peka huruf besar/kecil, spasi tepi, dan diakritik | Mengubah array asli |
| Genre dipilih → hanya genre yang sama persis yang lolos | Melempar error bila `films` bukan array (kembalikan `[]`) |
| Query kosong + genre `Semua` → semua film, urutan asli terjaga | Mencocokkan query ke kolom genre |
| `getGenres` → genre unik, terurut A–Z, tanpa nilai kosong | |

### 3. `paginate(items, page, pageSize)` — `src/lib/paginate.js`
Dipakai daftar film (20 baris per halaman).

| Seharusnya | Tidak seharusnya |
|---|---|
| Mengembalikan `{ items, page, total, totalPages, hasPrev, hasNext, from, to }` | Menerima `pageSize` <= 0 atau bukan bilangan bulat (lempar `RangeError`) |
| `page` di luar rentang dijepit ke halaman valid terdekat | Mengubah array asli |
| Daftar kosong → `totalPages = 1`, `from = to = 0` | Melempar error bila `items` bukan array |

## Daftar test

| File | Jumlah test | Happy path | Edge / input salah |
|---|---|---|---|
| `validateFilm.test.js` | 11 | data valid, trim + konversi tahun, batas 1888 & tahun+5 | kosong/spasi, terlalu panjang, tahun teks/desimal/di luar rentang, `null`, input beku |
| `filterFilms.test.js` | 9 | semua film, cari judul, filter genre, gabungan, tahun & diakritik | tidak ada hasil, bukan array, array asli tak berubah, genre kotor |
| `paginate.test.js` | 6 | halaman 1, halaman terakhir | page di luar rentang, daftar kosong, `pageSize` salah, bukan array |
| `App.test.jsx` (tambahan) | 10 | render 20 baris, ganti halaman, debounce, filter genre, tambah film lewat form lazy, login/keluar | API gagal, validasi form kosong, tamu tanpa tombol edit, login salah, sesi 401 |
| `AiAssistant.test.jsx` (tambahan) | 4 | hasil rekomendasi tampil, request benar | pertanyaan kosong, server 503, hasil kosong |

Total frontend: **40 test**, semuanya lulus.

### Backend (`cd backend && npm test`, 17 test, `node:test` + `tsx`)

| File | Isi |
|---|---|
| `test/token.test.ts` | JWT valid, secret salah, payload dimodifikasi, kedaluwarsa, input sampah |
| `test/auth.service.test.ts` | login benar, guard menolak tanpa/dengan token palsu, 429 setelah 5 gagal, reset jendela waktu, 503 tanpa konfigurasi, `checkAuthConfig` |
| `test/ai.test.ts` | validasi `AI_*`, format request Gemini/Groq/OpenRouter, error HTTP provider, judul halusinasi dibuang, 502/503 |
