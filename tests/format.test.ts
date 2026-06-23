import { test } from 'node:test';
import assert from 'node:assert/strict';

import { relativeTime, isoDate, normalizeTag, parseTags } from '../src/core/lib/format';

const NOW = Date.parse('2026-06-20T12:00:00Z');

test('relativeTime buckets recent timestamps', () => {
  assert.equal(relativeTime('2026-06-20T11:59:40Z', NOW), 'just now');
  assert.equal(relativeTime('2026-06-20T11:30:00Z', NOW), '30m ago');
  assert.equal(relativeTime('2026-06-20T09:00:00Z', NOW), '3h ago');
  assert.equal(relativeTime('2026-06-18T12:00:00Z', NOW), '2d ago');
});

test('relativeTime falls back to a date for old timestamps', () => {
  assert.equal(relativeTime('2026-01-01T12:00:00Z', NOW), '2026-01-01');
});

test('relativeTime returns empty for invalid input', () => {
  assert.equal(relativeTime('nonsense', NOW), '');
});

test('isoDate extracts the date portion', () => {
  assert.equal(isoDate('2026-06-20T12:34:56Z'), '2026-06-20');
  assert.equal(isoDate('bad'), '');
});

test('normalizeTag strips hashes and lowercases', () => {
  assert.equal(normalizeTag('  #AI '), 'ai');
});

test('parseTags dedupes and preserves order', () => {
  assert.deepEqual(parseTags('ai, #Notes  research ai'), ['ai', 'notes', 'research']);
  assert.deepEqual(parseTags('   '), []);
});
