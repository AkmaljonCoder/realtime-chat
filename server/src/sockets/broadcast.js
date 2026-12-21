// Helpers that push the current state to every signed-in client.

import { addMessage, listTyping, listUsers, listUsersForAdmin } from '../data/store.js';

// Only authenticated sockets join this room, so anonymous visitors on the
// sign-up screen never receive chat traffic.
export const CHAT_ROOM = 'global-chat';
/** Sockets of signed-in admins; they get admin-only updates. */
export const ADMIN_ROOM = 'admins';

export function broadcastUsers(io) {
  io.to(CHAT_ROOM).emit('users:update', listUsers());
  io.to(ADMIN_ROOM).emit('admin:users', listUsersForAdmin());
}

export function broadcastTyping(io) {
  io.to(CHAT_ROOM).emit('typing:update', listTyping());
}

const SYSTEM_VERBS = { join: 'joined', leave: 'left', ban: 'was banned from' };

/** event: 'join' | 'leave' | 'ban' */
export function broadcastSystemMessage(io, { event, user }) {
  const verb = SYSTEM_VERBS[event];
  const message = addMessage({
    type: 'system',
    event,
    userId: user.id,
    content: `${user.name} ${verb} the chat.`,
  });
  io.to(CHAT_ROOM).emit('message:new', message);
}
