import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFilms } from './hooks/useFilms';
import { useAuth } from './hooks/useAuth';
import { useDebounce } from './hooks/useDebounce';
import { ALL_GENRES, filterFilms, getGenres } from './lib/filterFilms';
import { paginate } from './lib/paginate';
import FilmRow from './components/FilmRow';
import Pagination from './components/Pagination';

// Optimisasi 4: form hanya diunduh saat pertama kali dibuka (code splitting)
const FilmForm = lazy(() => import('./components/FilmForm'));
// Panel AI juga dimuat lazy: tidak menambah bundle awal bagi yang tidak memakainya
const AiAssistant = lazy(() => import('./components/AiAssistant'));
const LoginForm = lazy(() => import('./components/LoginForm'));

export const PAGE_SIZE = 20;
export const SEARCH_DELAY = 300;

export default function App() {
  const { films, loading, error, reload, create, update, remove } = useFilms();

  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState(ALL_GENRES);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ open: false, film: null });
  const [notice, setNotice] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const listRef = useRef(null);

  const onExpired = useCallback(() => setNotice('Sesi berakhir. Silakan masuk lagi.'), []);
  const { authed, username, login, logout } = useAuth({ onExpired });

  // Keluar/sesi habis: tutup panel yang butuh login
  useEffect(() => {
    if (!authed) {
      setAiOpen(false);
      setForm({ open: false, film: null });
    }
  }, [authed]);

  // Optimisasi 1: debounce, filter baru berjalan 300 ms setelah berhenti mengetik
  const debouncedQuery = useDebounce(query, SEARCH_DELAY);

  // Optimisasi 3: useMemo, komputasi hanya diulang saat inputnya berubah
  const genres = useMemo(() => getGenres(films), [films]);
  const filtered = useMemo(
    () => filterFilms(films, { query: debouncedQuery, genre }),
    [films, debouncedQuery, genre],
  );

  // Optimisasi 2: pagination, hanya PAGE_SIZE baris yang dirender sekaligus
  const pageData = useMemo(() => paginate(filtered, page, PAGE_SIZE), [filtered, page]);

  const handleQuery = (e) => {
    setQuery(e.target.value);
    setPage(1);
  };

  const handleGenre = (g) => {
    setGenre(g);
    setPage(1);
  };

  const resetFilter = () => {
    setQuery('');
    setGenre(ALL_GENRES);
    setPage(1);
  };

  const changePage = (next) => {
    setPage(next);
    listRef.current?.scrollIntoView({ block: 'start' });
  };

  // Handler stabil (useCallback) supaya React.memo pada FilmRow efektif
  const handleEdit = useCallback((film) => setForm({ open: true, film }), []);

  const handleDelete = useCallback(
    async (film) => {
      try {
        await remove(film.id);
        setNotice(`“${film.judul}” dihapus.`);
      } catch (e) {
        // 401: useAuth sudah menampilkan "Sesi berakhir"; jangan ditimpa pesan error
        if (e.status !== 401) setNotice(e.message);
      }
    },
    [remove],
  );

  const handleSubmit = async (values) => {
    if (form.film) {
      await update(form.film.id, values);
      setNotice(`“${values.judul}” diperbarui.`);
    } else {
      await create(values);
      setNotice(`“${values.judul}” ditambahkan.`);
    }
    setForm({ open: false, film: null });
  };

  const closeForm = useCallback(() => setForm({ open: false, film: null }), []);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6 sm:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-base font-semibold text-cobalt">SinemaList</p>
          <h1 className="mt-1 text-4xl font-extrabold leading-[0.95] tracking-tight sm:text-6xl">
            Daftar film
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {authed ? (
            <>
              <button
                type="button"
                aria-expanded={aiOpen}
                onClick={() => setAiOpen((v) => !v)}
                className="rounded-md border border-ink px-4 py-2.5 text-sm font-semibold hover:bg-sheet"
              >
                Tanya AI
              </button>
              <button
                type="button"
                onClick={() => setForm({ open: true, film: null })}
                className="rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-cobalt"
              >
                Tambah film
              </button>
              <button
                type="button"
                onClick={logout}
                aria-label={`Keluar dari akun ${username}`}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-muted hover:bg-sheet"
              >
                Keluar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-paper hover:bg-cobalt"
            >
              Masuk
            </button>
          )}
        </div>
      </header>

      {authed && aiOpen && (
        <Suspense fallback={<p className="mt-8 text-muted">Memuat asisten AI…</p>}>
          <AiAssistant onClose={() => setAiOpen(false)} />
        </Suspense>
      )}

      <section aria-label="Cari dan saring" className="mt-8 sm:mt-10">
        <label htmlFor="cari" className="text-sm font-medium">Cari judul atau tahun</label>
        <input
          id="cari"
          type="search"
          value={query}
          onChange={handleQuery}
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
              onClick={() => handleGenre(g)}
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
        {!authed && !loading && !error && ' · Masuk untuk menambah, mengubah, atau menghapus film.'}
      </p>
      {notice && (
        <p role="status" className="mt-2 rounded-md bg-cobalt-soft px-3 py-2 text-sm font-medium text-cobalt">
          {notice}
        </p>
      )}

      <main ref={listRef} className="mt-2 scroll-mt-4">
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
          <>
            <ul>
              {pageData.items.map((film) => (
                <FilmRow key={film.id} film={film} canEdit={authed} onEdit={handleEdit} onDelete={handleDelete} />
              ))}
            </ul>
            <Pagination {...pageData} onChange={changePage} />
          </>
        )}
      </main>

      {authed && form.open && (
        <Suspense fallback={null}>
          <FilmForm film={form.film} genres={genres} onSubmit={handleSubmit} onClose={closeForm} />
        </Suspense>
      )}

      {loginOpen && !authed && (
        <Suspense fallback={null}>
          <LoginForm onLogin={login} onClose={() => setLoginOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
