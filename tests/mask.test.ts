import { test } from 'node:test';
import assert from 'node:assert/strict';

import { maskContent, displayContent, previewLine } from '../src/core/lib/mask';

test('maskContent hides words but preserves whitespace', () => {
  const masked = maskContent('hello world');
  assert.equal(masked, '••••• •••••');
  assert.match(maskContent('a\nb'), /\n/);
});

test('maskContent caps very long runs', () => {
  const masked = maskContent('x'.repeat(100), 10);
  assert.equal(masked.length, 10);
});

test('displayContent reveals only when allowed', () => {
  const args = { content: 'secret', encrypted: true };
  assert.equal(displayContent({ ...args, revealed: false }), '••••••');
  assert.equal(displayContent({ ...args, revealed: true }), 'secret');
  assert.equal(displayContent({ content: 'plain', encrypted: false, revealed: false }), 'plain');
});

test('previewLine collapses whitespace and truncates', () => {
  assert.equal(previewLine('  a   b\nc '), 'a b c');
  const long = previewLine('word '.repeat(50), 20);
  assert.ok(long.length <= 20);
  assert.ok(long.endsWith('…'));
});
