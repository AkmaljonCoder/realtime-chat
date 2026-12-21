// Registration, session resume, leaving, and online presence.

import { DISCONNECT_GRACE_MS } from '../config.js';
import { STICKER_PACKS } from '../data/stickers.js';
import {
  createUser,
  getMessagesPage,
  getUserById,
  getUserBySessionToken,
  isNameTaken,
  listTyping,
  listUsers,
  markOffline,
  markOnline,
  revokeSessions,
  toPublicUser,
} from '../data/store.js';
import { getSocketUser, handle, NOT_AUTHENTICATED } from '../utils/socketHelpers.js';
import { validateRegistration, validateSessionToken } from '../utils/validation.js';
import { broadcastSystemMessage, broadcastUsers, CHAT_ROOM } from './broadcast.js';
import { stopTyping } from './typingHandlers.js';

/** userId -> timeout that marks the user offline after the grace period */
const offlineTimers = new Map();

function cancelOfflineTimer(userId) {
  clearTimeout(offlineTimers.get(userId));
  offlineTimers.delete(userId);
}

/** Everything a client needs right after signing in or reconnecting. */
function buildSync(user) {
  const { messages, hasMore } = getMessagesPage();
  return {
    user: toPublicUser(user),
    users: listUsers(),
    messages,
    hasMore,
    typing: listTyping(),
    stickerPacks: STICKER_PACKS,
  };
}

function attachSocket(io, socket, user) {
  socket.data.userId = user.id;
  socket.join(CHAT_ROOM);
  user.socketIds.add(socket.id);
  cancelOfflineTimer(user.id);

  if (!user.isOnline) {
    markOnline(user);
    broadcastSystemMessage(io, { event: 'join', user });
  }
  broadcastUsers(io);
}

function goOffline(io, user) {
  cancelOfflineTimer(user.id);
  stopTyping(io, user.id);
  if (!user.isOnline) return;

  markOffline(user);
  broadcastSystemMessage(io, { event: 'leave', user });
  broadcastUsers(io);
}

export function registerSessionHandlers(io, socket) {
  handle(socket, 'user:register', (payload, reply) => {
    if (getSocketUser(socket)) {
      return reply({ ok: false, error: 'This connection is already signed in.' });
    }

    const { value, error } = validateRegistration(payload);
    if (error) return reply({ ok: false, error });

    if (isNameTaken(value.name)) {
      return reply({ ok: false, code: 'NAME_TAKEN', error: 'That display name is already in use. Try another one.' });
    }

    const { user, sessionToken } = createUser(value);
    attachSocket(io, socket, user);
    console.log(`[session] ${user.name} registered (${user.id})`);
    reply({ ok: true, sessionToken, ...buildSync(user) });
  });

  handle(socket, 'session:resume', (payload, reply) => {
    const token = validateSessionToken(payload);
    const user = token ? getUserBySessionToken(token) : null;

    if (!user) {
      return reply({
        ok: false,
        code: 'SESSION_INVALID',
        error: 'Your session has expired. Please join the chat again.',
      });
    }

    const current = getSocketUser(socket);
    if (current && current.id !== user.id) {
      return reply({ ok: false, error: 'This connection is signed in as someone else.' });
    }

    // While this user was offline, someone else may have taken the same name.
    if (!user.isOnline && isNameTaken(user.name, user.id)) {
      revokeSessions(user.id);
      return reply({
        ok: false,
        code: 'NAME_TAKEN',
        error: `Someone else is now using the name "${user.name}". Please join again.`,
      });
    }

    attachSocket(io, socket, user);
    reply({ ok: true, ...buildSync(user) });
  });

  handle(socket, 'user:leave', (_payload, reply) => {
    const user = getSocketUser(socket);
    if (!user) return reply(NOT_AUTHENTICATED);

    revokeSessions(user.id);

    // Sign out every tab this user has open.
    for (const socketId of user.socketIds) {
      const userSocket = io.sockets.sockets.get(socketId);
      if (!userSocket) continue;
      userSocket.data.userId = null;
      userSocket.leave(CHAT_ROOM);
      if (userSocket.id !== socket.id) userSocket.emit('session:ended', { reason: 'left' });
    }
    user.socketIds.clear();

    goOffline(io, user);
    console.log(`[session] ${user.name} left`);
    reply({ ok: true });
  });

  socket.on('disconnect', () => {
    const user = getUserById(socket.data.userId);
    socket.data.userId = null;
    if (!user || !user.socketIds.delete(socket.id)) return;

    // Still connected from another tab.
    if (user.socketIds.size > 0) return;

    // Typing stops immediately; the online -> offline switch waits a moment
    // so a page refresh can reconnect without flickering presence.
    stopTyping(io, user.id);
    cancelOfflineTimer(user.id);
    offlineTimers.set(
      user.id,
      setTimeout(() => {
        offlineTimers.delete(user.id);
        if (user.socketIds.size === 0) goOffline(io, user);
      }, DISCONNECT_GRACE_MS),
    );
  });
}
