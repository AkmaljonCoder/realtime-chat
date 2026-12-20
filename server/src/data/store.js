// In-memory data store. Everything here is lost when the server restarts.

import { randomBytes, randomUUID } from 'node:crypto';
import { HISTORY_PAGE_SIZE, MAX_STORED_MESSAGES } from './constants.js';

/** userId -> user */
const users = new Map();
/** secret session token -> userId */
const sessions = new Map();
/** chronological list of messages (oldest first) */
const messages = [];
/** ids of users who are currently typing */
const typingUsers = new Set();

const now = () => new Date().toISOString();

// ---------- Users ----------

/** The shape sent to clients. Never includes session tokens or socket ids. */
export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    avatar: user.avatar,
    avatarColor: user.avatarColor,
    isOnline: user.isOnline,
    joinedAt: user.joinedAt,
    lastSeen: user.lastSeen,
  };
}

export function createUser({ name, avatar, avatarColor }) {
  const timestamp = now();
  const user = {
    id: randomUUID(),
    // A user can have more than one connected socket (for example two tabs),
    // so we keep a Set instead of a single socketId. It is empty while offline.
    socketIds: new Set(),
    name,
    avatar,
    avatarColor,
    isOnline: false,
    joinedAt: timestamp,
    lastSeen: timestamp,
  };
  const sessionToken = randomBytes(24).toString('hex');

  users.set(user.id, user);
  sessions.set(sessionToken, user.id);
  return { user, sessionToken };
}

export function getUserById(userId) {
  return (userId && users.get(userId)) || null;
}

export function getUserBySessionToken(token) {
  const userId = sessions.get(token);
  return getUserById(userId);
}

export function revokeSessions(userId) {
  for (const [token, id] of sessions) {
    if (id === userId) sessions.delete(token);
  }
}

/** Display names must be unique among online users (case-insensitive). */
export function isNameTaken(name, exceptUserId = null) {
  const wanted = name.toLowerCase();
  for (const user of users.values()) {
    if (user.isOnline && user.id !== exceptUserId && user.name.toLowerCase() === wanted) {
      return true;
    }
  }
  return false;
}

export function markOnline(user) {
  user.isOnline = true;
  user.lastSeen = now();
}

export function markOffline(user) {
  user.isOnline = false;
  user.lastSeen = now();
}

export function listUsers() {
  return [...users.values()].map(toPublicUser);
}

// ---------- Messages ----------

export function addMessage(fields) {
  const message = {
    id: randomUUID(),
    type: 'user',
    ...fields,
    createdAt: now(),
  };
  messages.push(message);
  if (messages.length > MAX_STORED_MESSAGES) messages.shift();
  return message;
}

/**
 * Returns up to `limit` messages that come before the message with id `before`
 * (or the newest messages when `before` is not given).
 */
export function getMessagesPage({ before, limit = HISTORY_PAGE_SIZE } = {}) {
  let end = messages.length;
  if (before) {
    end = messages.findIndex((message) => message.id === before);
    if (end === -1) return { messages: [], hasMore: false };
  }
  const start = Math.max(0, end - limit);
  return { messages: messages.slice(start, end), hasMore: start > 0 };
}

// ---------- Typing ----------

/** Returns true when the typing state changed. */
export function setTyping(userId) {
  if (typingUsers.has(userId)) return false;
  typingUsers.add(userId);
  return true;
}

/** Returns true when the typing state changed. */
export function clearTyping(userId) {
  return typingUsers.delete(userId);
}

export function listTyping() {
  return [...typingUsers]
    .map((id) => users.get(id))
    .filter((user) => user && user.isOnline)
    .map((user) => ({ id: user.id, name: user.name }));
}

// ---------- Stats ----------

export function getStats() {
  const all = [...users.values()];
  return {
    users: all.length,
    online: all.filter((user) => user.isOnline).length,
    messages: messages.length,
  };
}
