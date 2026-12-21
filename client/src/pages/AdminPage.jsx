import {
  CircleAlert,
  LoaderCircle,
  LogIn,
  LogOut,
  MessagesSquare,
  ShieldCheck,
  ShieldPlus,
  UserX,
  Undo2,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar } from '../components/Avatar.jsx';
import { ConnectionStatus } from '../components/ConnectionStatus.jsx';
import { Logo } from '../components/Logo.jsx';
import { ThemeSelector } from '../components/ThemeSelector.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { navigate } from '../hooks/usePath.js';
import { isAdminRole } from '../utils/constants.js';
import { socket } from '../utils/socket.js';

/** /admin: sign-in form for admins, then the admin panel. */
export function AdminPage() {
  const { authState, currentUser } = useChat();
  const signedInAsAdmin = authState === 'signedIn' && isAdminRole(currentUser?.role);

  return (
    <div className="admin">
      <div className="signup__toolbar">
        <ConnectionStatus />
        <ThemeSelector />
      </div>
      {signedInAsAdmin ? <AdminPanel /> : <AdminLogin />}
    </div>
  );
}

function AdminLogin() {
  const { adminLogin, connection, authState, currentUser, notice } = useChat();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const isConnected = connection === 'connected';

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isConnected || submitting) return;
    setSubmitting(true);
    setError(null);
    const response = await adminLogin(username.trim(), password);
    if (!response.ok) {
      setError(response.error);
      setSubmitting(false);
    }
  }

  return (
    <main className="signup__card admin__login">
      <div className="signup__brand">
        <Logo size={40} showName={false} />
        <h1 className="signup__title">Admin sign-in</h1>
        <p className="signup__subtitle">Sign in to manage users and chat with the admin tag.</p>
      </div>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {authState === 'signedIn' && (
        <p className="notice" role="status">
          This tab is in the chat as {currentUser?.name}. Signing in switches it to your admin account.
        </p>
      )}

      <form className="signup__form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="admin-username" className="field__label">
            Username
          </label>
          <input
            id="admin-username"
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
        </div>
        <div className="field">
          <label htmlFor="admin-password" className="field__label">
            Password
          </label>
          <input
            id="admin-password"
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            {error}
          </p>
        )}

        <button type="submit" className="button button--primary button--block" disabled={submitting || !isConnected}>
          {submitting || !isConnected ? (
            <LoaderCircle size={18} className="spin" aria-hidden="true" />
          ) : (
            <LogIn size={18} aria-hidden="true" />
          )}
          {isConnected ? 'Sign in' : 'Connecting to server'}
        </button>
      </form>

      <button type="button" className="text-button admin__back" onClick={() => navigate('/')}>
        Back to the chat
      </button>
    </main>
  );
}

const byOnlineThenName = (a, b) =>
  Number(b.isOnline) - Number(a.isOnline) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

