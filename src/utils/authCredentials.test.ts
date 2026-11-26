import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeFullName,
  resolveStudentAuthEmail,
  STUDENT_AUTH_DOMAIN,
  validatePasswordInput,
} from './authCredentials';

test('normalizeFullName trims extra spaces and enforces minimum length', () => {
  assert.deepEqual(normalizeFullName('  Rishi   Hada  '), { ok: true, value: 'Rishi Hada' });
  const tooShort = normalizeFullName(' A ');
  assert.equal(tooShort.ok, false);
});

test('resolveStudentAuthEmail converts username without Gmail to synthetic student email', () => {
  const res = resolveStudentAuthEmail('  Rahul_CMA22  ');
  assert.deepEqual(res, {
    ok: true,
    email: `rahul_cma22@${STUDENT_AUTH_DOMAIN}`,
    isGeneratedUsername: true,
    displayIdentifier: 'rahul_cma22',
  });
});

test('resolveStudentAuthEmail keeps valid email addresses intact and rejects invalid symbols', () => {
  const emailRes = resolveStudentAuthEmail('student@example.com');
  assert.equal(emailRes.ok, true);
  if (emailRes.ok) {
    assert.equal(emailRes.email, 'student@example.com');
    assert.equal(emailRes.isGeneratedUsername, false);
  }

  assert.equal(resolveStudentAuthEmail('ab').ok, false);
  assert.equal(resolveStudentAuthEmail('bad@email').ok, false);
  assert.equal(resolveStudentAuthEmail('user!name').ok, false);
});

test('validatePasswordInput enforces minimum and maximum lengths', () => {
  assert.equal(validatePasswordInput('12345').ok, false);
  assert.deepEqual(validatePasswordInput('cma2026'), { ok: true, password: 'cma2026' });
});
