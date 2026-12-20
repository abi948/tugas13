import { describe, it, expect } from 'vitest';
import { paginate } from './paginate';

const items = Array.from({ length: 45 }, (_, i) => i + 1); // 1..45

describe('paginate', () => {
  it('mengambil halaman pertama dengan metadata yang benar (happy path)', () => {
    const result = paginate(items, 1, 20);

    expect(result.items).toHaveLength(20);
    expect(result.items[0]).toBe(1);
    expect(result.items[19]).toBe(20);
    expect(result).toMatchObject({
      page: 1,
      total: 45,
      totalPages: 3,
      hasPrev: false,
      hasNext: true,
      from: 1,
      to: 20,
    });
  });

  it('halaman terakhir berisi sisa data saja', () => {
    const result = paginate(items, 3, 20);

    expect(result.items).toEqual([41, 42, 43, 44, 45]);
    expect(result).toMatchObject({ hasPrev: true, hasNext: false, from: 41, to: 45 });
  });

  it('menjepit halaman di luar rentang ke halaman valid terdekat (edge case)', () => {
    const terlalu = paginate(items, 99, 20);
    const nol = paginate(items, 0, 20);
    const negatif = paginate(items, -5, 20);

    expect(terlalu.page).toBe(3);
    expect(nol.page).toBe(1);
    expect(negatif.page).toBe(1);
  });

  it('daftar kosong menghasilkan satu halaman kosong', () => {
    const result = paginate([], 1, 20);

    expect(result).toMatchObject({
      items: [],
      total: 0,
      totalPages: 1,
      hasPrev: false,
      hasNext: false,
      from: 0,
      to: 0,
    });
  });

  it('melempar RangeError bila pageSize tidak valid', () => {
    expect(() => paginate(items, 1, 0)).toThrow(RangeError);
    expect(() => paginate(items, 1, -3)).toThrow(RangeError);
    expect(() => paginate(items, 1, 2.5)).toThrow(RangeError);
  });

  it('anggap input bukan array sebagai daftar kosong dan tidak mengubah array asli', () => {
    const salinan = [...items];

    const dariNull = paginate(null, 1, 10);
    paginate(items, 2, 10);

    expect(dariNull.items).toEqual([]);
    expect(dariNull.total).toBe(0);
    expect(items).toEqual(salinan);
  });
});
