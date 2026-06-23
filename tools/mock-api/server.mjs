#!/usr/bin/env node
/**
 * Zero-dependency mock of the AgentClip REST API for local development.
 *
 * Lets you exercise the full app (login, list, search, create, edit, delete,
 * decrypt) without a real backend. Permissive CORS is enabled so it works from
 * the web build too.
 *
 *   node tools/mock-api/server.mjs            # listens on http://localhost:8788
 *   PORT=9000 node tools/mock-api/server.mjs
 *
 * Then in the app: Settings → Override base URL → http://localhost:8788
 * (any non-empty API token is accepted).
 */

import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const PORT = Number(process.env.PORT) || 8788;

/** @type {Map<string, any>} */
const store = new Map();

function seed() {
  const now = new Date().toISOString();
  const samples = [
    {
      title: 'Welcome to AgentClip',
      content: 'This is a **mock** clip. Edit or delete me.',
      tags: ['welcome'],
    },
    {
      title: 'Semantic search demo',
      content: 'Try the Search tab in semantic mode.',
      tags: ['demo', 'search'],
    },
    {
      title: 'Encrypted note',
      content: 'Pretend this is sensitive.',
      tags: ['secret'],
      encrypted: true,
    },
  ];
  for (const s of samples) {
    const id = randomUUID();
    store.set(id, { id, url: undefined, encrypted: false, ...s, createdAt: now, updatedAt: now });
  }
}
seed();

function send(res, status, body) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization,Content-Type',
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function maskView(snippet) {
  // The API hides encrypted bodies until /decrypt is called.
  if (snippet.encrypted) {
    return { ...snippet, content: '' };
  }
  return snippet;
}

const server = createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, `http://localhost:${PORT}`);
  const method = req.method ?? 'GET';

  if (method === 'OPTIONS') {
    return send(res, 204);
  }

  // Auth endpoints
  if (pathname === '/api/auth/google' && method === 'POST') {
    return send(res, 200, {
      accessToken: `mock-${randomUUID()}`,
      tokenType: 'Bearer',
      expiresIn: 3600,
    });
  }
  if (pathname === '/api/auth/verify' && method === 'GET') {
    return send(res, 200, { ok: true });
  }

  // Collection
  if (pathname === '/api/snippets' && method === 'GET') {
    const items = [...store.values()]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(maskView);
    return send(res, 200, { items });
  }
  if (pathname === '/api/snippets' && method === 'POST') {
    const body = await readBody(req);
    const now = new Date().toISOString();
    const id = randomUUID();
    const snippet = {
      id,
      title: body.title ?? '',
      content: body.content ?? '',
      tags: Array.isArray(body.tags) ? body.tags : [],
      url: body.url,
      encrypted: body.encrypted === true,
      createdAt: now,
      updatedAt: now,
    };
    store.set(id, snippet);
    return send(res, 201, maskView(snippet));
  }

  // Search
  if (pathname === '/api/snippets/search' && method === 'GET') {
    const q = (searchParams.get('q') ?? '').toLowerCase();
    const items = [...store.values()]
      .filter((s) => `${s.title} ${s.content} ${s.tags.join(' ')}`.toLowerCase().includes(q))
      .map(maskView);
    return send(res, 200, { items });
  }

  // Item: /api/snippets/:id  (+ /decrypt)
  const itemMatch = pathname.match(/^\/api\/snippets\/([^/]+)(\/decrypt)?$/);
  if (itemMatch) {
    const id = decodeURIComponent(itemMatch[1]);
    const isDecrypt = Boolean(itemMatch[2]);
    const snippet = store.get(id);
    if (!snippet) {
      return send(res, 404, { message: 'Snippet not found', code: 'not_found' });
    }
    if (isDecrypt && method === 'POST') {
      return send(res, 200, { content: snippet.content });
    }
    if (method === 'GET') {
      return send(res, 200, maskView(snippet));
    }
    if (method === 'PATCH') {
      const body = await readBody(req);
      const updated = { ...snippet, ...body, id, updatedAt: new Date().toISOString() };
      store.set(id, updated);
      return send(res, 200, maskView(updated));
    }
    if (method === 'DELETE') {
      store.delete(id);
      return send(res, 204);
    }
  }

  return send(res, 404, { message: `No route for ${method} ${pathname}`, code: 'not_found' });
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`AgentClip mock API listening on http://localhost:${PORT}`);
  // eslint-disable-next-line no-console
  console.log('In the app: Settings → Override base URL → that URL (any token works).');
});
