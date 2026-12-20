// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App, { PAGE_SIZE } from './App';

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
  beforeEach(() => mockApi(makeFilms(100)));
  afterEach(() => {
    cleanup();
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
    expect(screen.getByText('101 dari 101 film')).toBeTruthy();
  });
});
