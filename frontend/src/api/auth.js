import { request } from './http';

/** Hasil: { token, expiresIn, username } */
export const loginRequest = (username, password) =>
  request('/auth/login', { method: 'POST', body: { username, password } });
