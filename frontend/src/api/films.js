import { request } from './http';

export const getFilms = () => request('/films');
export const createFilm = (values) => request('/films', { method: 'POST', body: values, auth: true });
export const updateFilm = (id, values) => request(`/films/${id}`, { method: 'PUT', body: values, auth: true });
export const deleteFilm = (id) => request(`/films/${id}`, { method: 'DELETE', auth: true });
