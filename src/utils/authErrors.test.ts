import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFirebaseAuthCode, parseAuthError } from './authErrors';

test('extractFirebaseAuthCode reads code property or Firebase message code', () => {
  assert.equal(extractFirebaseAuthCode({ code: 'auth/popup-blocked' }), 'auth/popup-blocked');
  assert.equal(
    extractFirebaseAuthCode(new Error('Firebase: Error (auth/unauthorized-domain).')),
    'auth/unauthorized-domain',
  );
  assert.equal(extractFirebaseAuthCode(new Error('Unknown failure')), null);
});

test('parseAuthError handles popup-blocked differently in iframe vs top-level tab', () => {
  const inIframe = parseAuthError({ code: 'auth/popup-blocked' }, { inIframe: true });
  assert.equal(inIframe.silent, false);
  assert.equal(inIframe.suggestNewTab, true);
  assert.equal(inIframe.allowRedirectFallback, false);

  const topLevel = parseAuthError({ code: 'auth/popup-blocked' }, { inIframe: false });
  assert.equal(topLevel.silent, false);
  assert.equal(topLevel.suggestNewTab, false);
  assert.equal(topLevel.allowRedirectFallback, true);
});

test('parseAuthError surfaces unauthorized-domain with exact hostname', () => {
  const parsed = parseAuthError(
    { code: 'auth/unauthorized-domain' },
    { hostname: 'localhost', inIframe: false },
  );
  assert.equal(parsed.silent, false);
  assert.equal(parsed.code, 'auth/unauthorized-domain');
  assert.ok(parsed.message.includes('"localhost"'));
  assert.ok(parsed.message.includes('Authorized domains'));
});

test('parseAuthError keeps user-closed popup silent', () => {
  const closed = parseAuthError({ code: 'auth/popup-closed-by-user' });
  assert.equal(closed.silent, true);
  assert.equal(closed.message, '');
});
