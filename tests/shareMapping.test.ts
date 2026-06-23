import { test } from 'node:test';
import assert from 'node:assert/strict';

import { mapSharedContentToClip } from '../src/core/lib/shareMapping';

test('a shared link with a page title fills url + title, not content', () => {
  const out = mapSharedContentToClip({
    webUrl: 'https://example.com/post',
    text: 'https://example.com/post',
    metaTitle: 'Great Post',
  });
  assert.equal(out.url, 'https://example.com/post');
  assert.equal(out.title, 'Great Post');
  assert.equal(out.content, undefined); // the URL must not leak into content
});

test('selected text plus a link fills content + url separately', () => {
  const out = mapSharedContentToClip({
    webUrl: 'https://example.com',
    text: 'an interesting paragraph',
    metaTitle: 'Example',
  });
  assert.equal(out.url, 'https://example.com');
  assert.equal(out.content, 'an interesting paragraph');
  assert.equal(out.title, 'Example');
});

test('a URL-like title is never used as the title', () => {
  const out = mapSharedContentToClip({
    webUrl: 'https://example.com',
    text: 'body text',
    metaTitle: 'https://example.com',
  });
  assert.equal(out.title, undefined); // URL must not become the title
  assert.equal(out.url, 'https://example.com');
  assert.equal(out.content, 'body text');
});

test('plain text with no link fills only content', () => {
  const out = mapSharedContentToClip({ text: 'just a note' });
  assert.deepEqual(out, { content: 'just a note' });
});

test('a URL in the text field (no webUrl) is routed to url', () => {
  const out = mapSharedContentToClip({ text: 'https://only-in-text.test/x' });
  assert.deepEqual(out, { url: 'https://only-in-text.test/x' });
});

test('a title identical to the content is dropped to avoid duplication', () => {
  const out = mapSharedContentToClip({ text: 'same', metaTitle: 'same' });
  assert.equal(out.content, 'same');
  assert.equal(out.title, undefined);
});

test('a URL embedded in the text is split into url + content', () => {
  const out = mapSharedContentToClip({
    text: 'coworking dedicated desk https://www.sandboxco.space/',
  });
  assert.equal(out.url, 'https://www.sandboxco.space/');
  assert.equal(out.content, 'coworking dedicated desk'); // text must not stay in the URL
});

test('a "Link: <url> included" subject never leaks the URL into the title', () => {
  const out = mapSharedContentToClip({
    webUrl: 'https://www.sandboxco.space/',
    text: 'coworking dedicated desk',
    metaTitle: 'リンク: https://www.sandboxco.space/ を含む',
  });
  assert.equal(out.url, 'https://www.sandboxco.space/');
  assert.equal(out.content, 'coworking dedicated desk');
  assert.equal(out.title, undefined);
});

test('trailing punctuation is trimmed off an extracted URL', () => {
  const out = mapSharedContentToClip({ text: 'see https://x.test/page).' });
  assert.equal(out.url, 'https://x.test/page');
  assert.equal(out.content, 'see');
});

test("Chrome's #:~:text= highlight fragment is stripped from the URL", () => {
  const out = mapSharedContentToClip({
    webUrl: 'https://www.sandboxco.space/coworking-dedicated-desk#:~:text=day.%20On%20top',
    text: '"day. On top of this, being in a shared coworking space"\n https://www.sandboxco.space/coworking-dedicated-desk#:~:text=day.%20On%20top',
    metaTitle: 'リンク: https://www.sandboxco.space/ を含む',
  });
  assert.equal(out.url, 'https://www.sandboxco.space/coworking-dedicated-desk');
  assert.equal(out.content, '"day. On top of this, being in a shared coworking space"');
  assert.equal(out.title, undefined);
});
