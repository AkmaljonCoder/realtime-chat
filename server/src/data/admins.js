// Admin accounts, kept in memory like everything else.
//
// - The owner comes from ADMIN_USERNAME / ADMIN_PASSWORD and is recreated on every start.
// - Admins added from the admin page are lost when the server restarts.
// - Passwords are stored only as scrypt hashes.

import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { ADMIN_PASSWORD, ADMIN_USERNAME } from '../config.js';

/** lower-cased username -> admin */
const admins = new Map();

const KEY_LENGTH = 64;

function hashPassword(password, salt = randomBytes(16)) {
  return { salt, hash: scryptSync(password, salt, KEY_LENGTH) };
}

// Used to spend the same time on unknown usernames as on wrong passwords.
const DUMMY = hashPassword('not-a-real-password');

function addAdmin({ username, password, role, createdBy }) {
  const admin = {
    id: randomUUID(),
    username,
    role, // 'owner' | 'admin'
    ...hashPassword(password),
    createdBy,
    createdAt: new Date().toISOString(),
    /** The chat user this admin talks as; created on first sign-in. */
    userId: null,
  };
  admins.set(username.toLowerCase(), admin);
  return admin;
}

if (ADMIN_PASSWORD) {
  addAdmin({ username: ADMIN_USERNAME, password: ADMIN_PASSWORD, role: 'owner', createdBy: null });
}

export const isAdminLoginEnabled = () => admins.size > 0;

export function getAdmin(username) {
  return (typeof username === 'string' && admins.get(username.toLowerCase())) || null;
}

/** The admin account a chat user belongs to, or null for regular users. */
export function getAdminByUserId(userId) {
  for (const admin of admins.values()) if (admin.userId === userId) return admin;
  return null;
}

/** The admin for these credentials, or null. Takes the same time whether or not the username exists. */
export function verifyAdminLogin(username, password) {
  const admin = getAdmin(username);
  const { salt, hash } = admin ?? DUMMY;
  const attempt = scryptSync(password, salt, KEY_LENGTH);
  return timingSafeEqual(attempt, hash) && admin ? admin : null;
}

export function createAdmin({ username, password, createdBy }) {
  return addAdmin({ username, password, role: 'admin', createdBy });
}

export function deleteAdmin(username) {
  const admin = getAdmin(username);
  if (admin) admins.delete(admin.username.toLowerCase());
  return admin;
}

/** Display names of admins are reserved: regular users cannot take them. */
export function isAdminName(name) {
  return admins.has(name.toLowerCase());
}

export function listAdmins() {
  return [...admins.values()].map(({ username, role, createdBy, createdAt }) => ({
    username,
    role,
    createdBy,
    createdAt,
  }));
}
