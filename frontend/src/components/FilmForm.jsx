import { useEffect, useId, useRef, useState } from 'react';
import { validateFilm } from '../lib/validateFilm';

export default function FilmForm({ film, genres, onSubmit, onClose }) {
  const dialogRef = useRef(null);
  const listId = useId();
  const editing = Boolean(film);

  const [values, setValues] = useState({
    judul: film?.judul ?? '',
    genre: film?.genre ?? '',
    tahun: film?.tahun ?? '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const result = validateFilm(values);
    setErrors(result.errors);
    if (!result.valid) return;

    setSaving(true);
    try {
      await onSubmit(result.values);
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  }

  const field = 'mt-1 w-full rounded-md border border-rule bg-white px-3 py-2.5 text-base';
  const errorText = 'mt-1 text-sm text-danger';

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
      aria-labelledby="form-title"
      className="m-auto w-[min(92vw,28rem)] rounded-lg bg-sheet p-0 text-ink shadow-xl"
    >
      <form onSubmit={handleSubmit} noValidate className="p-6">
        <h2 id="form-title" className="text-2xl font-bold tracking-tight">
          {editing ? 'Ubah film' : 'Tambah film'}
        </h2>

        <div className="mt-5">
          <label htmlFor="judul" className="text-sm font-medium">Judul</label>
          <input
            id="judul"
            value={values.judul}
            onChange={set('judul')}
            aria-invalid={Boolean(errors.judul)}
            aria-describedby={errors.judul ? 'judul-error' : undefined}
            className={field}
            autoComplete="off"
          />
          {errors.judul && <p id="judul-error" className={errorText}>{errors.judul}</p>}
        </div>

        <div className="mt-4 grid grid-cols-[1fr_7rem] gap-3">
          <div>
            <label htmlFor="genre" className="text-sm font-medium">Genre</label>
            <input
              id="genre"
              list={listId}
              value={values.genre}
              onChange={set('genre')}
              aria-invalid={Boolean(errors.genre)}
              aria-describedby={errors.genre ? 'genre-error' : undefined}
              className={field}
              autoComplete="off"
            />
            <datalist id={listId}>
              {genres.map((g) => <option key={g} value={g} />)}
            </datalist>
            {errors.genre && <p id="genre-error" className={errorText}>{errors.genre}</p>}
          </div>

          <div>
            <label htmlFor="tahun" className="text-sm font-medium">Tahun</label>
            <input
              id="tahun"
              inputMode="numeric"
              value={values.tahun}
              onChange={set('tahun')}
              aria-invalid={Boolean(errors.tahun)}
              aria-describedby={errors.tahun ? 'tahun-error' : undefined}
              className={`${field} tabular-nums`}
              autoComplete="off"
            />
          </div>
        </div>
        {errors.tahun && <p id="tahun-error" className={errorText}>{errors.tahun}</p>}

        {serverError && (
          <p role="alert" className="mt-4 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
            {serverError}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current.close()}
            className="rounded-md border border-rule px-4 py-2.5 text-sm font-medium"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-cobalt px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan film'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
