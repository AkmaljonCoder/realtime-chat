import { ChevronDown, LoaderCircle, LogOut, Music, ShieldCheck } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useChat } from '../context/ChatContext.jsx';
import { useMusic } from '../context/MusicContext.jsx';
import { useDismiss } from '../hooks/useDismiss.js';
import { navigate } from '../hooks/usePath.js';
import { isAdminRole } from '../utils/constants.js';
import { Avatar } from './Avatar.jsx';

export function UserMenu() {
  const { currentUser, leaveChat } = useChat();
  const { tracks, openLibrary } = useMusic();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  if (!currentUser) return null;

  async function handleLeave() {
    setLeaving(true);
    await leaveChat();
  }

  return (
    <div className="dropdown" ref={ref}>
      <button
        type="button"
        className="user-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${currentUser.name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar avatar={currentUser.avatar} color={currentUser.avatarColor} size={28} />
        <span className="user-menu__name">{currentUser.name}</span>
        <ChevronDown size={15} className="user-menu__chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="dropdown__menu dropdown__menu--wide" role="menu">
          <div className="user-menu__profile">
            <Avatar avatar={currentUser.avatar} color={currentUser.avatarColor} size={36} />
            <div>
              <p className="user-menu__profile-name">{currentUser.name}</p>
              <p className="user-menu__profile-meta">Signed in for this session</p>
            </div>
          </div>
          <div className="dropdown__divider" />
          <button
            type="button"
            role="menuitem"
            className="dropdown__item"
            onClick={() => {
              setOpen(false);
              openLibrary();
            }}
          >
            <Music size={16} aria-hidden="true" />
            <span className="dropdown__item-label">Music</span>
            {tracks.length > 0 && <span className="dropdown__count">{tracks.length}</span>}
          </button>
          {isAdminRole(currentUser.role) && (
            <button type="button" role="menuitem" className="dropdown__item" onClick={() => navigate('/admin')}>
              <ShieldCheck size={16} aria-hidden="true" />
              <span className="dropdown__item-label">Admin panel</span>
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="dropdown__item dropdown__item--danger"
            onClick={handleLeave}
            disabled={leaving}
          >
            {leaving ? (
              <LoaderCircle size={16} className="spin" aria-hidden="true" />
            ) : (
              <LogOut size={16} aria-hidden="true" />
            )}
            <span className="dropdown__item-label">Leave chat</span>
          </button>
        </div>
      )}
    </div>
  );
}
