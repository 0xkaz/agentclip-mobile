/**
 * Map an OS share payload to clip form fields.
 *
 * Sharing a web link often mixes the URL and surrounding text into the same
 * field (e.g. `"coworking desk https://x.com"` or a `"Link: <url> included"`
 * subject). A naive 1:1 mapping then leaks the URL into the Title/Content or the
 * text into the Source URL. Instead we *extract* the URL out of each field and
 * route the leftover text to Content, keeping the Source URL clean.
 */

import { isLikelyUrl } from './validate';

export interface SharedContent {
  webUrl?: string | null;
  text?: string | null;
  metaTitle?: string | null;
}

export interface ClipPrefill {
  title?: string;
  content?: string;
  url?: string;
}

const URL_RE = /https?:\/\/[^\s]+/i;

function clean(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

/** Pull the first URL out of a string, returning it plus the leftover text. */
function extractUrl(value: string | undefined): { url?: string; rest?: string } {
  if (!value) return {};
  const match = value.match(URL_RE);
  if (!match) return { rest: value };
  const url = match[0]
    // Drop Chrome's "copy link to highlight" text-fragment directive.
    .replace(/#:~:text=.*$/i, '')
    // Trim trailing punctuation that commonly clings to a shared URL.
    .replace(/[.,)\]]+$/, '');
  const rest = clean(value.replace(match[0], ' ').replace(/\s+/g, ' '));
  return { url, rest };
}

export function mapSharedContentToClip(shared: SharedContent): ClipPrefill {
  const fromWeb = extractUrl(clean(shared.webUrl));
  const fromText = extractUrl(clean(shared.text));
  const metaTitle = clean(shared.metaTitle);

  // Source URL: the dedicated webUrl wins, else a URL found in the text.
  const url = fromWeb.url ?? fromText.url;

  // Content: the first non-URL leftover, preferring the free-form text field.
  const content = [fromText.rest, fromWeb.rest].find((v) => v !== undefined && !isLikelyUrl(v));

  // Title: a real page title only — never one that contains a URL, and never a
  // duplicate of the content.
  const title =
    metaTitle && !URL_RE.test(metaTitle) && metaTitle !== content ? metaTitle : undefined;

  const result: ClipPrefill = {};
  if (title) result.title = title;
  if (content) result.content = content;
  if (url) result.url = url;
  return result;
}
