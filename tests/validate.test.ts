import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  validateSnippetForm,
  toSnippetInput,
  isLikelyUrl,
  MAX_TITLE_LENGTH,
} from '../src/core/lib/validate';

test('validateSnippetForm rejects fully empty input', () => {
  const result = validateSnippetForm({ title: '   ', content: '  ', tagsInput: '' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.content);
});

test('validateSnippetForm accepts content-only clips', () => {
  const result = validateSnippetForm({ title: '', content: 'a note', tagsInput: 'x' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('validateSnippetForm flags an over-long title and bad url', () => {
  const result = validateSnippetForm({
    title: 'a'.repeat(MAX_TITLE_LENGTH + 1),
    content: 'body',
    tagsInput: '',
    url: 'ftp://nope',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.url);
});

test('toSnippetInput trims and parses tags', () => {
  const input = toSnippetInput({
    title: '  Title  ',
    content: 'body',
    tagsInput: '#a, b',
    url: '  https://x.test  ',
    encrypted: true,
  });
  assert.equal(input.title, 'Title');
  assert.deepEqual(input.tags, ['a', 'b']);
  assert.equal(input.url, 'https://x.test');
  assert.equal(input.encrypted, true);
});

test('toSnippetInput omits an empty url', () => {
  const input = toSnippetInput({ title: 't', content: '', tagsInput: '', url: '   ' });
  assert.equal('url' in input, false);
});

test('isLikelyUrl only accepts http(s)', () => {
  assert.equal(isLikelyUrl('https://x.test'), true);
  assert.equal(isLikelyUrl('http://x.test'), true);
  assert.equal(isLikelyUrl('ftp://x.test'), false);
  assert.equal(isLikelyUrl('not a url'), false);
});
