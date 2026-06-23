import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseSnippet, toSnippetPayload } from '../src/core/model/snippet';

test('parseSnippet reads a complete payload', () => {
  const snippet = parseSnippet({
    id: 'abc',
    title: 'Hello',
    content: 'World',
    tags: ['a', 'b', 2],
    url: 'https://x.test',
    encrypted: true,
    createdAt: '2026-06-20T00:00:00Z',
    updatedAt: '2026-06-20T01:00:00Z',
  });
  assert.equal(snippet.id, 'abc');
  assert.equal(snippet.title, 'Hello');
  assert.deepEqual(snippet.tags, ['a', 'b']);
  assert.equal(snippet.url, 'https://x.test');
  assert.equal(snippet.encrypted, true);
});

test('parseSnippet tolerates missing optional fields', () => {
  const snippet = parseSnippet({ id: 'x' });
  assert.equal(snippet.title, '');
  assert.deepEqual(snippet.tags, []);
  assert.equal(snippet.url, undefined);
  assert.equal(snippet.encrypted, false);
});

test('parseSnippet throws without a valid id', () => {
  assert.throws(() => parseSnippet({}), TypeError);
  assert.throws(() => parseSnippet(null), TypeError);
});

test('parseSnippet handles the live backend snake_case shape', () => {
  const snippet = parseSnippet({
    id: 34,
    user_id: 2,
    title: 'Didsdfa',
    content: 'Adds adds',
    tags: [],
    source_url: 'https://src.test',
    encrypted: 1,
    created_at: '2026-06-22 09:26:26',
    updated_at: '2026-06-22 09:30:00',
    share_slug: null,
  });
  assert.equal(snippet.id, '34');
  assert.equal(snippet.title, 'Didsdfa');
  assert.equal(snippet.url, 'https://src.test');
  assert.equal(snippet.encrypted, true);
  // Backend timestamps lack a timezone; they are UTC and must be normalised to
  // an explicit ...Z form so relative times don't skew by the device offset.
  assert.equal(snippet.createdAt, '2026-06-22T09:26:26Z');
  assert.equal(snippet.updatedAt, '2026-06-22T09:30:00Z');
});

test('parseSnippet leaves timestamps that already carry a timezone', () => {
  const a = parseSnippet({ id: '1', created_at: '2026-06-22T09:26:26Z' });
  assert.equal(a.createdAt, '2026-06-22T09:26:26Z');
  const b = parseSnippet({ id: '2', created_at: '2026-06-22T17:26:26+08:00' });
  assert.equal(b.createdAt, '2026-06-22T17:26:26+08:00');
  // Two representations of the same instant must parse to the same time.
  assert.equal(
    Date.parse(parseSnippet({ id: '3', created_at: '2026-06-22 09:26:26' }).createdAt),
    Date.parse('2026-06-22T17:26:26+08:00'),
  );
});

test('parseSnippet parses tags delivered as a JSON or comma string', () => {
  assert.deepEqual(parseSnippet({ id: '1', tags: '["a","b"]' }).tags, ['a', 'b']);
  assert.deepEqual(parseSnippet({ id: '2', tags: 'a, b , c' }).tags, ['a', 'b', 'c']);
});

test('toSnippetPayload maps url to both url and source_url', () => {
  const body = toSnippetPayload({
    title: 'T',
    content: 'C',
    tags: ['x'],
    url: 'https://s.test',
  });
  assert.equal(body.title, 'T');
  assert.equal(body.url, 'https://s.test');
  assert.equal(body.source_url, 'https://s.test');
  assert.deepEqual(body.tags, ['x']);
});

test('toSnippetPayload omits absent fields (partial patch)', () => {
  const body = toSnippetPayload({ title: 'only-title' });
  assert.deepEqual(Object.keys(body), ['title']);
});
