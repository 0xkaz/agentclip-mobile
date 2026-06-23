/**
 * Masking helpers for encrypted clips.
 *
 * Encrypted clips are shown masked by default; the user can toggle to reveal
 * the decrypted content. The masking itself is purely presentational — the
 * server is responsible for actual encryption/decryption.
 */

const MASK_CHAR = '•';

/**
 * Replace the visible characters of `content` with a mask, preserving
 * whitespace and line breaks so the shape of the text is hinted at without
 * leaking the content. Long runs are capped so a huge clip doesn't render a
 * wall of dots.
 */
export function maskContent(content: string, maxRun = 24): string {
  return content.replace(/[^\s]+/g, (token) => {
    const length = Math.min(token.length, maxRun);
    return MASK_CHAR.repeat(length);
  });
}

/**
 * Decide what body text to display for a clip given its encrypted flag and
 * whether the user has chosen to reveal it.
 */
export function displayContent(params: {
  content: string;
  encrypted: boolean;
  revealed: boolean;
}): string {
  const { content, encrypted, revealed } = params;
  if (!encrypted || revealed) {
    return content;
  }
  return maskContent(content);
}

/** Short single-line preview suitable for list rows. */
export function previewLine(content: string, maxChars = 80): string {
  const collapsed = content.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= maxChars) {
    return collapsed;
  }
  return `${collapsed.slice(0, maxChars - 1).trimEnd()}…`;
}
