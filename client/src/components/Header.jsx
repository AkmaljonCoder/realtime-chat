import { Hash, Users } from 'lucide-react';
import { useChat } from '../context/ChatContext.jsx';
import { ConnectionStatus } from './ConnectionStatus.jsx';
import { Logo } from './Logo.jsx';
import { ThemeSelector } from './ThemeSelector.jsx';
import { UserMenu } from './UserMenu.jsx';

export function Header({ onToggleMembers }) {
  const { users } = useChat();
  const onlineCount = users.filter((user) => user.isOnline).length;

  return (
    <header className="header">
      <Logo size={30} />
      <span className="header__divider" aria-hidden="true" />

      <div className="header__channel">
        <Hash size={16} aria-hidden="true" />
        <span>Global Chat</span>
      </div>

      <span className="header__online" data-testid="online-count" title={`${onlineCount} online`}>
        <span className="dot dot--online" aria-hidden="true" />
        <strong>{onlineCount}</strong>
        <span className="header__online-label">online</span>
      </span>

      <div className="header__spacer" />

      <ConnectionStatus />
      <ThemeSelector />
      <button
        type="button"
        className="icon-button header__members-toggle"
        onClick={onToggleMembers}
        aria-label="Show members"
        title="Members"
      >
        <Users size={18} aria-hidden="true" />
      </button>
      <UserMenu />
    </header>
  );
}
