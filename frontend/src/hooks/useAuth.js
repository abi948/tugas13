import { useCallback, useEffect, useState } from 'react';
import { loginRequest } from '../api/auth';
import { AUTH_EXPIRED_EVENT } from '../api/http';
import { clearSession, getSession, saveSession } from '../auth/token';

export function useAuth({ onExpired } = {}) {
  const [session, setSession] = useState(() => getSession());

  useEffect(() => {
    const handler = () => {
      setSession(null);
      onExpired?.();
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handler);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handler);
  }, [onExpired]);

  const login = useCallback(async (username, password) => {
    const { token, username: nama } = await loginRequest(username, password);
    const s = { token, username: nama };
    saveSession(s);
    setSession(s);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  return { authed: Boolean(session), username: session?.username ?? '', login, logout };
}
