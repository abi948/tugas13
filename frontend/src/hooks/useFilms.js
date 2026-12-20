import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/films';

export function useFilms() {
  const [films, setFilms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFilms(await api.getFilms());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(async (values) => {
    const film = await api.createFilm(values);
    setFilms((prev) => [...prev, film]);
    return film;
  }, []);

  const update = useCallback(async (id, values) => {
    const film = await api.updateFilm(id, values);
    setFilms((prev) => prev.map((f) => (f.id === id ? film : f)));
    return film;
  }, []);

  const remove = useCallback(async (id) => {
    await api.deleteFilm(id);
    setFilms((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return { films, loading, error, reload: load, create, update, remove };
}
