// Sticker catalog, built once at startup from the image files in src/images.
// To add a sticker, drop a file named sticker<number>.<jpg|jpeg|png|webp|gif> there and restart.

import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const STICKERS_DIR = fileURLToPath(new URL('../images/', import.meta.url));

/** URL path the image files are served under (see index.js). */
export const STICKERS_ROUTE = '/stickers';

const FILE_PATTERN = /^sticker(\d+)\.(jpe?g|png|webp|gif)$/i;

/** [{ id: 'sticker1', path: '/stickers/sticker1.jpg' }, ...] in numeric order. */
export const STICKERS = readdirSync(STICKERS_DIR)
  .map((file) => ({ file, match: FILE_PATTERN.exec(file) }))
  .filter(({ match }) => match)
  .sort((a, b) => Number(a.match[1]) - Number(b.match[1]))
  .map(({ file, match }) => ({ id: `sticker${match[1]}`, path: `${STICKERS_ROUTE}/${file}` }));

const stickersById = new Map(STICKERS.map((sticker) => [sticker.id, sticker]));

/** The sticker with this id, or null. Only stickers from the catalog can be sent. */
export function getSticker(id) {
  return (typeof id === 'string' && stickersById.get(id)) || null;
}
