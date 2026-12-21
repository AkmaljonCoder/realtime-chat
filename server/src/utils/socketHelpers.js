import { getUserById } from '../data/store.js';

/**
 * Registers an event handler that:
 *  - always has a callable `reply` (clients may omit the acknowledgement callback)
 *  - catches unexpected errors so one bad event cannot crash the server
 */
export function handle(socket, event, handler) {
  socket.on(event, (...args) => {
    const last = args[args.length - 1];
    const reply = typeof last === 'function' ? last : () => {};
    const payload = typeof args[0] === 'function' ? undefined : args[0];

    try {
      handler(payload, reply);
    } catch (error) {
      console.error(`[socket] error while handling "${event}":`, error);
      reply({ ok: false, error: 'Something went wrong on the server.' });
    }
  });
}

/** The user this socket is authenticated as, or null. */
export function getSocketUser(socket) {
  const user = getUserById(socket.data.userId);
  return user && user.socketIds.has(socket.id) ? user : null;
}

export const isAdmin = (user) => user?.role === 'admin' || user?.role === 'owner';

/**
 * The client's IP address. On Render the app runs behind a proxy, which puts the
 * real address first in X-Forwarded-For.
 */
export function getSocketIp(socket) {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  const first = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '';
  return first || socket.handshake.address || null;
}

export const NOT_AUTHENTICATED = {
  ok: false,
  code: 'NOT_AUTHENTICATED',
  error: 'You are not signed in. Please join the chat again.',
};
