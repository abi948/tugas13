import { clearSession, getToken } from '../auth/token';

export const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const AUTH_EXPIRED_EVENT = 'auth:expired';

/**
 * fetch ke backend. `auth: true` menyertakan token; bila server menjawab 401
 * sesi dihapus dan event AUTH_EXPIRED_EVENT dikirim agar UI kembali ke mode tamu.
 */
export async function request(path, { method = 'GET', body, signal, auth = false } = {}) {
  const headers = {};
  const options = { method, headers, signal };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error(`Tidak bisa terhubung ke API di ${BASE_URL}. Pastikan backend sudah berjalan.`);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && auth) {
      clearSession();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    const msg = Array.isArray(json?.message) ? json.message.join(', ') : json?.message;
    const err = new Error(msg || `Permintaan gagal (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return json?.data;
}
