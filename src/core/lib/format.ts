/**
 * Presentation formatting helpers (dates, tags). Pure functions so they can be
 * tested without a running app and without locale surprises.
 */

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/**
 * Human-friendly relative time, e.g. "just now", "5m ago", "3d ago". Falls back
 * to an ISO date for anything older than ~4 weeks. `now` is injectable for
 * deterministic tests.
 */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) {
    return '';
  }
  const diff = now - then;
  if (diff < 0) {
    return 'just now';
  }
  if (diff < MINUTE) {
    return 'just now';
  }
  if (diff < HOUR) {
    return `${Math.floor(diff / MINUTE)}m ago`;
  }
  if (diff < DAY) {
    return `${Math.floor(diff / HOUR)}h ago`;
  }
  if (diff < WEEK * 4) {
    return `${Math.floor(diff / DAY)}d ago`;
  }
  return isoDate(iso);
}

/** YYYY-MM-DD portion of an ISO timestamp, or '' if unparseable. */
export function isoDate(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    return '';
  }
  return new Date(ms).toISOString().slice(0, 10);
}

/** Normalize a tag: trim, lowercase, strip a leading '#'. */
export function normalizeTag(tag: string): string {
  return tag.trim().replace(/^#+/, '').toLowerCase();
}

/**
 * Parse a free-form tag input ("ai, #notes  research") into a de-duplicated,
 * order-preserving list of normalized tags.
 */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const piece of input.split(/[,\s]+/)) {
    const tag = normalizeTag(piece);
    if (tag.length > 0 && !seen.has(tag)) {
      seen.add(tag);
      result.push(tag);
    }
  }
  return result;
}
