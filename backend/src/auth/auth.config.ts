import { Logger } from '@nestjs/common';

export const TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 jam
const PLACEHOLDER_PASSWORD = 'ganti-password-ini';
const PLACEHOLDER_SECRET = 'ganti-dengan-string-acak-panjang-minimal-32-karakter';

export interface AuthConfig {
  username: string;
  password: string;
  secret: string;
}

/** Membaca konfigurasi auth dari env; null bila belum lengkap/valid. */
export function readAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig | null {
  const username = env.AUTH_USERNAME?.trim();
  const password = env.AUTH_PASSWORD;
  const secret = env.AUTH_SECRET;
  if (!username || !password || !secret || secret.length < 32) return null;
  return { username, password, secret };
}

/**
 * Dipanggil saat server start. Di production konfigurasi yang kosong atau masih
 * berupa contoh dari .env.example menghentikan server; di development hanya peringatan.
 */
export function checkAuthConfig(env: NodeJS.ProcessEnv = process.env): void {
  const logger = new Logger('AuthConfig');
  const cfg = readAuthConfig(env);
  const problems: string[] = [];

  if (!cfg) {
    problems.push('AUTH_USERNAME/AUTH_PASSWORD/AUTH_SECRET belum lengkap (AUTH_SECRET minimal 32 karakter)');
  } else {
    if (cfg.password === PLACEHOLDER_PASSWORD) problems.push('AUTH_PASSWORD masih nilai contoh');
    if (cfg.secret === PLACEHOLDER_SECRET) problems.push('AUTH_SECRET masih nilai contoh');
  }

  if (problems.length === 0) return;
  const pesan = `Konfigurasi autentikasi bermasalah: ${problems.join('; ')}.`;
  if (env.NODE_ENV === 'production') throw new Error(pesan);
  logger.warn(`${pesan} Ganti sebelum deployment.`);
}
