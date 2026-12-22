import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signToken, verifyToken } from '../src/auth/token';

const SECRET = 'x'.repeat(40);

test('token valid dapat diverifikasi dan membawa subject', () => {
  const t = signToken('admin', SECRET, 60);
  assert.equal(verifyToken(t, SECRET)?.sub, 'admin');
});

test('token ditolak bila secret berbeda, dimodifikasi, atau kedaluwarsa', () => {
  const now = Date.now();
  const t = signToken('admin', SECRET, 60, now);
  assert.equal(verifyToken(t, 'y'.repeat(40), now), null);
  const [h, , s] = t.split('.');
  const palsu = Buffer.from(JSON.stringify({ sub: 'hacker', iat: 1, exp: 9999999999 })).toString('base64url');
  assert.equal(verifyToken(`${h}.${palsu}.${s}`, SECRET, now), null);
  assert.equal(verifyToken(t, SECRET, now + 61_000), null);
});

test('input sampah tidak melempar error', () => {
  for (const x of ['', 'a.b', 'a.b.c.d', 'abc', null as any, undefined as any]) {
    assert.equal(verifyToken(x, SECRET), null);
  }
});
