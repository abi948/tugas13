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
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
  }
}
