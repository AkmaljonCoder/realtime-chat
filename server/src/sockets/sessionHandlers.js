// Registration, session resume, leaving, and online presence.

import { DISCONNECT_GRACE_MS } from '../config.js';
import { isAdminName } from '../data/admins.js';
import { MUSIC_TRACKS } from '../data/music.js';
import { STICKER_PACKS } from '../data/stickers.js';
import {
  createUser,
  getMessagesPage,
  getUserById,
  getUserBySessionToken,
  isIpBanned,
  isNameTaken,
  listTyping,
  listUsers,
  markOffline,
  markOnline,
  revokeSessions,
  toPublicUser,
} from '../data/store.js';
import { getSocketIp, getSocketUser, handle, isAdmin, NOT_AUTHENTICATED } from '../utils/socketHelpers.js';
import { validateRegistration, validateSessionToken } from '../utils/validation.js';
import { ADMIN_ROOM, broadcastSystemMessage, broadcastUsers, CHAT_ROOM } from './broadcast.js';
import { stopTyping } from './typingHandlers.js';

export const BANNED_ERROR = 'You have been banned from this chat.';

/** userId -> timeout that marks the user offline after the grace period */
const offlineTimers = new Map();

function cancelOfflineTimer(userId) {
  clearTimeout(offlineTimers.get(userId));
  offlineTimers.delete(userId);
}

/** Everything a client needs right after signing in or reconnecting. */
export function buildSync(user) {
  const { messages, hasMore } = getMessagesPage();
  return {
    user: toPublicUser(user),
    users: listUsers(),
    messages,
    hasMore,
    typing: listTyping(),
    stickerPacks: STICKER_PACKS,
    musicTracks: MUSIC_TRACKS,
  };
}

export function attachSocket(io, socket, user) {
  socket.data.userId = user.id;
  socket.join(CHAT_ROOM);
  if (isAdmin(user)) socket.join(ADMIN_ROOM);
  user.socketIds.add(socket.id);
  user.lastIp = getSocketIp(socket);
  cancelOfflineTimer(user.id);

  if (!user.isOnline) {
    markOnline(user);
    broadcastSystemMessage(io, { event: 'join', user });
  }
  broadcastUsers(io);
}

/** event: the system message to show, 'leave' or 'ban'. */
function goOffline(io, user, event = 'leave') {
  cancelOfflineTimer(user.id);
  stopTyping(io, user.id);
  if (!user.isOnline) return;

  markOffline(user);
  broadcastSystemMessage(io, { event, user });
  broadcastUsers(io);
}

/**
 * Unlinks this socket from its user. When it was the user's last socket, the user
 * goes offline after a short grace period, so a page refresh does not flicker presence.
 */
export function detachSocket(io, socket) {
  const user = getUserById(socket.data.userId);
  socket.data.userId = null;
  socket.leave(CHAT_ROOM);
  socket.leave(ADMIN_ROOM);
  if (!user || !user.socketIds.delete(socket.id)) return;
  if (user.socketIds.size > 0) return;

  stopTyping(io, user.id);
  cancelOfflineTimer(user.id);
  offlineTimers.set(
    user.id,
    setTimeout(() => {
      offlineTimers.delete(user.id);
      if (user.socketIds.size === 0) goOffline(io, user);
    }, DISCONNECT_GRACE_MS),
  );
}

/**
 * Ends every session of this user and signs out all of their tabs at once.
 * reason: 'left' | 'banned' | 'admin-removed'. `exceptSocket` is not told (it asked for this).
 */
export function signOutUser(io, user, reason, exceptSocket = null) {
  revokeSessions(user.id);
  for (const socketId of user.socketIds) {
    const userSocket = io.sockets.sockets.get(socketId);
    if (!userSocket) continue;
    userSocket.data.userId = null;
    userSocket.leave(CHAT_ROOM);
    userSocket.leave(ADMIN_ROOM);
    if (userSocket !== exceptSocket) userSocket.emit('session:ended', { reason });
  }
  user.socketIds.clear();
  goOffline(io, user, reason === 'banned' ? 'ban' : 'leave');
}

export function registerSessionHandlers(io, socket) {
  handle(socket, 'user:register', (payload, reply) => {
    if (getSocketUser(socket)) {
      return reply({ ok: false, error: 'This connection is already signed in.' });
    }
    if (isIpBanned(getSocketIp(socket))) return reply({ ok: false, code: 'BANNED', error: BANNED_ERROR });

    const { value, error } = validateRegistration(payload);
    if (error) return reply({ ok: false, error });

    if (isAdminName(value.name)) {
      return reply({ ok: false, code: 'NAME_TAKEN', error: 'That display name is reserved. Try another one.' });
    }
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

    // Admins are never blocked by IP: they sign in with a password.
    if (user.banned || (!isAdmin(user) && isIpBanned(getSocketIp(socket)))) {
      return reply({ ok: false, code: 'BANNED', error: BANNED_ERROR });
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

    signOutUser(io, user, 'left', socket);
    console.log(`[session] ${user.name} left`);
    reply({ ok: true });
  });

  socket.on('disconnect', () => detachSocket(io, socket));
}
