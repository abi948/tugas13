import { request } from './http';

export const getRekomendasi = (pertanyaan, { signal } = {}) =>
  request('/ai/rekomendasi', { method: 'POST', body: { pertanyaan }, signal, auth: true });

export const getDraftFilm = (teks, { signal } = {}) =>
  request('/ai/draft-film', { method: 'POST', body: { teks }, signal, auth: true });