function AdminPanel() {
  const { adminRequest, currentUser, leaveChat, syncId } = useChat();
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // Load everything on open and after every reconnect; then keep it live.
  useEffect(() => {
    let cancelled = false;
    adminRequest('admin:overview').then((response) => {
      if (cancelled) return;
      if (!response.ok) return setError(response.error);
      setMe(response.me);
      setUsers(response.users);
      setAdmins(response.admins);
    });
    socket.on('admin:users', setUsers);
    socket.on('admin:admins', setAdmins);
    return () => {
      cancelled = true;
      socket.off('admin:users', setUsers);
      socket.off('admin:admins', setAdmins);
    };
  }, [adminRequest, syncId]);

  const run = useCallback(
    async (id, event, payload) => {
      setBusyId(id);
      setError(null);
      const response = await adminRequest(event, payload);
      setBusyId(null);
      if (!response.ok) setError(response.error);
      return response;
    },
    [adminRequest],
  );

  function ban(user) {
    if (window.confirm(`Ban ${user.name}? They will be removed from the chat and cannot join again from the same network.`)) {
      run(user.id, 'admin:ban', { userId: user.id });
    }
  }

  function removeAdmin(admin) {
    if (window.confirm(`Remove ${admin.username} as an admin? They will be signed out.`)) {
      run(admin.username, 'admin:remove', { username: admin.username });
    }
  }

  const sortedUsers = useMemo(() => [...users].sort(byOnlineThenName), [users]);
  const isOwner = me?.role === 'owner';
  const bannedCount = users.filter((user) => user.banned).length;

  return (
    <main className="admin__panel">
      <header className="admin__header">
        <div className="admin__title">
          <ShieldCheck size={22} aria-hidden="true" />
          <div>
            <h1>Admin panel</h1>
            <p>
              Signed in as <strong>{me?.username ?? currentUser.name}</strong> ·{' '}
              {isOwner ? 'Main admin' : 'Admin'}
            </p>
          </div>
        </div>
        <div className="admin__header-actions">
          <button type="button" className="admin-button admin-button--primary" onClick={() => navigate('/')}>
            <MessagesSquare size={16} aria-hidden="true" /> Open chat
          </button>
          <button type="button" className="admin-button" onClick={leaveChat}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      </header>

      {error && (
        <p className="form-error" role="alert">
          <CircleAlert size={16} aria-hidden="true" />
          {error}
        </p>
      )}

      <section className="admin__section" aria-labelledby="admin-users-title">
        <h2 id="admin-users-title" className="admin__section-title">
          Users <span className="admin__count">{users.length}</span>
          {bannedCount > 0 && <span className="admin__count admin__count--danger">{bannedCount} banned</span>}
        </h2>
        {sortedUsers.length === 0 ? (
          <p className="admin__empty">Nobody has joined yet.</p>
        ) : (
          <ul className="admin__list">
            {sortedUsers.map((user) => (
              <li key={user.id} className={`admin__row ${user.banned ? 'admin__row--banned' : ''}`}>
                <Avatar
                  avatar={user.avatar}
                  color={user.avatarColor}
                  size={34}
                  status={user.isOnline ? 'online' : 'offline'}
                />
                <div className="admin__row-main">
                  <span className="admin__row-name">
                    {user.name}
                    {isAdminRole(user.role) && <span className="tag tag--admin">admin</span>}
                    {user.id === currentUser.id && <span className="tag">you</span>}
                    {user.banned && <span className="tag tag--danger">banned</span>}
                  </span>
                  <span className="admin__row-meta">{user.isOnline ? 'Online' : 'Offline'}</span>
                </div>
                {!isAdminRole(user.role) &&
                  (user.banned ? (
                    <button
                      type="button"
                      className="admin-button"
                      onClick={() => run(user.id, 'admin:unban', { userId: user.id })}
                      disabled={busyId === user.id}
                    >
                      <Undo2 size={15} aria-hidden="true" /> Unban
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="admin-button admin-button--danger"
                      onClick={() => ban(user)}
                      disabled={busyId === user.id}
                    >
                      <UserX size={15} aria-hidden="true" /> Ban
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin__section" aria-labelledby="admin-admins-title">
        <h2 id="admin-admins-title" className="admin__section-title">
          Admins <span className="admin__count">{admins.length}</span>
        </h2>
        <ul className="admin__list">
          {admins.map((admin) => (
            <li key={admin.username} className="admin__row">
              <ShieldCheck size={20} className="admin__row-icon" aria-hidden="true" />
              <div className="admin__row-main">
                <span className="admin__row-name">
                  {admin.username}
                  {admin.role === 'owner' && <span className="tag tag--admin">main admin</span>}
                </span>
                <span className="admin__row-meta">
                  {admin.createdBy ? `Added by ${admin.createdBy}` : 'Set on the server'}
                </span>
              </div>
              {isOwner && admin.role !== 'owner' && (
                <button
                  type="button"
                  className="admin-button admin-button--danger"
                  onClick={() => removeAdmin(admin)}
                  disabled={busyId === admin.username}
                >
                  <Trash2 size={15} aria-hidden="true" /> Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        <AddAdminForm onSubmit={(values) => run('new-admin', 'admin:create', values)} />
        {!isOwner && <p className="admin__hint">Only the main admin can remove admins.</p>}
      </section>
    </main>
  );
}

function AddAdminForm({ onSubmit }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [added, setAdded] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setAdded(null);
    const response = await onSubmit({ username: username.trim(), password });
    setSubmitting(false);
    if (response.ok) {
      setAdded(username.trim());
      setUsername('');
      setPassword('');
    }
  }

  return (
    <form className="admin__add" onSubmit={handleSubmit}>
      <h3 className="admin__add-title">
        <ShieldPlus size={16} aria-hidden="true" /> Add an admin
      </h3>
      <div className="admin__add-fields">
        <input
          className="input"
          placeholder="Username"
          aria-label="New admin username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="off"
          required
        />
        <input
          className="input"
          type="password"
          placeholder="Password (8+ characters)"
          aria-label="New admin password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
        <button type="submit" className="admin-button admin-button--primary" disabled={submitting}>
          {submitting ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : 'Add admin'}
        </button>
      </div>
      {added && (
        <p className="admin__hint" role="status">
          {added} can now sign in on this page with that password.
        </p>
      )}
    </form>
  );
}
