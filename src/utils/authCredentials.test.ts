import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeFullName,
  normalizeSignInIdentifier,
  normalizeUsername,
  suggestUsernameFromName,
  validatePasswordInput,
} from './authCredentials';

test('normalizeFullName trims extra spaces and enforces minimum length', () => {
  assert.deepEqual(normalizeFullName('  SIDDHARTHA  '), { ok: true, value: 'SIDDHARTHA' });
  assert.equal(normalizeFullName(' A ').ok, false);
});

test('suggestUsernameFromName creates clean lowercase username handle from full name', () => {
  assert.equal(suggestUsernameFromName('SIDDHARTHA'), 'siddhartha');
  assert.equal(suggestUsernameFromName('  Rahul Sharma 22 '), 'rahul_sharma_22');
});

test('normalizeUsername validates clean handles and rejects leading/trailing dots or invalid symbols', () => {
  assert.deepEqual(normalizeUsername(' Sidd.12 '), { ok: true, username: 'sidd.12' });
  assert.equal(normalizeUsername('ab').ok, false);
  assert.equal(normalizeUsername('.bad').ok, false);
  assert.equal(normalizeUsername('user@gmail.com').ok, false);
});

test('normalizeSignInIdentifier accepts student name or username', () => {
  assert.deepEqual(normalizeSignInIdentifier('  SIDDHARTHA  '), { ok: true, value: 'SIDDHARTHA' });
  assert.deepEqual(normalizeSignInIdentifier(' sidd.12 '), { ok: true, value: 'sidd.12' });
  assert.equal(normalizeSignInIdentifier(' ').ok, false);
});

test('validatePasswordInput enforces minimum and maximum lengths', () => {
  assert.equal(validatePasswordInput('12345').ok, false);
  assert.deepEqual(validatePasswordInput('cma2026'), { ok: true, password: 'cma2026' });
});
