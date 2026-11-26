import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
  verifyTimingSafeSecret,
} from './authCrypto.ts';

test('hashPassword and verifyPassword use salted scrypt and reject wrong passwords', () => {
  const hash1 = hashPassword('cmaPass123');
  const hash2 = hashPassword('cmaPass123');
  assert.notEqual(hash1, hash2);
  assert.equal(verifyPassword('cmaPass123', hash1), true);
  assert.equal(verifyPassword('wrongPass', hash1), false);
  assert.equal(verifyPassword('cmaPass123', 'malformed'), false);
});

test('signAuthToken and verifyAuthToken sign, validate, and enforce expiration', () => {
  const secret = 'test-signing-secret-123456';
  const token = signAuthToken({ uid: 'student-1', role: 'student' }, secret, 60_000);
  const decoded = verifyAuthToken(token, secret);
  assert.equal(decoded?.uid, 'student-1');
  assert.equal(decoded?.role, 'student');
  assert.equal(verifyAuthToken(token, 'wrong-secret'), null);

  const expired = signAuthToken({ uid: 'student-1', role: 'student' }, secret, -1_000);
  assert.equal(verifyAuthToken(expired, secret), null);
});

test('verifyTimingSafeSecret checks passcodes safely', () => {
  assert.equal(verifyTimingSafeSecret('admin1234', 'admin1234'), true);
  assert.equal(verifyTimingSafeSecret('admin123', 'admin1234'), false);
  assert.equal(verifyTimingSafeSecret('', 'admin1234'), false);
});
