# SinemaList

Aplikasi fullstack sederhana untuk mengelola daftar film (judul, genre, tahun): tambah, ubah, hapus,
cari, dan saring berdasarkan genre. Proyek ini melanjutkan REST API NestJS dari pekan sebelumnya dan
menambahkan frontend React untuk **Tugas Bab 12: Testing + Optimisasi Performa**.

| Bagian | Teknologi |
|---|---|
| `backend/` | NestJS 10, Prisma 6, PostgreSQL, class-validator, login JWT, AI (Gemini / Groq / OpenRouter) |
| `frontend/` | React 18, Vite, Tailwind CSS 4, Vitest |

```
sinemalist/
├── backend/            REST API (GET/POST/PUT/DELETE /films)
├── frontend/           Aplikasi React + unit test
│   └── src/
│       ├── lib/        Fungsi murni + test (validateFilm, filterFilms, paginate)
│       ├── hooks/      useFilms, useDebounce
│       ├── components/ FilmRow, FilmForm, Pagination, AiAssistant
│       └── App.jsx
└── docs/               TESTING.md, PERFORMANCE.md, AI.md, screenshots/
```

## Menjalankan

Prasyarat: Node.js 20+, PostgreSQL.

```bash
# Backend (http://localhost:3000)
cd backend
cp .env.example .env              # isi DATABASE_URL, AUTH_*, dan AI_* (lihat docs/AI.md)
npm install
npx prisma migrate dev            # membuat tabel
npm run db:seed                   # mengisi 500 film contoh (hapus data lama)
npm run start:dev

# Frontend (http://localhost:5173)
cd frontend
cp .env.example .env              # VITE_API_URL=http://localhost:3000
npm install
npm run dev
```

## Endpoint API

| Method | URL | Keterangan |
|---|---|---|
| GET | `/films` | Semua film |
| GET | `/films/:id` | Detail film |
| POST | `/auth/login` | Login `{ username, password }` → token JWT |
| POST | `/films` 🔒 | Tambah film `{ judul, genre, tahun }` |
| PUT | `/films/:id` 🔒 | Ubah film (field boleh sebagian) |
| DELETE | `/films/:id` 🔒 | Hapus film |
| POST | `/ai/rekomendasi` 🔒 | Rekomendasi film dari katalog oleh AI `{ pertanyaan }` |
| POST | `/ai/draft-film` 🔒 | Ekstraksi teks bebas menjadi draf form film (human-in-the-loop) `{ teks }` |

🔒 = wajib header `Authorization: Bearer <token>` dari `/auth/login`. `GET` tetap publik.

Body POST/PUT divalidasi di server (judul ≤ 255, genre ≤ 100, tahun 1888–2100); error dikembalikan
sebagai 400 dan ditampilkan di form.

## Tugas 12

- **Testing**: 3 fungsi murni, 26 test unit + 14 test komponen (frontend) dan 17 test backend, semua lulus → [docs/TESTING.md](docs/TESTING.md)
  (`cd frontend && npm test`; backend: `cd backend && npm test`)
- **Optimisasi performa**: debounce pencarian, pagination, `useMemo`/`React.memo`/`useCallback`,
  `React.lazy` → [docs/PERFORMANCE.md](docs/PERFORMANCE.md)
- **Integrasi AI + login**: tombol **Masuk** dan **Tanya AI** → [docs/AI.md](docs/AI.md)
- **Sebelum vs sesudah**: git tag `baseline` = versi sebelum optimisasi, tag `optimized` = sesudah (commit terakhir sebelum fitur AI ditambahkan; `main` sudah memuat AI).
  Bandingkan dengan `git diff baseline optimized -- frontend/src`.

## Tugas 13 (Integrasi AI — Human-in-the-Loop)

- **Diagram arsitektur**: [docs/arsitektur-ai-sinemalist.drawio](docs/arsitektur-ai-sinemalist.drawio) & catatan desain [docs/PEKAN13_DESAIN.md](docs/PEKAN13_DESAIN.md)
- **Endpoint baru**: `POST /ai/draft-film` (dilindungi `AuthGuard`, validasi `DraftFilmDto`, normalisasi & fallback `normalizeFilmDraft()`)
- **UI Human-in-the-Loop**: panel opsional **Isi Draf dengan AI** di `FilmForm.jsx` — tidak pernah menyimpan otomatis ke database
- **Pengujian**: 24/24 test backend lulus, 43/43 test frontend lulus
- **Laporan PDF**: [docs/Laporan_Pekan_13_Integrasi_AI_SinemaList.pdf](docs/Laporan_Pekan_13_Integrasi_AI_SinemaList.pdf)

### Screenshot

Lihat [docs/screenshots/](docs/screenshots/) untuk diagram arsitektur, hasil draf AI human-in-the-loop, uji error API key rusak, uji prompt injection, dan hasil pengujian terminal.
