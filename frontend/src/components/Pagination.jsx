export default function Pagination({ page, totalPages, from, to, total, hasPrev, hasNext, onChange }) {
  if (total === 0) return null;

  const btn =
    'rounded-md border border-rule bg-sheet px-4 py-2.5 text-sm font-medium enabled:hover:border-ink disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <nav
      aria-label="Halaman daftar film"
      className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink pt-4"
    >
      <p className="text-sm text-muted">
        Menampilkan {from}–{to} dari {total} film
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className={btn} disabled={!hasPrev} onClick={() => onChange(page - 1)}>
          Sebelumnya
        </button>
        <span className="min-w-24 text-center text-sm font-medium tabular-nums">
          {page} / {totalPages}
        </span>
        <button type="button" className={btn} disabled={!hasNext} onClick={() => onChange(page + 1)}>
          Berikutnya
        </button>
      </div>
    </nav>
  );
}
