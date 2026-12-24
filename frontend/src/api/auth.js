import { request } from './http';

export const loginRequest = (username, password) =>
  request('/auth/login', { method: 'POST', body: { username, password } });
