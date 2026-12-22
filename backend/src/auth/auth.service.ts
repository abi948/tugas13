import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readAuthConfig, TOKEN_TTL_SECONDS } from './auth.config';
import { signToken, TokenPayload, verifyToken } from './token';

const MAX_GAGAL = 5;
const JENDELA_MS = 60_000;

// Membandingkan hash agar panjang input tidak bocor lewat waktu eksekusi
const hash = (s: string) => createHash('sha256').update(s).digest();
const samaPersis = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

@Injectable()
export class AuthService {
  private readonly gagal = new Map<string, { jumlah: number; reset: number }>();

  login(username: string, password: string, ip = 'unknown', now = Date.now()) {
    const cfg = readAuthConfig();
    if (!cfg) {
      throw new ServiceUnavailableException(
        'Autentikasi belum dikonfigurasi: isi AUTH_USERNAME, AUTH_PASSWORD, dan AUTH_SECRET (min. 32 karakter) di backend/.env',
      );
    }

    const rec = this.gagal.get(ip);
    if (rec && rec.reset > now && rec.jumlah >= MAX_GAGAL) {
      throw new HttpException(
        'Terlalu banyak percobaan login. Coba lagi sebentar lagi.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Kedua perbandingan selalu dijalankan (tanpa short-circuit)
    const userOk = samaPersis(username, cfg.username);
    const passOk = samaPersis(password, cfg.password);
    if (!(userOk && passOk)) {
      const aktif = rec && rec.reset > now ? rec : { jumlah: 0, reset: now + JENDELA_MS };
      aktif.jumlah += 1;
      this.gagal.set(ip, aktif);
      throw new UnauthorizedException('Username atau password salah');
    }

    this.gagal.delete(ip);
    return {
      token: signToken(cfg.username, cfg.secret, TOKEN_TTL_SECONDS, now),
      expiresIn: TOKEN_TTL_SECONDS,
      username: cfg.username,
    };
  }

  /** null bila token tidak valid atau auth belum dikonfigurasi. */
  verify(token: string): TokenPayload | null {
    const cfg = readAuthConfig();
    return cfg ? verifyToken(token, cfg.secret) : null;
  }
}
