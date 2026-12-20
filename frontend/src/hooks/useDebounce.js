import { useEffect, useState } from 'react';

/**
 * Mengembalikan `value` yang baru berubah setelah `delay` ms tanpa perubahan.
 * Dipakai pada input pencarian agar filter tidak dijalankan di setiap ketikan.
 */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
