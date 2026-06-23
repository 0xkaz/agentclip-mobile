import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildGoogleAuthUrl,
  parseAuthCallback,
  verifyState,
  DEFAULT_REDIRECT_URI,
} from '../src/core/auth/oauth';

test('buildGoogleAuthUrl includes the required params', () => {
  const url = new URL(buildGoogleAuthUrl({ clientId: 'cid', state: 'xyz', codeChallenge: 'chal' }));
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(url.searchParams.get('client_id'), 'cid');
  assert.equal(url.searchParams.get('redirect_uri'), DEFAULT_REDIRECT_URI);
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('state'), 'xyz');
  assert.equal(url.searchParams.get('code_challenge'), 'chal');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
});

test('buildGoogleAuthUrl requires a client id', () => {
  assert.throws(() => buildGoogleAuthUrl({ clientId: '', state: 's' }));
});

test('parseAuthCallback extracts code and state from a custom scheme', () => {
  const cb = parseAuthCallback('com.agentclip://auth?code=ABC&state=S1');
  assert.equal(cb.code, 'ABC');
  assert.equal(cb.state, 'S1');
  assert.equal(cb.error, undefined);
});

test('parseAuthCallback surfaces provider errors', () => {
  const cb = parseAuthCallback('com.agentclip://auth?error=access_denied');
  assert.equal(cb.error, 'access_denied');
  assert.equal(cb.code, undefined);
});

test('parseAuthCallback reports invalid callbacks', () => {
  assert.equal(parseAuthCallback('garbage-no-query').error, 'invalid_callback');
});

test('verifyState compares the round-tripped state', () => {
  assert.equal(verifyState('abc', 'abc'), true);
  assert.equal(verifyState('abc', 'def'), false);
  assert.equal(verifyState('abc', undefined), false);
});
