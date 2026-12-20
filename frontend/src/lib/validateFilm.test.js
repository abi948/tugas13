import { describe, it, expect } from 'vitest';
import { validateFilm, JUDUL_MAX, GENRE_MAX } from './validateFilm';

// Tanggal tetap supaya test tidak berubah hasilnya ketika tahun berganti
const NOW = new Date('2026-12-21T00:00:00Z');

describe('validateFilm', () => {
  it('menerima data film yang lengkap dan valid (happy path)', () => {
    // Arrange
    const input = { judul: 'Interstellar', genre: 'Sci-Fi', tahun: 2014 };
    // Act
    const result = validateFilm(input, NOW);
    // Assert
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ judul: 'Interstellar', genre: 'Sci-Fi', tahun: 2014 });
  });

  it('men-trim spasi dan mengubah tahun string menjadi number', () => {
    const input = { judul: '  Inception  ', genre: ' Action ', tahun: ' 2010 ' };

    const result = validateFilm(input, NOW);

    expect(result.valid).toBe(true);
    expect(result.values).toEqual({ judul: 'Inception', genre: 'Action', tahun: 2010 });
  });

  it('menolak judul dan genre kosong atau hanya spasi (edge case)', () => {
    const input = { judul: '   ', genre: '', tahun: 2010 };

    const result = validateFilm(input, NOW);

    expect(result.valid).toBe(false);
    expect(result.errors.judul).toBe('Judul wajib diisi.');
    expect(result.errors.genre).toBe('Genre wajib diisi.');
    expect(result.errors.tahun).toBeUndefined();
  });

  it('menolak judul dan genre yang melebihi batas karakter', () => {
    const input = {
      judul: 'a'.repeat(JUDUL_MAX + 1),
      genre: 'b'.repeat(GENRE_MAX + 1),
      tahun: 2010,
    };

    const result = validateFilm(input, NOW);

    expect(result.valid).toBe(false);
    expect(result.errors.judul).toContain(String(JUDUL_MAX));
    expect(result.errors.genre).toContain(String(GENRE_MAX));
  });

  it.each([
    ['kosong', '', 'Tahun wajib diisi.'],
    ['teks', 'abc', 'Tahun harus berupa bilangan bulat.'],
    ['desimal', 2010.5, 'Tahun harus berupa bilangan bulat.'],
    ['terlalu lama', 1700, 'Tahun harus antara 1888 dan 2031.'],
    ['terlalu jauh di depan', 2032, 'Tahun harus antara 1888 dan 2031.'],
  ])('menolak tahun %s', (_label, tahun, pesan) => {
    const input = { judul: 'Film', genre: 'Drama', tahun };

    const result = validateFilm(input, NOW);

    expect(result.valid).toBe(false);
    expect(result.errors.tahun).toBe(pesan);
  });

  it('menerima batas tahun terendah (1888) dan tertinggi (tahun ini + 5)', () => {
    const awal = validateFilm({ judul: 'A', genre: 'B', tahun: 1888 }, NOW);
    const akhir = validateFilm({ judul: 'A', genre: 'B', tahun: 2031 }, NOW);

    expect(awal.valid).toBe(true);
    expect(akhir.valid).toBe(true);
  });

  it('tidak melempar error untuk input null/undefined dan tidak memodifikasi input', () => {
    const input = Object.freeze({ judul: ' X ', genre: 'Y', tahun: '2000' });

    const dariNull = validateFilm(null, NOW);
    const dariUndefined = validateFilm(undefined, NOW);
    const dariFrozen = validateFilm(input, NOW);

    expect(dariNull.valid).toBe(false);
    expect(dariUndefined.valid).toBe(false);
    expect(dariFrozen.valid).toBe(true);
    expect(input.judul).toBe(' X ');
  });
});
