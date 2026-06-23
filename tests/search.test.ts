import { test } from 'node:test';
import assert from 'node:assert/strict';

import { normalizeQuery, isSearchable, toggleMode, buildSearchQuery } from '../src/core/lib/search';

test('normalizeQuery collapses whitespace', () => {
  assert.equal(normalizeQuery('  foo   bar '), 'foo bar');
});

test('isSearchable requires non-whitespace content', () => {
  assert.equal(isSearchable('   '), false);
  assert.equal(isSearchable(' x '), true);
});

test('toggleMode flips between keyword and semantic', () => {
  assert.equal(toggleMode('keyword'), 'semantic');
  assert.equal(toggleMode('semantic'), 'keyword');
});

test('buildSearchQuery includes mode and optional limit', () => {
  assert.deepEqual(buildSearchQuery({ query: ' hi  there ', mode: 'semantic' }), {
    q: 'hi there',
    mode: 'semantic',
  });
  assert.deepEqual(buildSearchQuery({ query: 'x', mode: 'keyword', limit: 25 }), {
    q: 'x',
    mode: 'keyword',
    limit: '25',
  });
});
