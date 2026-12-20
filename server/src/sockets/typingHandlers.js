import { TYPING_TTL_MS } from '../config.js';
import { clearTyping, setTyping } from '../data/store.js';
import { getSocketUser, handle } from '../utils/socketHelpers.js';
import { broadcastTyping } from './broadcast.js';

/** userId -> timeout that clears typing if the client stops sending heartbeats */
const expiryTimers = new Map();

export function stopTyping(io, userId) {
  clearTimeout(expiryTimers.get(userId));
  expiryTimers.delete(userId);
  if (clearTyping(userId)) broadcastTyping(io);
}

export function registerTypingHandlers(io, socket) {
  handle(socket, 'typing:start', () => {
    const user = getSocketUser(socket);
    if (!user) return;

    const changed = setTyping(user.id);

    // Refresh the safety timer on every heartbeat.
    clearTimeout(expiryTimers.get(user.id));
    expiryTimers.set(
      user.id,
      setTimeout(() => stopTyping(io, user.id), TYPING_TTL_MS),
    );

    if (changed) broadcastTyping(io);
  });

  handle(socket, 'typing:stop', () => {
    const user = getSocketUser(socket);
    if (user) stopTyping(io, user.id);
  });
}
