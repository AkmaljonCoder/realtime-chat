// Music catalog, built once at startup from the audio files in src/music.
//
// File names become track titles: "Artist - Title.mp3" is split into artist and title;
// a name without " - " is used as the title alone. Tracks are sorted by name.
// To add music, add the files and restart the server.

import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const MUSIC_DIR = fileURLToPath(new URL('../music/', import.meta.url));

/** URL path the audio files are served under (see index.js). */
export const MUSIC_ROUTE = '/music';

const FILE_PATTERN = /^(.+)\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i;

function readTrackFiles() {
  try {
    return readdirSync(MUSIC_DIR, { withFileTypes: true }).filter((entry) => entry.isFile());
  } catch {
    // No music folder: the app simply has no tracks.
    return [];
  }
}

/** "Artist - Title" → { artist, title }; anything else → { artist: '', title: name }. */
function parseName(baseName) {
  const separator = baseName.indexOf(' - ');
  if (separator <= 0) return { artist: '', title: baseName.trim() };
  return {
    artist: baseName.slice(0, separator).trim(),
    title: baseName.slice(separator + 3).trim(),
  };
}

/**
 * [{ id: 'track1', title: 'Smalltown Boy', artist: 'Bronski Beat',
 *    path: '/music/Bronski%20Beat%20-%20Smalltown%20Boy.mp3' }, ...]
 */
export const MUSIC_TRACKS = readTrackFiles()
  .map((entry) => ({ name: entry.name, match: FILE_PATTERN.exec(entry.name) }))
  .filter(({ match }) => match)
  .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  .map(({ name, match }, index) => ({
    id: `track${index + 1}`,
    ...parseName(match[1]),
    // Encoded so spaces and non-Latin characters survive in the URL.
    path: `${MUSIC_ROUTE}/${encodeURIComponent(name)}`,
  }));
