import { useEffect, useRef, useState } from 'react';

export default function LoginForm({ onLogin, onClose }) {
  const dialogRef = useRef(null);
  const [values, setValues] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!values.username.trim() || !values.password) {
      setError('Username dan password wajib diisi.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onLogin(values.username.trim(), values.password);
      dialogRef.current?.close();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const field = 'mt-1 w-full rounded-md border border-rule bg-white px-3 py-2.5 text-base';

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
      aria-labelledby="login-title"
      className="m-auto w-[min(92vw,24rem)] rounded-lg bg-sheet p-0 text-ink shadow-xl"
    >
      <form onSubmit={handleSubmit} noValidate className="p-6">
        <h2 id="login-title" className="text-2xl font-bold tracking-tight">Masuk</h2>
        <p className="mt-1 text-sm text-muted">Diperlukan untuk mengubah data film dan memakai AI.</p>

        <div className="mt-5">
          <label htmlFor="username" className="text-sm font-medium">Username</label>
          <input id="username" value={values.username} onChange={set('username')} className={field} autoComplete="username" />
        </div>
        <div className="mt-4">
          <label htmlFor="password" className="text-sm font-medium">Password</label>
          <input id="password" type="password" value={values.password} onChange={set('password')} className={field} autoComplete="current-password" />
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => dialogRef.current.close()} className="rounded-md border border-rule px-4 py-2.5 text-sm font-medium">
            Batal
          </button>
          <button type="submit" disabled={busy} className="rounded-md bg-cobalt px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? 'Memeriksa…' : 'Masuk'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
