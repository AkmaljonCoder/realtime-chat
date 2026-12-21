// Admin sign-in and moderation: bans and admin accounts.
//
// Rules:
//  - Admins sign in with a username and password and chat with an "admin" tag.
//  - Any admin can ban and unban regular users, and add new admins.
//  - Only the owner (the main admin from ADMIN_USERNAME / ADMIN_PASSWORD) can remove admins.
//  - Admins cannot be banned; the owner removes them instead.

import {
  createAdmin,
  deleteAdmin,
  getAdmin,
  getAdminByUserId,
  isAdminLoginEnabled,
  listAdmins,
  verifyAdminLogin,
} from '../data/admins.js';
import {
  banUser,
  createSession,
  createUser,
  getUserById,
  listUsersForAdmin,
  unbanUser,
} from '../data/store.js';
import { getSocketIp, getSocketUser, handle, isAdmin } from '../utils/socketHelpers.js';
import { isPlainObject, validateAdminLogin, validateNewAdmin } from '../utils/validation.js';
import { ADMIN_ROOM, broadcastUsers } from './broadcast.js';
import { attachSocket, buildSync, detachSocket, signOutUser } from './sessionHandlers.js';

// Slow down password guessing: after this many failed sign-ins from one IP, wait.
const MAX_FAILED_LOGINS = 5;
const FAILED_LOGIN_WINDOW_MS = 10 * 60 * 1000;
/** ip -> { count, resetAt } */
const failedLogins = new Map();

function isLoginBlocked(ip) {
  const entry = failedLogins.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    failedLogins.delete(ip);
    return false;
  }
  return entry.count >= MAX_FAILED_LOGINS;
}

function recordFailedLogin(ip) {
  const entry = failedLogins.get(ip);
  if (entry && Date.now() <= entry.resetAt) entry.count += 1;
  else failedLogins.set(ip, { count: 1, resetAt: Date.now() + FAILED_LOGIN_WINDOW_MS });
}

const FORBIDDEN = { ok: false, code: 'FORBIDDEN', error: 'Only admins can do that.' };

function broadcastAdmins(io) {
  io.to(ADMIN_ROOM).emit('admin:admins', listAdmins());
}

/** The target of a ban or unban, from { userId }. */
function getTargetUser(payload) {
  if (!isPlainObject(payload) || typeof payload.userId !== 'string' || payload.userId.length > 64) return null;
  return getUserById(payload.userId);
}

export function registerAdminHandlers(io, socket) {
  /** Runs `handler` only for signed-in admins. */
  function adminOnly(event, handler) {
    handle(socket, event, (payload, reply) => {
      const user = getSocketUser(socket);
      if (!isAdmin(user)) return reply(FORBIDDEN);
      handler(payload, reply, user);
    });
  }

  handle(socket, 'admin:login', (payload, reply) => {
    const ip = getSocketIp(socket);
    if (!isAdminLoginEnabled()) {
      return reply({ ok: false, error: 'Admin sign-in is not set up on the server yet.' });
    }
    if (isLoginBlocked(ip)) {
      return reply({ ok: false, error: 'Too many failed attempts. Try again in a few minutes.' });
    }

    const { value, error } = validateAdminLogin(payload);
    if (error) return reply({ ok: false, error });

    const admin = verifyAdminLogin(value.username, value.password);
    if (!admin) {
      recordFailedLogin(ip);
      return reply({ ok: false, error: 'Wrong username or password.' });
    }
    failedLogins.delete(ip);

    // Each admin always chats as the same user, created on the first sign-in.
    let user = getUserById(admin.userId);
    if (!user) {
      ({ user } = createUser({ name: admin.username, avatar: 'crown', avatarColor: '#d97706', role: admin.role }));
      admin.userId = user.id;
    }
    user.role = admin.role;

    // This tab may have been signed in as a regular user before.
    const current = getSocketUser(socket);
    if (current && current.id !== user.id) detachSocket(io, socket);
    if (current?.id !== user.id) attachSocket(io, socket, user);

    console.log(`[admin] ${admin.username} signed in`);
    reply({ ok: true, sessionToken: createSession(user.id), ...buildSync(user) });
  });

  adminOnly('admin:overview', (_payload, reply, user) => {
    const me = getAdminByUserId(user.id);
    reply({
      ok: true,
      me: { username: me?.username ?? user.name, role: user.role },
      users: listUsersForAdmin(),
      admins: listAdmins(),
    });
  });

  adminOnly('admin:ban', (payload, reply, user) => {
    const target = getTargetUser(payload);
    if (!target) return reply({ ok: false, error: 'That user no longer exists.' });
    if (isAdmin(target)) return reply({ ok: false, error: 'Admins cannot be banned.' });
    if (target.banned) return reply({ ok: true });

    banUser(target);
    signOutUser(io, target, 'banned');
    broadcastUsers(io);
    console.log(`[admin] ${user.name} banned ${target.name}`);
    reply({ ok: true });
  });

  adminOnly('admin:unban', (payload, reply, user) => {
    const target = getTargetUser(payload);
    if (!target) return reply({ ok: false, error: 'That user no longer exists.' });

    unbanUser(target);
    broadcastUsers(io);
    console.log(`[admin] ${user.name} unbanned ${target.name}`);
    reply({ ok: true });
  });

  adminOnly('admin:create', (payload, reply, user) => {
    const { value, error } = validateNewAdmin(payload);
    if (error) return reply({ ok: false, error });
    if (getAdmin(value.username)) return reply({ ok: false, error: 'An admin with that username already exists.' });

    createAdmin({ username: value.username, password: value.password, createdBy: user.name });
    broadcastAdmins(io);
    console.log(`[admin] ${user.name} added admin ${value.username}`);
    reply({ ok: true });
  });

  adminOnly('admin:remove', (payload, reply, user) => {
    if (user.role !== 'owner') return reply({ ok: false, error: 'Only the main admin can remove admins.' });
    const target = getAdmin(isPlainObject(payload) ? payload.username : null);
    if (!target) return reply({ ok: false, error: 'That admin no longer exists.' });
    if (target.role === 'owner') return reply({ ok: false, error: 'The main admin cannot be removed.' });

    deleteAdmin(target.username);
    // Their chat user becomes a regular user and is signed out everywhere.
    const chatUser = getUserById(target.userId);
    if (chatUser) {
      chatUser.role = 'user';
      signOutUser(io, chatUser, 'admin-removed');
    }
    broadcastAdmins(io);
    broadcastUsers(io);
    console.log(`[admin] ${user.name} removed admin ${target.username}`);
    reply({ ok: true });
  });
}
