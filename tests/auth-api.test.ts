import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HttpClient } from '../src/core/api/client';
import { ApiError } from '../src/core/api/errors';
import { AuthApi, _toStoredTokenForTest as toStoredToken } from '../src/core/api/auth';

const NOW = 1_000_000;

test('toStoredToken accepts accessToken or token field', () => {
  assert.equal(toStoredToken({ accessToken: 'abc' }).accessToken, 'abc');
  assert.equal(toStoredToken({ token: 'xyz' }).accessToken, 'xyz');
});

test('toStoredToken computes expiry from expiresIn', () => {
  const token = toStoredToken({ token: 'abc', expiresIn: 120 }, NOW);
  assert.equal(token.expiresAt, NOW + 120_000);
});

test('toStoredToken throws when no token present', () => {
  assert.throws(() => toStoredToken({}));
});

test('exchangeGoogleCode posts the code and parses the token', async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify({ accessToken: 'tok-123', expiresIn: 60 }), { status: 200 });
  }) as unknown as typeof fetch;
  const api = new AuthApi(new HttpClient({ baseUrl: 'https://x.test', fetchImpl }));

  const token = await api.exchangeGoogleCode({ code: 'C', redirectUri: 'com.agentclip://auth' });
  assert.equal(token.accessToken, 'tok-123');
  assert.match(calls[0]!.url, /\/api\/auth\/google$/);
  assert.equal(calls[0]!.init.method, 'POST');
});

test('signInWithGoogleIdToken posts the id token to the native endpoint', async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify({ token: 'ac_live_xyz', tokenType: 'Bearer' }), {
      status: 201,
    });
  }) as unknown as typeof fetch;
  const api = new AuthApi(new HttpClient({ baseUrl: 'https://x.test', fetchImpl }));

  const token = await api.signInWithGoogleIdToken('google-id-token');
  assert.equal(token.accessToken, 'ac_live_xyz');
  assert.match(calls[0]!.url, /\/auth\/google\/native$/);
  assert.equal(calls[0]!.init.method, 'POST');
  assert.match(String(calls[0]!.init.body), /google-id-token/);
});

test('verifyToken sends the pasted token as a one-off Bearer override', async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify({ snippets: [] }), { status: 200 });
  }) as unknown as typeof fetch;
  const api = new AuthApi(
    new HttpClient({ baseUrl: 'https://x.test', fetchImpl, getAuthHeader: () => 'Bearer stored' }),
  );

  const token = await api.verifyToken('pasted-token-123456');
  assert.equal(token.accessToken, 'pasted-token-123456');
  assert.match(calls[0]!.url, /\/api\/snippets/);
  const headers = calls[0]!.init.headers as Record<string, string>;
  assert.equal(headers.Authorization, 'Bearer pasted-token-123456'); // overrides stored auth
});

test('verifyToken throws an auth error when the token is rejected', async () => {
  const fetchImpl = (async () =>
    new Response(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
    })) as unknown as typeof fetch;
  const api = new AuthApi(new HttpClient({ baseUrl: 'https://x.test', fetchImpl }));
  await assert.rejects(
    () => api.verifyToken('bad-token-1234567'),
    (err: unknown) => err instanceof ApiError && err.isAuthError,
  );
});

test('deleteAccount issues DELETE /api/me', async () => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return new Response(null, { status: 204 });
  }) as unknown as typeof fetch;
  const api = new AuthApi(new HttpClient({ baseUrl: 'https://x.test', fetchImpl }));

  await api.deleteAccount();
  assert.match(calls[0]!.url, /\/api\/me$/);
  assert.equal(calls[0]!.init.method, 'DELETE');
});
