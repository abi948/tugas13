import { request } from './http';

/**
 * Meminta rekomendasi film ke backend (backend yang memanggil provider AI;
 * API key AI tidak pernah ada di frontend). Wajib login.
 * Hasil: { ringkasan, rekomendasi: [{ id, judul, genre, tahun, alasan }] }
 */
export const getRekomendasi = (pertanyaan, { signal } = {}) =>
  request('/ai/rekomendasi', { method: 'POST', body: { pertanyaan }, signal, auth: true });
