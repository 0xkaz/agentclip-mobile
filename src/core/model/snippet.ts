/**
 * Domain model for an AgentClip snippet (a "clip").
 *
 * These types mirror the AgentClip REST API payloads. They live in the
 * framework-agnostic `core` layer so they can be unit-tested and reused by both
 * the React Native UI and any non-UI tooling.
 */

export interface Snippet {
  id: string;
  title: string;
  /** Markdown / plain-text body. For encrypted clips this is the masked value. */
  content: string;
  tags: string[];
  /** Optional source URL captured from the share sheet. */
  url?: string;
  /** Whether the clip is stored encrypted server-side. */
  encrypted: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Fields a client may send when creating a snippet. */
export interface SnippetInput {
  title: string;
  content: string;
  tags: string[];
  url?: string;
  encrypted?: boolean;
}

/** Partial update payload. */
export type SnippetPatch = Partial<SnippetInput>;

/**
 * Normalise an API timestamp to an unambiguous ISO-8601 string.
 *
 * The live backend emits `"2026-06-22 09:26:26"` — a UTC instant with no
 * timezone designator. `Date.parse` treats such a value as *local* time, which
 * skews relative times by the device's UTC offset. We rewrite it to explicit
 * UTC (`...Z`) while leaving values that already carry a timezone untouched.
 */
function normalizeTimestamp(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return '';
  }
  const s = value.trim();
  // Already has an explicit timezone (Z or ±hh[:]mm).
  if (/[zZ]$/.test(s) || /[+-]\d{2}:?\d{2}$/.test(s)) {
    return s;
  }
  const isoish = s.replace(' ', 'T');
  // "YYYY-MM-DDTHH:mm[:ss]" with no timezone → assume UTC.
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(isoish)) {
    return `${isoish}Z`;
  }
  return s;
}

/** Return the first argument that is a non-empty string, else undefined. */
function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

/**
 * Tags may arrive as an array, or — depending on the backend — as a
 * JSON-encoded or comma-separated string. Normalise to a string array.
 */
function parseTags(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((t): t is string => typeof t === 'string');
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      try {
        const arr: unknown = JSON.parse(trimmed);
        if (Array.isArray(arr)) {
          return arr.filter((t): t is string => typeof t === 'string');
        }
      } catch {
        // fall through to comma split
      }
    }
    return trimmed
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
  }
  return [];
}

/**
 * Parse a raw API object into a {@link Snippet}, tolerating both the camelCase
 * contract and the snake_case shape returned by the live AgentClip backend
 * (`source_url`, `created_at`, numeric `id`/`encrypted`). Throws if the required
 * `id` is absent so callers fail loudly rather than rendering `undefined`.
 */
export function parseSnippet(raw: unknown): Snippet {
  if (typeof raw !== 'object' || raw === null) {
    throw new TypeError('Snippet payload must be an object');
  }
  const obj = raw as Record<string, unknown>;
  const rawId = obj.id;
  const id =
    typeof rawId === 'string' && rawId.length > 0
      ? rawId
      : typeof rawId === 'number' && Number.isFinite(rawId)
        ? String(rawId)
        : '';
  if (id.length === 0) {
    throw new TypeError('Snippet is missing an "id"');
  }
  return {
    id,
    title: typeof obj.title === 'string' ? obj.title : '',
    content: typeof obj.content === 'string' ? obj.content : '',
    tags: parseTags(obj.tags),
    url: firstString(obj.url, obj.source_url),
    encrypted: obj.encrypted === true || obj.encrypted === 1,
    createdAt: normalizeTimestamp(firstString(obj.createdAt, obj.created_at)),
    updatedAt: normalizeTimestamp(firstString(obj.updatedAt, obj.updated_at)),
  };
}

/**
 * Serialise a client-side input into the body the live backend expects.
 * The app models the source link as `url`; the backend column is `source_url`.
 * Both keys are sent so the payload also satisfies the documented contract.
 */
export function toSnippetPayload(input: SnippetInput | SnippetPatch): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if ('title' in input && input.title !== undefined) body.title = input.title;
  if ('content' in input && input.content !== undefined) body.content = input.content;
  if ('tags' in input && input.tags !== undefined) body.tags = input.tags;
  if ('encrypted' in input && input.encrypted !== undefined) body.encrypted = input.encrypted;
  if ('url' in input && input.url !== undefined) {
    body.url = input.url;
    body.source_url = input.url;
  }
  return body;
}
