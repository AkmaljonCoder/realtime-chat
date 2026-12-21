// Runtime configuration, read from environment variables with sensible defaults.

export const PORT = Number(process.env.PORT) || 3001;

// Comma-separated list of front-end origins allowed by CORS.
export const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// The main admin (owner). Signs in on the client's /admin page. Admin sign-in is
// disabled until ADMIN_PASSWORD is set. Only the owner can remove other admins.
export const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || 'admin').trim();
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

// How long a user stays "online" after their last socket disconnects.
// This lets a page refresh reconnect without showing "left" / "joined" messages.
export const DISCONNECT_GRACE_MS = Number(process.env.DISCONNECT_GRACE_MS) || 3000;

// If a client stops sending typing heartbeats, the server clears its typing state after this long.
export const TYPING_TTL_MS = 5000;
