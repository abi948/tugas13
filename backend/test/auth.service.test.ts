import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { AuthService } from '../src/auth/auth.service';
import { AuthGuard } from '../src/auth/auth.guard';
import { checkAuthConfig } from '../src/auth/auth.config';

const SECRET = 's'.repeat(40);

beforeEach(() => {
  process.env.AUTH_USERNAME = 'admin';
  process.env.AUTH_PASSWORD = 'rahasia-banget';
  process.env.AUTH_SECRET = SECRET;
});

const status = (e: any) => e?.getStatus?.();

test('login benar menghasilkan token yang lolos guard', () => {
  const svc = new AuthService();
  const { token, username } = svc.login('admin', 'rahasia-banget');
  assert.equal(username, 'admin');
  const guard = new AuthGuard(svc);
  const ctx: any = { switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${token}` } }) }) };
  assert.equal(guard.canActivate(ctx), true);
});

test('guard menolak tanpa token, skema salah, atau token palsu (401)', () => {
  const guard = new AuthGuard(new AuthService());
  for (const authorization of [undefined, 'Basic abc', 'Bearer', 'Bearer palsu.palsu.palsu']) {
    const ctx: any = { switchToHttp: () => ({ getRequest: () => ({ headers: { authorization } }) }) };
    assert.throws(() => guard.canActivate(ctx), (e) => status(e) === 401);
  }
});

test('username/password salah ditolak 401, dan diblokir 429 setelah 5 kali gagal', () => {
  const svc = new AuthService();
  for (let i = 0; i < 5; i++) {
    assert.throws(() => svc.login('admin', 'salah', '1.1.1.1'), (e) => status(e) === 401);
  }
  assert.throws(() => svc.login('admin', 'rahasia-banget', '1.1.1.1'), (e) => status(e) === 429);
  // IP lain tidak terkena
  assert.ok(svc.login('admin', 'rahasia-banget', '2.2.2.2').token);
});

test('batas percobaan reset setelah jendela waktu lewat', () => {
  const svc = new AuthService();
  const t0 = Date.now();
  for (let i = 0; i < 5; i++) assert.throws(() => svc.login('admin', 'x', '3.3.3.3', t0));
  assert.ok(svc.login('admin', 'rahasia-banget', '3.3.3.3', t0 + 61_000).token);
});

test('tanpa konfigurasi auth: login 503 dan guard menolak semua token', () => {
  delete process.env.AUTH_SECRET;
  const svc = new AuthService();
  assert.throws(() => svc.login('admin', 'rahasia-banget'), (e) => status(e) === 503);
  assert.equal(svc.verify('a.b.c'), null);
});

test('checkAuthConfig: production menolak nilai contoh, development hanya peringatan', () => {
  const contoh = { AUTH_USERNAME: 'admin', AUTH_PASSWORD: 'ganti-password-ini', AUTH_SECRET: SECRET };
  assert.throws(() => checkAuthConfig({ ...contoh, NODE_ENV: 'production' } as any), /masih nilai contoh/);
  assert.doesNotThrow(() => checkAuthConfig({ ...contoh, NODE_ENV: 'development' } as any));
  assert.doesNotThrow(() =>
    checkAuthConfig({ ...contoh, AUTH_PASSWORD: 'kuat-123', NODE_ENV: 'production' } as any),
  );
});
