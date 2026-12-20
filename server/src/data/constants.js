// Allowed values shared with the client. The client has its own copy in
// client/src/utils/avatars.js; the server list is the one that is enforced.

export const AVATARS = [
  'user',
  'user-round',
  'smile',
  'ghost',
  'cat',
  'dog',
  'bot',
  'rocket',
  'gamepad',
  'crown',
  'zap',
  'heart',
  'flame',
  'star',
  'coffee',
  'music',
];

export const AVATAR_COLORS = [
  '#4f46e5', // indigo
  '#7c3aed', // violet
  '#db2777', // pink
  '#dc2626', // red
  '#ea580c', // orange
  '#d97706', // amber
  '#16a34a', // green
  '#0d9488', // teal
  '#0284c7', // sky
  '#475569', // slate
];

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 20;
export const MESSAGE_MAX_LENGTH = 1000;

export const HISTORY_PAGE_SIZE = 50;
export const MAX_STORED_MESSAGES = 1000;
