import { test } from 'node:test';
import assert from 'node:assert/strict';

import { makeToken, isValidTokenString, isExpired, authHeader } from '../src/core/auth/token';

const NOW = 1_000_000;

test('makeToken sets defaults and computes expiry', () => {
  const token = makeToken('  abcdef0123456789  ', { expiresInSeconds: 60, now: NOW });
  assert.equal(token.accessToken, 'abcdef0123456789');
  assert.equal(token.tokenType, 'Bearer');
  assert.equal(token.expiresAt, NOW + 60_000);
});

test('isValidTokenString enforces length and no whitespace', () => {
  assert.equal(isValidTokenString('short'), false);
  assert.equal(isValidTokenString('has space in it here'), false);
  assert.equal(isValidTokenString('abcdef0123456789abcdef'), true);
});

test('isExpired honours the skew window', () => {
  const token = makeToken('abcdef0123456789abcd', { expiresInSeconds: 60, now: NOW });
  assert.equal(isExpired(token, NOW), false);
  assert.equal(isExpired(token, NOW + 60_000), true);
  // Within the 30s skew before the hard expiry, treat as expired.
  assert.equal(isExpired(token, NOW + 60_000 - 10_000), true);
});

test('isExpired is false when no expiry is known', () => {
  const token = makeToken('abcdef0123456789abcd');
  assert.equal(isExpired(token, NOW), false);
});

test('authHeader formats the Authorization value', () => {
  const token = makeToken('abcdef0123456789abcd', { tokenType: 'Bearer' });
  assert.equal(authHeader(token), 'Bearer abcdef0123456789abcd');
});
