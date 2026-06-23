/**
 * Validation for snippet create/edit input. Pure and UI-agnostic: the form
 * layer renders the returned messages.
 */

import type { SnippetInput } from '../model/snippet';
import { parseTags } from './format';

export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_LENGTH = 100_000;
export const MAX_TAGS = 20;

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export interface SnippetFormValues {
  title: string;
  content: string;
  tagsInput: string;
  url?: string;
  encrypted?: boolean;
}

export function validateSnippetForm(values: SnippetFormValues): ValidationResult {
  const errors: Record<string, string> = {};

  const title = values.title.trim();
  const content = values.content;

  if (title.length === 0 && content.trim().length === 0) {
    errors.content = 'Add a title or some content before saving.';
  }
  if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    errors.content = `Content is too long (max ${MAX_CONTENT_LENGTH} characters).`;
  }
  if (values.url && values.url.trim().length > 0 && !isLikelyUrl(values.url.trim())) {
    errors.url = 'Enter a valid http(s) URL.';
  }
  if (parseTags(values.tagsInput).length > MAX_TAGS) {
    errors.tags = `Use at most ${MAX_TAGS} tags.`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Convert validated form values into the API input payload. */
export function toSnippetInput(values: SnippetFormValues): SnippetInput {
  const url = values.url?.trim();
  return {
    title: values.title.trim(),
    content: values.content,
    tags: parseTags(values.tagsInput),
    ...(url && url.length > 0 ? { url } : {}),
    encrypted: values.encrypted === true,
  };
}

export function isLikelyUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
