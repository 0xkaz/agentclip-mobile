import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HttpClient, buildUrl } from '../src/core/api/client';
import { ApiError } from '../src/core/api/errors';

interface Call {
  url: string;
  init: RequestInit;
}

function recordingFetch(responder: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    const call = { url: String(url), init };
    calls.push(call);
    return responder(call);
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

test('buildUrl joins paths and encodes query', () => {
  assert.equal(buildUrl('https://x.test/', '/api/snippets'), 'https://x.test/api/snippets');
  assert.equal(
    buildUrl('https://x.test', 'api/snippets', { q: 'a b', limit: 10, skip: undefined }),
    'https://x.test/api/snippets?q=a+b&limit=10',
  );
});

test('GET parses JSON and sends the auth header', async () => {
  const { fetchImpl, calls } = recordingFetch(
    () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
  );
  const client = new HttpClient({
    baseUrl: 'https://x.test',
    fetchImpl,
    getAuthHeader: () => 'Bearer tok',
  });
  const body = await client.get<{ ok: boolean }>('/ping');
  assert.deepEqual(body, { ok: true });
  assert.equal(calls.length, 1);
  assert.equal((calls[0]!.init.headers as Record<string, string>).Authorization, 'Bearer tok');
});

test('POST serializes the body and sets content-type', async () => {
  const { fetchImpl, calls } = recordingFetch(() => new Response('{}', { status: 201 }));
  const client = new HttpClient({ baseUrl: 'https://x.test', fetchImpl });
  await client.post('/things', { body: { name: 'a' } });
  const init = calls[0]!.init;
  assert.equal(init.method, 'POST');
  assert.equal(init.body, JSON.stringify({ name: 'a' }));
  assert.equal((init.headers as Record<string, string>)['Content-Type'], 'application/json');
});

test('204 responses resolve to undefined', async () => {
  const { fetchImpl } = recordingFetch(() => new Response(null, { status: 204 }));
  const client = new HttpClient({ baseUrl: 'https://x.test', fetchImpl });
  const result = await client.delete('/things/1');
  assert.equal(result, undefined);
});

test('non-2xx throws an ApiError carrying status and message', async () => {
  const { fetchImpl } = recordingFetch(
    () => new Response(JSON.stringify({ message: 'nope', code: 'bad' }), { status: 422 }),
  );
  const client = new HttpClient({ baseUrl: 'https://x.test', fetchImpl });
  await assert.rejects(client.get('/x'), (err) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.status, 422);
    assert.equal(err.code, 'bad');
    assert.equal(err.message, 'nope');
    return true;
  });
});

test('401 invokes onUnauthorized and flags isAuthError', async () => {
  let signedOut = false;
  const { fetchImpl } = recordingFetch(() => new Response('{}', { status: 401 }));
  const client = new HttpClient({
    baseUrl: 'https://x.test',
    fetchImpl,
    onUnauthorized: () => {
      signedOut = true;
    },
  });
  await assert.rejects(client.get('/me'), (err) => err instanceof ApiError && err.isAuthError);
  assert.equal(signedOut, true);
});

test('aborted requests become a timeout ApiError', async () => {
  const fetchImpl = (async () => {
    const error = new Error('aborted');
    error.name = 'AbortError';
    throw error;
  }) as unknown as typeof fetch;
  const client = new HttpClient({ baseUrl: 'https://x.test', fetchImpl, timeoutMs: 5 });
  await assert.rejects(client.get('/slow'), (err) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.code, 'timeout');
    assert.equal(err.isNetworkError, true);
    return true;
  });
});
