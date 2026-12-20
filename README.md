# SinemaList

Aplikasi fullstack sederhana untuk mengelola daftar film (judul, genre, tahun): tambah, ubah, hapus,
cari, dan saring berdasarkan genre. Proyek ini melanjutkan REST API NestJS dari pekan sebelumnya dan
menambahkan frontend React untuk **Tugas Bab 12: Testing + Optimisasi Performa**.

| Bagian | Teknologi |
|---|---|
| `backend/` | NestJS 10, Prisma 6, PostgreSQL, class-validator |
| `frontend/` | React 18, Vite, Tailwind CSS 4, Vitest |

```
sinemalist/
├── backend/            REST API (GET/POST/PUT/DELETE /films)
├── frontend/           Aplikasi React + unit test
│   └── src/
│       ├── lib/        Fungsi murni + test (validateFilm, filterFilms, paginate)
│       ├── hooks/      useFilms, useDebounce
│       ├── components/ FilmRow, FilmForm, Pagination
│       └── App.jsx
└── docs/               TESTING.md, PERFORMANCE.md, screenshots/
```

## Menjalankan

Prasyarat: Node.js 20+, PostgreSQL.

```bash
# Backend (http://localhost:3000)
cd backend
cp .env.example .env              # isi DATABASE_URL dengan user/password PostgreSQL Anda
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
| POST | `/films` | Tambah film `{ judul, genre, tahun }` |
| PUT | `/films/:id` | Ubah film (field boleh sebagian) |
| DELETE | `/films/:id` | Hapus film |

Body POST/PUT divalidasi di server (judul ≤ 255, genre ≤ 100, tahun 1888–2100); error dikembalikan
sebagai 400 dan ditampilkan di form.

## Tugas 12

- **Testing**: 3 fungsi murni, 26 test unit + 6 test komponen, semua lulus → [docs/TESTING.md](docs/TESTING.md)
  (`cd frontend && npm test`)
- **Optimisasi performa**: debounce pencarian, pagination, `useMemo`/`React.memo`/`useCallback`,
  `React.lazy` → [docs/PERFORMANCE.md](docs/PERFORMANCE.md)
- **Sebelum vs sesudah**: git tag `baseline` = versi sebelum optimisasi, branch `main` / tag `optimized` = sesudah.
  Bandingkan dengan `git diff baseline optimized -- frontend/src`.

### Screenshot

Lihat [docs/screenshots/](docs/screenshots/README.md) untuk daftar file yang perlu ditambahkan:
hasil unit test, Lighthouse sebelum/sesudah, tampilan desktop dan mobile.
