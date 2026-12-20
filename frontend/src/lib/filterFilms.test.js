import { describe, it, expect } from 'vitest';
import { filterFilms, getGenres, ALL_GENRES } from './filterFilms';

const films = [
  { id: 1, judul: 'Interstellar', genre: 'Sci-Fi', tahun: 2014 },
  { id: 2, judul: 'Inception', genre: 'Action', tahun: 2010 },
  { id: 3, judul: 'The Conjuring', genre: 'Horror', tahun: 2013 },
  { id: 4, judul: 'Pengabdi Setan', genre: 'Horror', tahun: 2017 },
  { id: 5, judul: 'Amélie', genre: 'Romance', tahun: 2001 },
];

describe('filterFilms', () => {
  it('mengembalikan semua film bila query kosong dan genre Semua (happy path)', () => {
    const result = filterFilms(films, { query: '', genre: ALL_GENRES });

    expect(result).toHaveLength(5);
    expect(result.map((f) => f.id)).toEqual([1, 2, 3, 4, 5]);
  });

  it('mencari judul tanpa membedakan huruf besar/kecil dan spasi di tepi', () => {
    const result = filterFilms(films, { query: '  INCEP ' });

    expect(result.map((f) => f.judul)).toEqual(['Inception']);
  });

  it('menyaring berdasarkan genre', () => {
    const result = filterFilms(films, { genre: 'Horror' });

    expect(result.map((f) => f.id)).toEqual([3, 4]);
  });

  it('menggabungkan query dan genre sekaligus', () => {
    const result = filterFilms(films, { query: 'setan', genre: 'Horror' });
    const tidakCocok = filterFilms(films, { query: 'setan', genre: 'Action' });

    expect(result.map((f) => f.id)).toEqual([4]);
    expect(tidakCocok).toEqual([]);
  });

  it('juga mencocokkan tahun dan mengabaikan diakritik', () => {
    const byTahun = filterFilms(films, { query: '2013' });
    const byDiakritik = filterFilms(films, { query: 'amelie' });

    expect(byTahun.map((f) => f.id)).toEqual([3]);
    expect(byDiakritik.map((f) => f.id)).toEqual([5]);
  });

  it('mengembalikan array kosong bila tidak ada yang cocok (edge case)', () => {
    expect(filterFilms(films, { query: 'zzz' })).toEqual([]);
  });

  it('aman terhadap input bukan array dan tidak memodifikasi array asli', () => {
    const salinan = [...films];

    const hasil = filterFilms(films, {});

    expect(filterFilms(null)).toEqual([]);
    expect(filterFilms(undefined, { query: 'a' })).toEqual([]);
    expect(hasil).not.toBe(films); // array baru
    expect(films).toEqual(salinan);
  });
});

describe('getGenres', () => {
  it('mengembalikan genre unik yang terurut A–Z', () => {
    expect(getGenres(films)).toEqual(['Action', 'Horror', 'Romance', 'Sci-Fi']);
  });

  it('mengabaikan genre kosong/tidak valid dan input bukan array', () => {
    const kotor = [{ genre: '' }, { genre: '  ' }, {}, null, { genre: 'Drama' }];

    expect(getGenres(kotor)).toEqual(['Drama']);
    expect(getGenres(null)).toEqual([]);
  });
});
