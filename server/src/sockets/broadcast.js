// Helpers that push the current state to every signed-in client.

import { addMessage, listTyping, listUsers } from '../data/store.js';

// Only authenticated sockets join this room, so anonymous visitors on the
// sign-up screen never receive chat traffic.
export const CHAT_ROOM = 'global-chat';

export function broadcastUsers(io) {
  io.to(CHAT_ROOM).emit('users:update', listUsers());
}

export function broadcastTyping(io) {
  io.to(CHAT_ROOM).emit('typing:update', listTyping());
}

/** event: 'join' | 'leave' */
export function broadcastSystemMessage(io, { event, user }) {
  const verb = event === 'join' ? 'joined' : 'left';
  const message = addMessage({
    type: 'system',
    event,
    userId: user.id,
    content: `${user.name} ${verb} the chat.`,
  });
  io.to(CHAT_ROOM).emit('message:new', message);
}
