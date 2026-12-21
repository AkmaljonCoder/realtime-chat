// Validation for everything the client sends. Never trust client input.

import {
  AVATARS,
  AVATAR_COLORS,
  MESSAGE_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
} from '../data/constants.js';
import { getSticker } from '../data/stickers.js';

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

export function validateSessionToken(payload) {
  if (!isPlainObject(payload)) return null;
  const { sessionToken } = payload;
  if (typeof sessionToken !== 'string' || sessionToken.length === 0 || sessionToken.length > 128) {
    return null;
  }
  return sessionToken;
}
