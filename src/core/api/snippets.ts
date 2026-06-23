/**
 * Typed AgentClip snippet API calls, built on top of {@link HttpClient}.
 */

import type { Snippet, SnippetInput, SnippetPatch } from '../model/snippet';
import { parseSnippet, toSnippetPayload } from '../model/snippet';
import type { SearchParams } from '../lib/search';
import { buildSearchQuery } from '../lib/search';
import type { HttpClient } from './client';

export const ENDPOINTS = {
  snippets: '/api/snippets',
  search: '/api/snippets/search',
  snippet: (id: string) => `/api/snippets/${encodeURIComponent(id)}`,
  decrypt: (id: string) => `/api/snippets/${encodeURIComponent(id)}/decrypt`,
} as const;

export interface ListParams {
  limit?: number;
  cursor?: string;
}

export interface SnippetPage {
  items: Snippet[];
  nextCursor?: string;
}

interface RawList {
  /** Documented contract key. */
  items?: unknown;
  /** Key used by the live AgentClip backend. */
  snippets?: unknown;
  nextCursor?: unknown;
}

function parseList(raw: RawList): SnippetPage {
  const rawItems = Array.isArray(raw.items)
    ? raw.items
    : Array.isArray(raw.snippets)
      ? raw.snippets
      : [];
  const page: SnippetPage = { items: rawItems.map(parseSnippet) };
  if (typeof raw.nextCursor === 'string' && raw.nextCursor.length > 0) {
    page.nextCursor = raw.nextCursor;
  }
  return page;
}

export class SnippetsApi {
  constructor(private readonly http: HttpClient) {}

  async list(params: ListParams = {}): Promise<SnippetPage> {
    const raw = await this.http.get<RawList>(ENDPOINTS.snippets, {
      query: { limit: params.limit, cursor: params.cursor },
    });
    return parseList(raw);
  }

  async search(params: SearchParams): Promise<SnippetPage> {
    const raw = await this.http.get<RawList>(ENDPOINTS.search, {
      query: buildSearchQuery(params),
    });
    return parseList(raw);
  }

  async get(id: string): Promise<Snippet> {
    const raw = await this.http.get<unknown>(ENDPOINTS.snippet(id));
    return parseSnippet(raw);
  }

  async create(input: SnippetInput): Promise<Snippet> {
    const raw = await this.http.post<unknown>(ENDPOINTS.snippets, {
      body: toSnippetPayload(input),
    });
    return parseSnippet(raw);
  }

  async update(id: string, patch: SnippetPatch): Promise<Snippet> {
    const raw = await this.http.patch<unknown>(ENDPOINTS.snippet(id), {
      body: toSnippetPayload(patch),
    });
    return parseSnippet(raw);
  }

  async remove(id: string): Promise<void> {
    await this.http.delete<void>(ENDPOINTS.snippet(id));
  }

  /** Fetch the decrypted body of an encrypted clip on demand. */
  async decrypt(id: string): Promise<string> {
    const raw = await this.http.post<{ content?: unknown }>(ENDPOINTS.decrypt(id), {});
    return typeof raw.content === 'string' ? raw.content : '';
  }
}
