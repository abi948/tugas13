const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

async function request(path, { method = 'GET', body } = {}) {
  const options = { method };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch {
    throw new Error(`Tidak bisa terhubung ke API di ${BASE_URL}. Pastikan backend sudah berjalan.`);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
    throw new Error(msg || `Permintaan gagal (${res.status})`);
  }
  return json?.data;
}

export const getFilms = () => request('/films');
export const createFilm = (values) => request('/films', { method: 'POST', body: values });
export const updateFilm = (id, values) => request(`/films/${id}`, { method: 'PUT', body: values });
export const deleteFilm = (id) => request(`/films/${id}`, { method: 'DELETE' });
