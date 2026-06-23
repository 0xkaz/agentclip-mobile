/**
 * Search request helpers.
 *
 * AgentClip supports two search modes: classic keyword search and semantic
 * (vector) search backed by the existing Vectorize endpoint. Both hit the same
 * `/api/snippets/search` route, differentiated by the `mode` query param.
 */

export type SearchMode = 'keyword' | 'semantic';

export const SEARCH_MODES: readonly SearchMode[] = ['keyword', 'semantic'];

export interface SearchParams {
  query: string;
  mode: SearchMode;
  limit?: number;
}

/** Normalize raw user input into a trimmed query string. */
export function normalizeQuery(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

/** A query is searchable once it has at least one non-whitespace character. */
export function isSearchable(input: string): boolean {
  return normalizeQuery(input).length > 0;
}

export function toggleMode(mode: SearchMode): SearchMode {
  return mode === 'keyword' ? 'semantic' : 'keyword';
}

/**
 * Build the `URLSearchParams`-compatible record for a search request. Returns a
 * plain object so it is trivial to assert in tests and to feed into the API
 * client's query-string builder.
 */
export function buildSearchQuery(params: SearchParams): Record<string, string> {
  const query: Record<string, string> = {
    q: normalizeQuery(params.query),
    mode: params.mode,
  };
  if (typeof params.limit === 'number' && params.limit > 0) {
    query.limit = String(Math.floor(params.limit));
  }
  return query;
}
