import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Pseudo-random deterministik: hasil seed selalu sama di setiap mesin
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GENRES = [
  'Action',
  'Drama',
  'Comedy',
  'Horror',
  'Sci-Fi',
  'Thriller',
  'Romance',
  'Animation',
  'Documentary',
  'Fantasy',
];

const CLASSICS: { judul: string; genre: string; tahun: number }[] = [
  { judul: 'Interstellar', genre: 'Sci-Fi', tahun: 2014 },
  { judul: 'Inception', genre: 'Action', tahun: 2010 },
  { judul: 'The Conjuring', genre: 'Horror', tahun: 2013 },
  { judul: 'Parasite', genre: 'Thriller', tahun: 2019 },
  { judul: 'Spirited Away', genre: 'Animation', tahun: 2001 },
  { judul: 'The Godfather', genre: 'Drama', tahun: 1972 },
  { judul: 'Pengabdi Setan', genre: 'Horror', tahun: 2017 },
  { judul: 'Laskar Pelangi', genre: 'Drama', tahun: 2008 },
  { judul: 'The Raid', genre: 'Action', tahun: 2011 },
  { judul: 'Dilan 1990', genre: 'Romance', tahun: 2018 },
];

const AWAL = ['Senja', 'Malam', 'Fajar', 'Bayangan', 'Rahasia', 'Jejak', 'Pulang', 'Hujan', 'Langit', 'Kota', 'Samudra', 'Rindu', 'Cermin', 'Perjalanan', 'Mimpi'];
const AKHIR = ['di Stasiun Tua', 'yang Hilang', 'Terakhir', 'di Ujung Jalan', 'Tanpa Nama', 'Kedua', 'dari Seberang', 'di Balik Kabut', 'Pertama', 'di Kota Kecil', 'Abadi', 'yang Sunyi'];

async function main() {
  const rand = mulberry32(2026);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  const films = [...CLASSICS];
  const used = new Set(films.map((f) => f.judul));
  const TOTAL = 500;

  while (films.length < TOTAL) {
    const judul = `${pick(AWAL)} ${pick(AKHIR)}`;
    // Tambahkan nomor bila judul bentrok supaya tetap unik
    const unik = used.has(judul) ? `${judul} ${films.length}` : judul;
    used.add(unik);
    films.push({
      judul: unik,
      genre: pick(GENRES),
      tahun: 1975 + Math.floor(rand() * 51), // 1975–2025
    });
  }

  await prisma.$executeRawUnsafe('TRUNCATE TABLE "Film" RESTART IDENTITY');
  await prisma.film.createMany({ data: films });
  console.log(`Seed selesai: ${films.length} film dimasukkan.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
