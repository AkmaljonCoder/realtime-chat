import { addMessage, getMessagesPage } from '../data/store.js';
import { getSocketUser, handle, NOT_AUTHENTICATED } from '../utils/socketHelpers.js';
import { validateMessage, validateReplyTo, validateSticker } from '../utils/validation.js';
import { CHAT_ROOM } from './broadcast.js';
import { stopTyping } from './typingHandlers.js';

export function registerMessageHandlers(io, socket) {
  // The sender's identity comes from the server-side session, never from the payload.
  function postUserMessage(user, payload, fields, reply) {
    const { value: replyTo, error } = validateReplyTo(payload);
    if (error) return reply({ ok: false, error });

    const message = addMessage({
      type: 'user',
      userId: user.id,
      username: user.name,
      avatar: user.avatar,
      avatarColor: user.avatarColor,
      role: user.role,
      ...fields,
      ...(replyTo && { replyTo }),
    });

    stopTyping(io, user.id);
    io.to(CHAT_ROOM).emit('message:new', message);
    reply({ ok: true, message });
  }

  handle(socket, 'message:send', (payload, reply) => {
    const user = getSocketUser(socket);
    if (!user) return reply(NOT_AUTHENTICATED);

    const { value: content, error } = validateMessage(payload);
    if (error) return reply({ ok: false, error });

    postUserMessage(user, payload, { content }, reply);
  });

  handle(socket, 'sticker:send', (payload, reply) => {
    const user = getSocketUser(socket);
    if (!user) return reply(NOT_AUTHENTICATED);

    const { value: sticker, error } = validateSticker(payload);
    if (error) return reply({ ok: false, error });

    postUserMessage(user, payload, { content: '', sticker: { ...sticker } }, reply);
  });

  handle(socket, 'messages:history', (payload, reply) => {
    if (!getSocketUser(socket)) return reply(NOT_AUTHENTICATED);

    const before = payload?.before;
    if (before !== undefined && (typeof before !== 'string' || before.length > 64)) {
      return reply({ ok: false, error: 'Invalid history request.' });
    }
    reply({ ok: true, ...getMessagesPage({ before }) });
  });
}
