const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/**
 * Meminta rekomendasi film ke backend (backend yang memanggil Claude;
 * API key tidak pernah ada di frontend).
 */
export async function getRekomendasi(pertanyaan, { signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}/ai/rekomendasi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pertanyaan }),
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error(`Tidak bisa terhubung ke API di ${BASE_URL}. Pastikan backend sudah berjalan.`);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
    throw new Error(msg || `Permintaan gagal (${res.status})`);
  }
  return json.data; // { ringkasan, rekomendasi: [{ id, judul, genre, tahun, alasan }] }
}
