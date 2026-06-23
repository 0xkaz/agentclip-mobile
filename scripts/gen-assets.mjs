// Generate the app icon / adaptive icon / splash / favicon from a single SVG
// mark (a scissors glyph on AgentClip indigo, matching the web dashboard).
//
// Usage:  npm i -D sharp  &&  node scripts/gen-assets.mjs
//
// Re-run after changing the brand color or glyph. Outputs to ./assets.

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

const INDIGO = '#4F46E5';

// Lucide "scissors" glyph (24x24 viewBox), drawn as a stroke.
function scissors(stroke) {
  return `
    <g fill="none" stroke="${stroke}" stroke-width="2"
       stroke-linecap="round" stroke-linejoin="round">
      <circle cx="6" cy="6" r="3"/>
      <path d="M8.12 8.12 12 12"/>
      <path d="M20 4 8.12 15.88"/>
      <circle cx="6" cy="18" r="3"/>
      <path d="M14.8 14.8 20 20"/>
    </g>`;
}

// Compose an SVG: optional background, a centered scissors glyph scaled to
// `glyph` fraction of the canvas.
function svg({ size, bg, stroke, glyph }) {
  const g = size * glyph;
  const offset = (size - g) / 2;
  const scale = g / 24;
  const background = bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : '';
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      ${background}
      <g transform="translate(${offset} ${offset}) scale(${scale})">${scissors(stroke)}</g>
    </svg>`);
}

async function write(name, opts) {
  await sharp(svg(opts)).png().toFile(join(ASSETS, name));
  console.log(`wrote assets/${name} (${opts.size}x${opts.size})`);
}

// App icon: full-bleed indigo, white glyph (the OS rounds the corners).
await write('icon.png', { size: 1024, bg: INDIGO, stroke: '#ffffff', glyph: 0.5 });
// Android adaptive foreground: transparent, white glyph in the safe zone.
await write('adaptive-icon.png', { size: 1024, bg: null, stroke: '#ffffff', glyph: 0.45 });
// Splash: white background, indigo glyph (resizeMode "contain").
await write('splash.png', { size: 1024, bg: '#ffffff', stroke: INDIGO, glyph: 0.4 });
// Web favicon.
await write('favicon.png', { size: 48, bg: INDIGO, stroke: '#ffffff', glyph: 0.55 });
