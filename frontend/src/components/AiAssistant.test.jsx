// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AiAssistant from './AiAssistant';
import { saveSession } from '../auth/token';

const balasan = (data, ok = true, status = 200) =>
  vi.fn(async () => ({ ok, status, json: async () => (ok ? { data } : data) }));

beforeEach(() => saveSession({ token: 'token-uji', username: 'admin' }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('AiAssistant', () => {
  it('mengirim pertanyaan ke /ai/rekomendasi dan menampilkan hasilnya', async () => {
    const fetchMock = balasan({
      ringkasan: 'Dua film horor untuk Anda.',
      rekomendasi: [{ id: 1, judul: 'Pengabdi Setan', genre: 'Horror', tahun: 2017, alasan: 'Horor lokal.' }],
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup({ delay: null });
    render(<AiAssistant onClose={() => {}} />);

    await user.type(screen.getByLabelText(/Film seperti apa/), 'horor');
    await user.click(screen.getByRole('button', { name: 'Cari rekomendasi' }));

    expect(await screen.findByText('Pengabdi Setan')).toBeTruthy();
    expect(screen.getByText('Dua film horor untuk Anda.')).toBeTruthy();
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/ai\/rekomendasi$/);
    expect(JSON.parse(opts.body)).toEqual({ pertanyaan: 'horor' });
    expect(opts.headers.Authorization).toBe('Bearer token-uji');
  });

  it('tidak memanggil API bila pertanyaan kosong', async () => {
    const fetchMock = balasan({});
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup({ delay: null });
    render(<AiAssistant onClose={() => {}} />);

    await user.click(screen.getByRole('button', { name: 'Cari rekomendasi' }));

    expect(screen.getByRole('alert').textContent).toMatch(/Tulis dulu/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('menampilkan pesan dari server saat AI belum aktif (503)', async () => {
    vi.stubGlobal('fetch', balasan({ message: 'Fitur AI belum aktif: AI_API_KEY belum diisi' }, false, 503));
    const user = userEvent.setup({ delay: null });
    render(<AiAssistant onClose={() => {}} />);

    await user.click(screen.getByRole('button', { name: 'Film horor yang seram' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/belum aktif/);
  });

  it('menyatakan tidak ada hasil bila rekomendasi kosong', async () => {
    vi.stubGlobal('fetch', balasan({ ringkasan: 'Tidak ada.', rekomendasi: [] }));
    const user = userEvent.setup({ delay: null });
    render(<AiAssistant onClose={() => {}} />);

    await user.click(screen.getByRole('button', { name: 'Drama yang bagus' }));

    expect(await screen.findByText(/Tidak ada film di katalog/)).toBeTruthy();
  });
});
