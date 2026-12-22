// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App, { PAGE_SIZE } from './App';
import { saveSession } from './auth/token';

// jsdom belum punya scrollIntoView
Element.prototype.scrollIntoView = vi.fn();
HTMLDialogElement.prototype.showModal ??= function showModal() { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ??= function close() { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };

const GENRES = ['Action', 'Drama', 'Horror'];
const makeFilms = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    judul: `Film ${String(i + 1).padStart(3, '0')}`,
    genre: GENRES[i % GENRES.length],
    tahun: 1990 + (i % 30),
  }));

function mockApi(films) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => ({ message: 'ok', data: films }) })),
  );
}

const rowsCount = () => within(screen.getByRole('main')).queryAllByRole('listitem').length;

describe('App (optimisasi performa)', () => {
  beforeEach(() => {
    mockApi(makeFilms(100));
    saveSession({ token: 'token-uji', username: 'admin' }); // sudah login
  });
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('hanya merender satu halaman (20 baris) dari 100 film', async () => {
    render(<App />);

    await screen.findByText(/Menampilkan 1–20 dari 100 film/);

    expect(rowsCount()).toBe(PAGE_SIZE);
  });

  it('berpindah halaman dengan tombol Berikutnya', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);

    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));

    expect(screen.getByText(/Menampilkan 21–40 dari 100 film/)).toBeTruthy();
    expect(screen.getByText('Film 021')).toBeTruthy();
  });

  it('pencarian di-debounce: daftar belum berubah saat mengetik, berubah setelah jeda', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);

    await user.type(screen.getByLabelText(/Cari judul/), 'Film 050');

    // Segera setelah mengetik: filter belum dijalankan (masih 100 film)
    expect(screen.getByText('100 dari 100 film')).toBeTruthy();

    // Setelah jeda SEARCH_DELAY: filter berjalan sekali
    expect(await screen.findByText('1 dari 100 film')).toBeTruthy();
    expect(rowsCount()).toBe(1);
  });

  it('memfilter berdasarkan genre dan kembali ke halaman 1', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);
    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));

    await user.click(screen.getByRole('button', { name: 'Horror' }));

    expect(screen.getByText(/Menampilkan 1–20 dari 33 film/)).toBeTruthy();
  });

  it('menampilkan pesan error dan tombol coba lagi saat API gagal', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    render(<App />);

    expect(await screen.findByText('Daftar film gagal dimuat.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeTruthy();
  });
  it('membuka form (lazy), menampilkan error validasi, lalu menyimpan film valid', async () => {
    const user = userEvent.setup({ delay: null });
    const fetchMock = vi.fn(async (url, opts) => {
      if (opts?.method === 'POST') {
        const body = JSON.parse(opts.body);
        return { ok: true, json: async () => ({ data: { id: 101, ...body } }) };
      }
      return { ok: true, json: async () => ({ data: makeFilms(100) }) };
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);

    await user.click(screen.getByRole('button', { name: 'Tambah film' }));
    await user.click(await screen.findByRole('button', { name: 'Simpan film' }));

    expect(screen.getByText('Judul wajib diisi.')).toBeTruthy();
    expect(screen.getByText('Genre wajib diisi.')).toBeTruthy();
    expect(screen.getByText('Tahun wajib diisi.')).toBeTruthy();
    expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);

    await user.type(screen.getByLabelText('Judul'), 'Film Baru');
    await user.type(screen.getByRole('combobox', { name: 'Genre' }), 'Drama');
    await user.type(screen.getByLabelText('Tahun'), '2024');
    await user.click(screen.getByRole('button', { name: 'Simpan film' }));

    expect(await screen.findByText('“Film Baru” ditambahkan.')).toBeTruthy();
    const post = fetchMock.mock.calls.find(([, o]) => o?.method === 'POST');
    expect(post[1].headers.Authorization).toBe('Bearer token-uji');
    expect(screen.getByText('101 dari 101 film')).toBeTruthy();
  });
});

describe('App (autentikasi)', () => {
  const guestFetch = (loginReply) =>
    vi.fn(async (url, opts) => {
      if (String(url).endsWith('/auth/login')) return loginReply(opts);
      return { ok: true, json: async () => ({ data: makeFilms(30) }) };
    });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('tamu hanya melihat tombol Masuk dan tidak ada tombol ubah/hapus/AI', async () => {
    vi.stubGlobal('fetch', guestFetch(() => ({})));
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);

    expect(screen.getByRole('button', { name: 'Masuk' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tambah film' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tanya AI' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Ubah / })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Hapus / })).toBeNull();
  });

  it('login berhasil membuka kontrol admin dan menyimpan sesi; keluar menguncinya lagi', async () => {
    const fetchMock = guestFetch(() => ({
      ok: true,
      json: async () => ({ data: { token: 'jwt-123', expiresIn: 28800, username: 'admin' } }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);

    await user.click(screen.getByRole('button', { name: 'Masuk' }));
    await user.type(await screen.findByLabelText('Username'), 'admin');
    await user.type(screen.getByLabelText('Password'), 'rahasia');
    await user.click(screen.getAllByRole('button', { name: 'Masuk' }).at(-1));

    expect(await screen.findByRole('button', { name: 'Tambah film' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Ubah / }).length).toBe(20);
    expect(JSON.parse(sessionStorage.getItem('sinemalist.auth')).token).toBe('jwt-123');
    const loginCall = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/auth/login'));
    expect(JSON.parse(loginCall[1].body)).toEqual({ username: 'admin', password: 'rahasia' });

    await user.click(screen.getByRole('button', { name: /Keluar/ }));

    expect(screen.queryByRole('button', { name: 'Tambah film' })).toBeNull();
    expect(sessionStorage.getItem('sinemalist.auth')).toBeNull();
  });

  it('login gagal menampilkan pesan dari server dan tetap sebagai tamu', async () => {
    vi.stubGlobal('fetch', guestFetch(() => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Username atau password salah' }),
    })));
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);

    await user.click(screen.getByRole('button', { name: 'Masuk' }));
    await user.type(await screen.findByLabelText('Username'), 'admin');
    await user.type(screen.getByLabelText('Password'), 'salah');
    await user.click(screen.getAllByRole('button', { name: 'Masuk' }).at(-1));

    expect((await screen.findByRole('alert')).textContent).toBe('Username atau password salah');
    expect(screen.queryByRole('button', { name: 'Tambah film' })).toBeNull();
  });

  it('sesi yang ditolak server (401) mengembalikan ke mode tamu', async () => {
    saveSession({ token: 'kedaluwarsa', username: 'admin' });
    vi.stubGlobal('fetch', vi.fn(async (url, opts) => {
      if (opts?.method === 'DELETE') {
        return { ok: false, status: 401, json: async () => ({ message: 'Silakan login terlebih dahulu' }) };
      }
      return { ok: true, json: async () => ({ data: makeFilms(30) }) };
    }));
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await screen.findByText(/Menampilkan 1–20/);

    await user.click(screen.getByRole('button', { name: 'Hapus Film 001' }));
    await user.click(screen.getByRole('button', { name: 'Ya, hapus' }));

    expect(await screen.findByText(/Sesi berakhir/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Masuk' })).toBeTruthy();
    expect(sessionStorage.getItem('sinemalist.auth')).toBeNull();
  });
});
