import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveConfig,
  normalizeBaseUrl,
  DEFAULT_API_BASE_URL,
  DEFAULT_TIMEOUT_MS,
} from '../src/core/config';

test('resolveConfig falls back to defaults when env is empty', () => {
  const cfg = resolveConfig({});
  assert.equal(cfg.apiBaseUrl, DEFAULT_API_BASE_URL);
  assert.equal(cfg.googleClientId, null);
  assert.equal(cfg.apiTimeoutMs, DEFAULT_TIMEOUT_MS);
});

test('resolveConfig reads and normalizes env values', () => {
  const cfg = resolveConfig({
    EXPO_PUBLIC_API_BASE_URL: 'https://example.test/api/',
    EXPO_PUBLIC_GOOGLE_CLIENT_ID: 'abc.apps.googleusercontent.com',
    EXPO_PUBLIC_API_TIMEOUT_MS: '5000',
  });
  assert.equal(cfg.apiBaseUrl, 'https://example.test/api');
  assert.equal(cfg.googleClientId, 'abc.apps.googleusercontent.com');
  assert.equal(cfg.apiTimeoutMs, 5000);
});

test('resolveConfig ignores blank / invalid values', () => {
  const cfg = resolveConfig({
    EXPO_PUBLIC_API_BASE_URL: '   ',
    EXPO_PUBLIC_GOOGLE_CLIENT_ID: '  ',
    EXPO_PUBLIC_API_TIMEOUT_MS: 'not-a-number',
  });
  assert.equal(cfg.apiBaseUrl, DEFAULT_API_BASE_URL);
  assert.equal(cfg.googleClientId, null);
  assert.equal(cfg.apiTimeoutMs, DEFAULT_TIMEOUT_MS);
});

test('normalizeBaseUrl strips trailing slashes', () => {
  assert.equal(normalizeBaseUrl('https://x.test///'), 'https://x.test');
  assert.equal(normalizeBaseUrl('https://x.test'), 'https://x.test');
});
