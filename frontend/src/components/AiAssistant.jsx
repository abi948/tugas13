import { useEffect, useRef, useState } from 'react';
import { getRekomendasi } from '../api/ai';

const CONTOH = ['Film horor yang seram', 'Drama yang bagus', 'Film sebelum tahun 2000'];
export const MAX_PERTANYAAN = 300;

export default function AiAssistant({ onClose }) {
  const [pertanyaan, setPertanyaan] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [hasil, setHasil] = useState(null);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function kirim(teks) {
    const q = teks.trim();
    if (!q) {
      setStatus('error');
      setError('Tulis dulu film seperti apa yang Anda cari.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setError('');
    try {
      setHasil(await getRekomendasi(q, { signal: controller.signal }));
      setStatus('done');
    } catch (e) {
      if (e.name === 'AbortError') return;
      setError(e.message);
      setStatus('error');
    }
  }

  return (
    <section aria-labelledby="ai-title" className="mt-8 border-l-4 border-cobalt bg-sheet p-4 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="ai-title" className="text-xl font-bold tracking-tight">Tanya AI</h2>
          <p className="mt-1 text-sm text-muted">
            Ceritakan film yang Anda cari. AI memilih dari katalog di aplikasi ini.
          </p>
        </div>
        <button type="button" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-paper">
          Tutup
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          kirim(pertanyaan);
        }}
        className="mt-4"
      >
        <label htmlFor="ai-q" className="text-sm font-medium">Film seperti apa yang Anda cari?</label>
        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
          <input
            id="ai-q"
            value={pertanyaan}
            maxLength={MAX_PERTANYAAN}
            onChange={(e) => setPertanyaan(e.target.value)}
            placeholder="Contoh: horor Indonesia untuk malam Jumat"
            className="w-full rounded-md border border-rule bg-white px-4 py-3 text-base"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={status === 'loading'}
            className="shrink-0 rounded-md bg-cobalt px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {status === 'loading' ? 'Mencari…' : 'Cari rekomendasi'}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {CONTOH.map((c) => (
            <button
              key={c}
              type="button"
              disabled={status === 'loading'}
              onClick={() => {
                setPertanyaan(c);
                kirim(c);
              }}
              className="rounded-full border border-rule bg-white px-3 py-1.5 text-sm hover:border-ink disabled:opacity-60"
            >
              {c}
            </button>
          ))}
        </div>
      </form>

      <div aria-live="polite" className="mt-5">
        {status === 'loading' && <p className="text-muted">AI sedang memilih film dari katalog…</p>}

        {status === 'error' && (
          <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {status === 'done' && hasil && (
          <>
            {hasil.ringkasan && <p className="font-medium">{hasil.ringkasan}</p>}
            {hasil.rekomendasi.length === 0 ? (
              <p className="mt-2 text-muted">Tidak ada film di katalog yang cocok dengan permintaan ini.</p>
            ) : (
              <ul className="mt-3">
                {hasil.rekomendasi.map((f) => (
                  <li key={f.id} className="grid grid-cols-[3.5rem_1fr] gap-x-4 border-t border-rule py-3">
                    <span className="text-xl font-extrabold tabular-nums">{f.tahun}</span>
                    <div>
                      <p className="font-semibold">
                        {f.judul} <span className="text-sm font-normal text-muted">({f.genre})</span>
                      </p>
                      {f.alasan && <p className="mt-0.5 text-sm text-muted">{f.alasan}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted">Dibuat oleh AI dan bisa keliru. Periksa kembali sebelum memilih.</p>
          </>
        )}
      </div>
    </section>
  );
}
