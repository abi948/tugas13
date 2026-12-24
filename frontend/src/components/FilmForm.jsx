import { useEffect, useId, useRef, useState } from 'react';
import { getDraftFilm } from '../api/ai';
import { validateFilm } from '../lib/validateFilm';

export const MAX_AI_TEXT = 500;

export default function FilmForm({ film, genres, onSubmit, onClose }) {
  const dialogRef = useRef(null);
  const abortRef = useRef(null);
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

  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiDraftMeta, setAiDraftMeta] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => abortRef.current?.abort();
  }, []);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  async function handleGenerateDraft() {
    const teks = aiText.trim();
    setAiError('');
    setAiDraftMeta(null);

    if (teks.length < 3) {
      setAiError('Tulis deskripsi film minimal 3 karakter terlebih dahulu.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAiLoading(true);
    try {
      const draft = await getDraftFilm(teks, { signal: controller.signal });
      setValues({
        judul: draft?.judul ?? '',
        genre: draft?.genre ?? '',
        tahun: draft?.tahun != null ? String(draft.tahun) : '',
      });
      setErrors({});
      setAiDraftMeta({
        catatan: draft?.catatan ?? 'Draf AI siap diperiksa.',
        usedFallback: Boolean(draft?.usedFallback),
        fallbackFields: Array.isArray(draft?.fallbackFields) ? draft.fallbackFields : [],
      });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setAiError(err.message || 'Gagal menghubungi layanan AI.');
    } finally {
      setAiLoading(false);
    }
  }

  function handleResetDraft() {
    setValues({ judul: '', genre: '', tahun: '' });
    setErrors({});
    setAiDraftMeta(null);
    setAiError('');
  }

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
      className="m-auto w-[min(94vw,34rem)] rounded-lg bg-sheet p-0 text-ink shadow-xl"
    >
      <form onSubmit={handleSubmit} noValidate className="p-6">
        <h2 id="form-title" className="text-2xl font-bold tracking-tight">
          {editing ? 'Ubah film' : 'Tambah film'}
        </h2>

        {!editing && (
          <div className="mt-4 rounded-md border border-cobalt/30 bg-cobalt-soft/45 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ai-draft-input" className="text-sm font-semibold text-ink">
                Isi Draf dengan AI <span className="font-normal text-muted">(opsional)</span>
              </label>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-cobalt">
                Human-in-the-loop
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Tempel catatan teks bebas. Hasil AI hanya mengisi form sebagai draf — tidak disimpan otomatis ke database.
            </p>
            <textarea
              id="ai-draft-input"
              rows={2}
              maxLength={MAX_AI_TEXT}
              value={aiText}
              onChange={(e) => setAiText(e.target.value)}
              placeholder="Contoh: Film horor Indonesia berjudul Pengabdi Setan 2 Communion rilis tahun 2022"
              className="mt-2 w-full resize-none rounded-md border border-rule bg-white px-3 py-2 text-sm"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted tabular-nums">
                {aiText.length}/{MAX_AI_TEXT} karakter
              </span>
              <div className="flex items-center gap-2">
                {aiDraftMeta && (
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-muted hover:bg-white"
                  >
                    Bersihkan draf
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleGenerateDraft}
                  disabled={aiLoading}
                  className="rounded-md border border-cobalt bg-white px-3 py-1.5 text-xs font-semibold text-cobalt hover:bg-cobalt-soft disabled:opacity-60"
                >
                  {aiLoading ? 'Membuat draf…' : 'Isi Draf dengan AI'}
                </button>
              </div>
            </div>

            {aiError && (
              <p role="alert" data-testid="ai-draft-error" className="mt-2.5 rounded-md bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
                {aiError}
              </p>
            )}

            {aiDraftMeta && (
              <div
                role="status"
                data-testid="ai-draft-status"
                className={`mt-2.5 rounded-md border px-3 py-2 text-xs ${
                  aiDraftMeta.usedFallback
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-cobalt/30 bg-white text-ink'
                }`}
              >
                <p className="font-semibold">
                  {aiDraftMeta.usedFallback
                    ? 'Draf AI disesuaikan (fallback aktif) — belum disimpan'
                    : 'Draf AI dimuat — belum disimpan'}
                </p>
                <p className="mt-0.5">{aiDraftMeta.catatan}</p>
                {aiDraftMeta.fallbackFields.length > 0 && (
                  <p className="mt-0.5 text-[11px] opacity-85">
                    Field fallback: {aiDraftMeta.fallbackFields.join(', ')}. Silakan lengkapi/periksa sebelum klik Simpan film.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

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
