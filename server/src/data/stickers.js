// Sticker catalog, built once at startup from the folders in src/images.
//
// Each pack is a folder named pack<number> (pack1, pack2, ...) holding files named
// sticker<number>.<jpg|jpeg|png|webp|gif>. Packs are shown as "Sticker pack 1",
// "Sticker pack 2", ... in folder order. Empty packs are skipped.
// To add stickers or a pack, add the files and restart the server.

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STICKERS_DIR = fileURLToPath(new URL('../images/', import.meta.url));

/** URL path the image files are served under (see index.js). */
export const STICKERS_ROUTE = '/stickers';

const PACK_PATTERN = /^pack(\d+)$/i;
const FILE_PATTERN = /^sticker(\d+)\.(jpe?g|png|webp|gif)$/i;

/** Entries of `dir` whose names match `pattern`, sorted by the number in their name. */
function listNumbered(dir, pattern, wantDirectory) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() === wantDirectory)
    .map((entry) => ({ name: entry.name, match: pattern.exec(entry.name) }))
    .filter(({ match }) => match)
    .map(({ name, match }) => ({ name, number: Number(match[1]) }))
    .sort((a, b) => a.number - b.number);
}

/**
 * How a sticker fills its square: JPEG photos are cropped to fill it ("cover");
 * real stickers (PNG, WebP, GIF, often transparent or not square) are shown whole ("contain").
 */
function fitFor(fileName) {
  return /\.jpe?g$/i.test(fileName) ? 'cover' : 'contain';
}

/**
 * [{ id: 'pack1', name: 'Sticker pack 1',
 *    stickers: [{ id: 'pack1-sticker1', path: '/stickers/pack1/sticker1.jpg', fit: 'cover' }, ...] }, ...]
 */
export const STICKER_PACKS = listNumbered(STICKERS_DIR, PACK_PATTERN, true)
  .map((pack) => ({
    id: `pack${pack.number}`,
    name: `Sticker pack ${pack.number}`,
    stickers: listNumbered(join(STICKERS_DIR, pack.name), FILE_PATTERN, false).map((file) => ({
      id: `pack${pack.number}-sticker${file.number}`,
      path: `${STICKERS_ROUTE}/${pack.name}/${file.name}`,
      fit: fitFor(file.name),
    })),
  }))
  .filter((pack) => pack.stickers.length > 0);

const stickersById = new Map(
  STICKER_PACKS.flatMap((pack) => pack.stickers).map((sticker) => [sticker.id, sticker]),
);

export const STICKER_COUNT = stickersById.size;

/** The sticker with this id, or null. Only stickers from the catalog can be sent. */
export function getSticker(id) {
  return (typeof id === 'string' && stickersById.get(id)) || null;
}
