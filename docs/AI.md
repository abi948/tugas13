# Integrasi AI (Claude)

Fitur: **Tanya AI**. Pengguna menulis film seperti apa yang dicari, AI memilih maksimal 5 film dari katalog
aplikasi dan memberi alasan singkat.

## Alur

```
Browser (AiAssistant.jsx)
   │  POST /ai/rekomendasi { pertanyaan }
   ▼
NestJS AiController → AiService
   │  1. ambil film dari PostgreSQL (Prisma)
   │  2. susun prompt: katalog + pertanyaan (ai.prompts.ts)
   │  3. panggil Claude lewat @anthropic-ai/sdk
   │  4. ekstrak JSON, validasi judul terhadap katalog (ai.utils.ts)
   ▼
{ ringkasan, rekomendasi: [{ id, judul, genre, tahun, alasan }] }
```

## File

| File | Peran |
|---|---|
| `backend/src/ai/ai.module.ts` | Mendaftarkan modul AI di `AppModule` |
| `backend/src/ai/ai.controller.ts` | Endpoint `POST /ai/rekomendasi` |
| `backend/src/ai/ai.service.ts` | Memanggil Claude, menangani error |
| `backend/src/ai/ai.prompts.ts` | System prompt dan pembuat prompt |
| `backend/src/ai/ai.utils.ts` | Format katalog, ekstrak JSON, validasi hasil |
| `backend/src/ai/dto/rekomendasi.dto.ts` | Validasi input (wajib, maks. 300 karakter) |
| `frontend/src/api/ai.js` | Pemanggil endpoint dari browser |
| `frontend/src/components/AiAssistant.jsx` | Panel UI (dimuat lazy) |

## Menyalakan

1. Buat API key di <https://console.anthropic.com>.
2. Isi `backend/.env`:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ANTHROPIC_MODEL=claude-sonnet-5-5   # opsional
   ```
3. Restart backend (`npm run start:dev`), buka frontend, klik **Tanya AI**.

Tanpa API key, server tetap berjalan normal dan endpoint AI membalas `503` dengan pesan yang jelas.

## Keputusan desain

- **Key hanya di backend.** Frontend tidak pernah memegang API key; kalau key ada di kode browser, siapa pun bisa mencurinya.
- **Dibatasi pada katalog.** Prompt melarang AI menyebut film di luar katalog, lalu `validasiRekomendasi`
  membuang judul yang tidak ada di database. Jadi hasil yang tampil selalu film yang benar-benar ada,
  dan alasan hanya memakai judul/genre/tahun (tidak mengarang sinopsis).
- **Input pengguna dipagari.** Pertanyaan dibungkus tag `<pertanyaan>` dan prompt menyatakan isinya bukan
  instruksi. Panjang dibatasi 300 karakter.
- **Katalog besar.** Maksimal 200 film dikirim per permintaan; film yang kata kuncinya cocok dengan
  pertanyaan diprioritaskan agar tetap muat di prompt.
- **Error ramah.** Gagal memanggil AI atau balasan tidak terbaca → `502` dengan pesan berbahasa Indonesia;
  detail teknis hanya masuk log server.
- **Tidak mengganggu performa.** Panel AI di-`React.lazy`, jadi tidak ada di bundle awal (hasil audit Lighthouse tetap sah).

## Catatan

- Setiap permintaan memakai kuota/biaya API Anda. Untuk produksi, tambahkan *rate limiting* dan autentikasi
  pada `/ai/*` (belum ada di tugas ini).
- Pengujian: logika layanan diverifikasi dengan klien Claude tiruan (balasan berpagar ```json, judul
  halusinasi, duplikat, error API, balasan non-JSON, tanpa key). UI diuji di `AiAssistant.test.jsx`.
  Panggilan sungguhan ke Claude belum dicoba karena membutuhkan API key Anda.
