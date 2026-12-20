import { useState } from 'react';
import { useFilms } from './hooks/useFilms';
import { ALL_GENRES, filterFilms, getGenres } from './lib/filterFilms';
import FilmRow from './components/FilmRow';
import FilmForm from './components/FilmForm';

// VERSI BASELINE (sebelum optimisasi):
//  - pencarian memfilter di setiap ketikan
//  - seluruh hasil dirender sekaligus (tanpa pagination)
//  - FilmRow tidak di-memo, handler dibuat ulang di tiap render
//  - FilmForm di-import langsung (masuk bundle awal)
export default function App() {
  const { films, loading, error, reload, create, update, remove } = useFilms();

  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState(ALL_GENRES);
  const [form, setForm] = useState({ open: false, film: null });
  const [notice, setNotice] = useState('');

  const filtered = filterFilms(films, { query, genre });
  const genres = getGenres(films);

  async function handleSubmit(values) {
    if (form.film) {
      await update(form.film.id, values);
      setNotice(`“${values.judul}” diperbarui.`);
    } else {
      await create(values);
      setNotice(`“${values.judul}” ditambahkan.`);
    }
    setForm({ open: false, film: null });
  }

  async function handleDelete(film) {
    try {
      await remove(film.id);
      setNotice(`“${film.judul}” dihapus.`);
    } catch (e) {
      setNotice(e.message);
    }
  }

  const resetFilter = () => {
    setQuery('');
    setGenre(ALL_GENRES);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6 sm:pt-14">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-cobalt">SinemaList</p>
          <h1 className="mt-1 text-4xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl">
            Daftar film
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setForm({ open: true, film: null })}
          className="shrink-0 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-cobalt"
        >
          Tambah film
        </button>
      </header>

      <section aria-label="Cari dan saring" className="mt-8 sm:mt-10">
        <label htmlFor="cari" className="text-sm font-medium">Cari judul atau tahun</label>
        <input
          id="cari"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Contoh: Inception atau 2014"
          className="mt-1 w-full rounded-md border border-rule bg-sheet px-4 py-3 text-base"
          autoComplete="off"
        />

        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Genre">
          {[ALL_GENRES, ...genres].map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={genre === g}
              onClick={() => setGenre(g)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                genre === g ? 'border-ink bg-ink text-paper' : 'border-rule bg-sheet hover:border-ink'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </section>

      <p className="mt-8 text-sm text-muted" aria-live="polite">
        {loading ? 'Memuat…' : `${filtered.length} dari ${films.length} film`}
      </p>
      {notice && (
        <p role="status" className="mt-2 rounded-md bg-cobalt-soft px-3 py-2 text-sm font-medium text-cobalt">
          {notice}
        </p>
      )}

      <main className="mt-2">
        {error ? (
          <div role="alert" className="border-t border-rule py-8">
            <p className="font-semibold text-danger">Daftar film gagal dimuat.</p>
            <p className="mt-1 text-muted">{error}</p>
            <button type="button" onClick={reload} className="mt-4 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper">
              Coba lagi
            </button>
          </div>
        ) : loading ? (
          <p className="border-t border-rule py-8 text-muted">Memuat daftar film…</p>
        ) : filtered.length === 0 ? (
          <div className="border-t border-rule py-8">
            <p className="font-semibold">Tidak ada film yang cocok.</p>
            <p className="mt-1 text-muted">Ubah kata kunci atau pilih genre lain.</p>
            <button type="button" onClick={resetFilter} className="mt-4 rounded-md border border-ink px-4 py-2.5 text-sm font-semibold">
              Hapus filter
            </button>
          </div>
        ) : (
          <ul>
            {filtered.map((film) => (
              <FilmRow
                key={film.id}
                film={film}
                onEdit={(f) => setForm({ open: true, film: f })}
                onDelete={(f) => handleDelete(f)}
              />
            ))}
          </ul>
        )}
      </main>

      {form.open && (
        <FilmForm
          film={form.film}
          genres={genres}
          onSubmit={handleSubmit}
          onClose={() => setForm({ open: false, film: null })}
        />
      )}
    </div>
  );
}
