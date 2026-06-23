import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HttpClient } from '../src/core/api/client';
import { SnippetsApi, ENDPOINTS } from '../src/core/api/snippets';

interface Call {
  url: string;
  init: RequestInit;
}

function clientReturning(payload: unknown, status = 200) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    const body = status === 204 ? null : JSON.stringify(payload);
    return new Response(body, { status });
  }) as unknown as typeof fetch;
  const client = new HttpClient({ baseUrl: 'https://x.test', fetchImpl });
  return { api: new SnippetsApi(client), calls };
}

test('list parses items and nextCursor', async () => {
  const { api, calls } = clientReturning({
    items: [{ id: '1', title: 'A' }],
    nextCursor: 'c2',
  });
  const page = await api.list({ limit: 20 });
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0]!.id, '1');
  assert.equal(page.nextCursor, 'c2');
  assert.match(calls[0]!.url, /\/api\/snippets\?limit=20/);
});

test('search hits the search endpoint with mode', async () => {
  const { api, calls } = clientReturning({ items: [] });
  await api.search({ query: 'machine learning', mode: 'semantic' });
  assert.match(calls[0]!.url, /\/api\/snippets\/search\?/);
  assert.match(calls[0]!.url, /mode=semantic/);
  assert.match(calls[0]!.url, /q=machine\+learning/);
});

test('create posts the input and returns a parsed snippet', async () => {
  const { api, calls } = clientReturning({ id: 'new', title: 'T' }, 201);
  const snippet = await api.create({ title: 'T', content: 'body', tags: ['x'] });
  assert.equal(snippet.id, 'new');
  assert.equal(calls[0]!.init.method, 'POST');
  assert.equal(calls[0]!.url, `https://x.test${ENDPOINTS.snippets}`);
});

test('remove issues a DELETE to the item endpoint', async () => {
  const { api, calls } = clientReturning(null, 204);
  await api.remove('abc');
  assert.equal(calls[0]!.init.method, 'DELETE');
  assert.equal(calls[0]!.url, `https://x.test${ENDPOINTS.snippet('abc')}`);
});

test('decrypt returns the decrypted content string', async () => {
  const { api } = clientReturning({ content: 'plaintext' });
  assert.equal(await api.decrypt('abc'), 'plaintext');
});
