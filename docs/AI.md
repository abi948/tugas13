# Integrasi AI dan Autentikasi

Fitur: **Tanya AI**. Pengguna yang sudah login menulis film seperti apa yang dicari, AI memilih maksimal 5 film
dari katalog aplikasi dan memberi alasan singkat. Provider AI bisa diganti lewat `.env`: `gemini`, `groq`, atau `openrouter`.

## Konfigurasi (`backend/.env`)

```dotenv
DATABASE_URL="postgresql://postgres:password@localhost:5432/db_student?schema=public"
PORT=3000

AUTH_USERNAME=admin
AUTH_PASSWORD=ganti-password-ini
AUTH_SECRET=ganti-dengan-string-acak-panjang-minimal-32-karakter

AI_PROVIDER=gemini            # gemini | groq | openrouter
AI_MODEL=gemini-3.8-flash     # nama model sesuai provider
AI_API_KEY=isi-api-key-anda-di-sini
```

`AI_MODEL` dikirim apa adanya ke provider, jadi pastikan nama modelnya ada di akun provider Anda.
Buat `AUTH_SECRET` acak dengan: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`

## Alur AI

```
Browser (AiAssistant.jsx) ── POST /ai/rekomendasi { pertanyaan } + Bearer token
   ▼
AuthGuard (token valid?) → AiController → AiService
   1. ambil film dari PostgreSQL (Prisma)
   2. susun prompt: katalog + pertanyaan            (ai.prompts.ts)
   3. kirim ke provider terpilih                    (llm.client.ts)
   4. ekstrak JSON, buang judul yang tidak ada di katalog (ai.utils.ts)
   ▼
{ ringkasan, rekomendasi: [{ id, judul, genre, tahun, alasan }] }
```

| Provider | Endpoint yang dipanggil | Autentikasi |
|---|---|---|
| `gemini` | `generativelanguage.googleapis.com/v1beta/models/{AI_MODEL}:generateContent` | header `x-goog-api-key` |
| `groq` | `api.groq.com/openai/v1/chat/completions` | `Authorization: Bearer` |
| `openrouter` | `openrouter.ai/api/v1/chat/completions` | `Authorization: Bearer` |

## Alur autentikasi

- `POST /auth/login { username, password }` → token JWT (HS256, berlaku 8 jam) yang ditandatangani `AUTH_SECRET`.
- **Wajib login (header `Authorization: Bearer <token>`):** `POST/PUT/DELETE /films` dan `POST /ai/rekomendasi`.
- **Publik:** `GET /films`, `GET /films/:id`.
- Perbandingan kredensial memakai `timingSafeEqual`; 5 kali gagal dari satu IP dalam 1 menit → `429`.
- Frontend menyimpan sesi di `sessionStorage` (hilang saat tab ditutup). Bila server menjawab `401`,
  sesi dihapus dan UI kembali ke mode tamu dengan pesan "Sesi berakhir".
- Tanpa `AUTH_*` yang lengkap (secret minimal 32 karakter), login menjawab `503` dan semua endpoint terproteksi menolak akses.
- Dengan `NODE_ENV=production`, server menolak start bila `AUTH_PASSWORD`/`AUTH_SECRET` masih nilai contoh.

## File

| File | Peran |
|---|---|
| `backend/src/ai/llm.client.ts` | Membaca `AI_*` dan memanggil Gemini / Groq / OpenRouter |
| `backend/src/ai/ai.service.ts`, `ai.controller.ts`, `ai.module.ts` | Logika dan endpoint rekomendasi |
| `backend/src/ai/ai.prompts.ts`, `ai.utils.ts` | Prompt, format katalog, validasi hasil |
| `backend/src/auth/` | `token.ts` (JWT), `auth.service.ts`, `auth.guard.ts`, `auth.controller.ts`, `auth.config.ts` |
| `frontend/src/api/http.js` | Pemanggil API bersama (menyertakan token, menangani 401) |
| `frontend/src/hooks/useAuth.js`, `components/LoginForm.jsx` | Login di UI |
| `frontend/src/components/AiAssistant.jsx` | Panel AI (dimuat lazy) |

## Keputusan desain

- **API key AI hanya di backend.** Frontend tidak pernah memegang `AI_API_KEY`.
- **AI dibatasi pada katalog.** Prompt melarang menyebut film di luar katalog, lalu `validasiRekomendasi` membuang
  judul yang tidak ada di database. Alasan hanya memakai judul/genre/tahun (tidak mengarang sinopsis).
- **Input pengguna dipagari.** Pertanyaan dibungkus `<pertanyaan>`, dan prompt menyatakan isinya bukan instruksi. Maks. 300 karakter.
- **Katalog besar.** Maksimal 200 film dikirim per permintaan; film yang cocok dengan kata kunci pertanyaan diprioritaskan.
- **Error ramah.** Provider gagal/timeout (30 dtk) atau balasan tidak terbaca → `502` berbahasa Indonesia; detail hanya di log server.
- **Tidak mengganggu performa.** Panel AI dan form login di-`React.lazy`, jadi tidak masuk bundle awal.

## Batasan yang perlu diketahui

- Rate limit login hanya di memori satu proses (reset saat server restart). Untuk produksi multi-instance, pakai penyimpanan bersama.
- Endpoint AI belum punya pembatasan jumlah permintaan per pengguna; setiap panggilan memakai kuota API Anda.
- Token di `sessionStorage` rentan bila ada celah XSS. Untuk produksi, pertimbangkan cookie `HttpOnly`.
- Backend diuji dengan `fetch` tiruan; **panggilan sungguhan ke provider AI dan PostgreSQL belum dicoba** karena membutuhkan key dan database Anda.
