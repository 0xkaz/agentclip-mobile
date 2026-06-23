import { test } from 'node:test';
import assert from 'node:assert/strict';

import { resolveGoogleClientId } from '../src/core/auth/oauth';

test('prefers the platform-specific client id', () => {
  const ids = { default: 'web-id', ios: 'ios-id', android: 'android-id' };
  assert.equal(resolveGoogleClientId('ios', ids), 'ios-id');
  assert.equal(resolveGoogleClientId('android', ids), 'android-id');
});

test('falls back to the default client id', () => {
  assert.equal(resolveGoogleClientId('web', { default: 'web-id' }), 'web-id');
  assert.equal(resolveGoogleClientId('ios', { default: 'web-id' }), 'web-id');
});

test('returns null when nothing is configured', () => {
  assert.equal(resolveGoogleClientId('ios', {}), null);
  assert.equal(resolveGoogleClientId('ios', { ios: '   ' }), null);
});
