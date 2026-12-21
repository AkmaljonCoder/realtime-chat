// Validation for everything the client sends. Never trust client input.

import {
  AVATARS,
  AVATAR_COLORS,
  MESSAGE_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
} from '../data/constants.js';
import { getSticker } from '../data/stickers.js';
import { getMessageById } from '../data/store.js';

export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Control characters except tab (\u0009) and newline (\u000a).
const CONTROL_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

export function normalizeName(raw) {
  return raw.replace(/\s+/g, ' ').replace(CONTROL_CHARS, '').trim();
}

export function validateRegistration(payload) {
  if (!isPlainObject(payload)) return { error: 'Invalid request.' };

  const { name, avatar, avatarColor } = payload;
  if (typeof name !== 'string') return { error: 'Display name is required.' };

  const cleanName = normalizeName(name);
  if (cleanName.length < NAME_MIN_LENGTH) {
    return { error: `Display name must be at least ${NAME_MIN_LENGTH} characters.` };
  }
  if (cleanName.length > NAME_MAX_LENGTH) {
    return { error: `Display name must be at most ${NAME_MAX_LENGTH} characters.` };
  }
  if (!AVATARS.includes(avatar)) return { error: 'Please choose a valid avatar.' };
  if (!AVATAR_COLORS.includes(avatarColor)) return { error: 'Please choose a valid avatar color.' };

  return { value: { name: cleanName, avatar, avatarColor } };
}

export function validateMessage(payload) {
  if (!isPlainObject(payload) || typeof payload.content !== 'string') {
    return { error: 'Invalid message.' };
  }
  const content = payload.content.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS, '').trim();

  if (content.length === 0) return { error: 'Message cannot be empty.' };
  if (content.length > MESSAGE_MAX_LENGTH) {
    return { error: `Message cannot be longer than ${MESSAGE_MAX_LENGTH} characters.` };
  }
  return { value: content };
}

export function validateSticker(payload) {
  if (!isPlainObject(payload)) return { error: 'Invalid sticker.' };
  const sticker = getSticker(payload.stickerId);
  if (!sticker) return { error: 'That sticker does not exist.' };
  return { value: sticker };
}

const REPLY_PREVIEW_LENGTH = 140;

/**
 * The optional `replyToId` of a new message. Returns a small snapshot of the original
 * message, so the quote still shows after the original scrolls out of the history.
 */
export function validateReplyTo(payload) {
  const replyToId = payload?.replyToId;
  if (replyToId === undefined || replyToId === null) return { value: null };

  const original = getMessageById(replyToId);
  if (!original || original.type !== 'user') {
    return { error: 'The message you replied to is no longer available.' };
  }
  return {
    value: {
      id: original.id,
      userId: original.userId,
      username: original.username,
      content: original.content.slice(0, REPLY_PREVIEW_LENGTH),
      ...(original.sticker && { sticker: original.sticker }),
    },
  };
}

export const ADMIN_PASSWORD_MIN_LENGTH = 8;
const ADMIN_PASSWORD_MAX_LENGTH = 128;

/** Sign-in form: only checks the shape; the credentials are checked against the admin list. */
export function validateAdminLogin(payload) {
  if (!isPlainObject(payload)) return { error: 'Invalid request.' };
  const { username, password } = payload;
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    return { error: 'Enter your username and password.' };
  }
  if (username.length > 100 || password.length > ADMIN_PASSWORD_MAX_LENGTH) {
    return { error: 'Wrong username or password.' };
  }
  return { value: { username: normalizeName(username), password } };
}

/** A new admin account. The username is also the admin's display name in the chat. */
export function validateNewAdmin(payload) {
  if (!isPlainObject(payload)) return { error: 'Invalid request.' };
  const { username, password } = payload;
  if (typeof username !== 'string') return { error: 'Username is required.' };

  const cleanName = normalizeName(username);
  if (cleanName.length < NAME_MIN_LENGTH || cleanName.length > NAME_MAX_LENGTH) {
    return { error: `Username must be ${NAME_MIN_LENGTH} to ${NAME_MAX_LENGTH} characters.` };
  }
  if (typeof password !== 'string' || password.length < ADMIN_PASSWORD_MIN_LENGTH) {
    return { error: `Password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters.` };
  }
  if (password.length > ADMIN_PASSWORD_MAX_LENGTH) {
    return { error: `Password must be at most ${ADMIN_PASSWORD_MAX_LENGTH} characters.` };
  }
  return { value: { username: cleanName, password } };
}

export function validateSessionToken(payload) {
  if (!isPlainObject(payload)) return null;
  const { sessionToken } = payload;
  if (typeof sessionToken !== 'string' || sessionToken.length === 0 || sessionToken.length > 128) {
    return null;
  }
  return sessionToken;
}
