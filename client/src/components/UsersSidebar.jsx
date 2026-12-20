import { Moon, X } from 'lucide-react';
import { useMemo } from 'react';
import { useChat } from '../context/ChatContext.jsx';
import { EmptyState } from './EmptyState.jsx';
import { UserRow } from './UserRow.jsx';

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

export function UsersSidebar({ open, onClose }) {
  const { users, currentUser } = useChat();

  const { online, offline } = useMemo(() => {
    const onlineUsers = users.filter((user) => user.isOnline).sort(byName);
    // Keep the current user at the top of the online list.
    const meIndex = onlineUsers.findIndex((user) => user.id === currentUser?.id);
    if (meIndex > 0) onlineUsers.unshift(...onlineUsers.splice(meIndex, 1));

    const offlineUsers = users
      .filter((user) => !user.isOnline)
      .sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen));
    return { online: onlineUsers, offline: offlineUsers };
  }, [users, currentUser]);

  return (
    <>
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Members">
        <div className="sidebar__header">
          <h2 className="sidebar__title">Members</h2>
          <span className="sidebar__count">{users.length}</span>
          <button type="button" className="icon-button sidebar__close" onClick={onClose} aria-label="Close members">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sidebar__content">
          <section className="sidebar__section" data-section="online">
            <h3 className="sidebar__section-title">
              <span className="dot dot--online" aria-hidden="true" />
              Online
              <span className="sidebar__section-count">{online.length}</span>
            </h3>
            <ul className="user-list">
              {online.map((user) => (
                <UserRow key={user.id} user={user} isCurrent={user.id === currentUser?.id} />
              ))}
            </ul>
          </section>

          <section className="sidebar__section" data-section="offline">
            <h3 className="sidebar__section-title">
              <span className="dot dot--offline" aria-hidden="true" />
              Offline
              <span className="sidebar__section-count">{offline.length}</span>
            </h3>
            {offline.length > 0 ? (
              <ul className="user-list">
                {offline.map((user) => (
                  <UserRow key={user.id} user={user} isCurrent={false} />
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={Moon}
                title="Nobody is offline"
                description="Everyone who joined is still here."
              />
            )}
          </section>
        </div>
      </aside>

      {open && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
    </>
  );
}
