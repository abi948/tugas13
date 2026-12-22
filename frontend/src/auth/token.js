// Sesi disimpan di sessionStorage: hilang saat tab ditutup. Semua akses dibungkus
// try/catch karena storage bisa diblokir (mode privat tertentu).
const KEY = 'sinemalist.auth';

export function getSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return s && typeof s.token === 'string' ? s : null;
  } catch {
    return null;
  }
}

export const getToken = () => getSession()?.token ?? null;

export function saveSession(session) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* abaikan: sesi hanya hidup selama halaman terbuka */
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}
