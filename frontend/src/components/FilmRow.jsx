import { memo, useState } from 'react';

function FilmRow({ film, canEdit = false, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="grid grid-cols-[4.25rem_1fr] items-center gap-x-4 gap-y-3 border-t border-rule py-4 sm:grid-cols-[7rem_1fr_auto] sm:gap-x-6">

      <img
        src={
          film.judul === 'Interstellar'
            ? 'https://placehold.co/300x450?text=Interstellar'
            : film.judul === 'Inception'
              ? 'https://placehold.co/300x450?text=Inception'
              : 'https://placehold.co/300x450?text=Poster+Film'
        }
        alt={`Poster ${film.judul}`}
        loading="lazy"
        width="112"
        height="168"
        className="h-24 w-16 rounded-md object-cover"
      />

      <div className="min-w-0">
        <span className="text-3xl font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl">
          {film.tahun}
        </span>

        <h3 className="truncate text-lg font-semibold leading-snug sm:text-xl">
          {film.judul}
        </h3>

        <p className="mt-0.5 text-sm text-muted">{film.genre}</p>
      </div>

      {canEdit && (
        <div className="col-start-2 flex gap-2 sm:col-start-3">
          {confirming ? (
            <>
              <button
                type="button"
                onClick={() => onDelete(film)}
                className="rounded-md bg-danger px-3 py-2 text-sm font-medium text-white"
              >
                Ya, hapus
              </button>

              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-md border border-rule px-3 py-2 text-sm font-medium"
              >
                Batal
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onEdit(film)}
                aria-label={`Ubah ${film.judul}`}
                className="rounded-md border border-rule px-3 py-2 text-sm font-medium hover:bg-sheet"
              >
                Ubah
              </button>

              <button
                type="button"
                onClick={() => setConfirming(true)}
                aria-label={`Hapus ${film.judul}`}
                className="rounded-md px-3 py-2 text-sm font-medium text-danger hover:bg-sheet"
              >
                Hapus
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

export default memo(FilmRow);
