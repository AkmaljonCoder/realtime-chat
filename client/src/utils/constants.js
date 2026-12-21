// Trailing slashes are removed so paths like `${SERVER_URL}/stickers/...` stay valid
// even if the environment variable was set with one.
export const SERVER_URL = (import.meta.env.VITE_SERVER_URL || 'http://localhost:3001').replace(/\/+$/, '');

/** Full URL of a sticker image from its server path (for example "/stickers/sticker1.jpg"). */
export const stickerUrl = (path) => `${SERVER_URL}${path}`;

/** Full URL of a music file from its server path (for example "/music/Song.mp3"). */
export const musicUrl = (path) => `${SERVER_URL}${path}`;

/** Admins and the main admin ("owner") chat with an admin tag. */
export const isAdminRole = (role) => role === 'admin' || role === 'owner';

/** Matches the CSS breakpoint where the layout switches to the phone version. */
export const MOBILE_QUERY = '(max-width: 640px)';

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 20;
export const MESSAGE_MAX_LENGTH = 1000;
/** Show the character counter once a message gets this long. */
export const MESSAGE_COUNTER_THRESHOLD = 800;

/** How long to wait for the server to acknowledge an event. */
export const ACK_TIMEOUT_MS = 8000;

export const THEMES = [
  { id: 'light', label: 'Light', swatch: ['#ffffff', '#4f46e5'] },
  { id: 'dark', label: 'Dark', swatch: ['#18181b', '#818cf8'] },
  { id: 'midnight', label: 'Midnight', swatch: ['#10172b', '#a197f9'] },
  { id: 'forest', label: 'Forest', swatch: ['#12201a', '#5cc58a'] },
];
