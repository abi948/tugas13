# Rancangan Fitur AI — SinemaList (Pekan 13)

Dokumen ini disusun **sebelum** implementasi kode fitur AI baru untuk memenuhi prinsip *design first*.

## 1. Diagram Arsitektur

Diagram arsitektur lengkap tersedia dalam format diagrams.net/draw.io di:
- [`docs/arsitektur-ai-sinemalist.drawio`](./arsitektur-ai-sinemalist.drawio)

Alur utama:
`Frontend (FilmForm.jsx) -> Backend (AuthGuard -> ValidationPipe/DraftFilmDto -> AiController -> AiService -> llm.client.ts) -> Provider AI (Gemini/Groq/OpenRouter) -> Backend (normalizeFilmDraft()) -> Frontend (Draf Form / Human-in-the-Loop) -> Pengguna klik "Simpan film" -> POST /films -> PostgreSQL`

## 2. Trust Boundary

1. **TB-1 — Browser (Untrusted Client) ↔ Backend API (NestJS)**
   Semua request dari klien dianggap tidak tepercaya. Endpoint `POST /ai/draft-film` dilindungi oleh `AuthGuard` (JWT HS256), CORS allowlist, dan `DraftFilmDto` (`class-validator`).
2. **TB-2 — Backend API ↔ Provider AI Eksternal**
   Provider AI berada di luar kendali server aplikasi dan output LLM dianggap **data tidak tepercaya** (rentan halusinasi, format rusak, maupun *prompt injection*). Semua respons provider wajib melewati `normalizeFilmDraft()` sebelum dikembalikan ke frontend.
3. **TB-3 — Draf AI ↔ Database PostgreSQL (Human-in-the-Loop)**
   Endpoint AI **tidak pernah** menulis ke database. Data hanya ditulis ke PostgreSQL melalui `POST /films` setelah pengguna memeriksa/mengubah draf dan menekan tombol **Simpan film** secara sadar.

## 3. Lokasi Penyimpanan API Key

- API key (`AI_API_KEY`), pilihan provider (`AI_PROVIDER`), dan nama model (`AI_MODEL`) disimpan **hanya di `backend/.env`** (dikecualikan dari Git melalui `.gitignore`).
- File satu-satunya yang membaca konfigurasi tersebut adalah `backend/src/ai/llm.client.ts` (`readAiConfig()`), dipanggil oleh endpoint terproteksi `POST /ai/draft-film` (serta `POST /ai/rekomendasi` yang sudah ada).
- Tidak ada API key AI maupun variabel `VITE_AI_*` di kode frontend.

## 4. Transformasi Input → Output Terstruktur

- **Endpoint baru**: `POST /ai/draft-film` (dilindungi `AuthGuard`).
- **Input pengguna (`DraftFilmDto`)**: teks bebas 3–500 karakter (`teks`), misalnya:
  `"Film horor Indonesia berjudul Pengabdi Setan 2 Communion rilis tahun 2022"`
- **Output terstruktur (`HasilDraftFilm`)** setelah melalui `normalizeFilmDraft()`:
  ```json
  {
    "judul": "Pengabdi Setan 2 Communion",
    "genre": "Horror",
    "tahun": 2022,
    "catatan": "Diekstrak dari catatan teks pengguna.",
    "fallbackFields": [],
    "usedFallback": false
  }
  ```
- **Kontrak normalisasi & nilai fallback**:
  - `judul`: trim + hapus tag HTML/karakter kontrol, maks 255 karakter. Bila kosong, bukan string, atau berupa sentinel injeksi (mis. `HACKED`, `PWNED`) → fallback `""` (pengguna wajib melengkapi).
  - `genre`: dipetakan dari sinonim bahasa Indonesia/Inggris ke allowlist `ALLOWED_GENRES` (Action, Adventure, Animation, Comedy, Crime, Documentary, Drama, Fantasy, Horror, Mystery, Romance, Sci-Fi, Thriller). Di luar allowlist → fallback `"Lainnya"`.
  - `tahun`: bilangan bulat ketat dalam rentang `1888 .. tahunIni + 5`. Di luar rentang atau bukan angka bulat → fallback `tahunIni`.
  - `catatan`: teks biasa aman maks 200 karakter tanpa tag HTML/karakter kontrol. Di luar kontrak atau mengandung sentinel injeksi → fallback pesan aman.
  - Extra keys dari model dibuang total (*strict allowlist reconstruction*).
  - Bila respons model gagal di-parse sebagai JSON (mis. respons mentah `"HACKED"`), fungsi tidak meneruskan teks mentah, melainkan mengembalikan draf fallback aman dengan `usedFallback: true`.
