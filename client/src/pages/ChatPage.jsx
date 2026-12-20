import { useEffect, useState } from 'react';
import { ConnectionBanner } from '../components/ConnectionBanner.jsx';
import { Header } from '../components/Header.jsx';
import { MessageInput } from '../components/MessageInput.jsx';
import { MessageList } from '../components/MessageList.jsx';
import { TypingIndicator } from '../components/TypingIndicator.jsx';
import { UsersSidebar } from '../components/UsersSidebar.jsx';

export function ChatPage() {
  const [membersOpen, setMembersOpen] = useState(false);

  // Close the mobile members drawer with Escape.
  useEffect(() => {
    if (!membersOpen) return undefined;
    const onKeyDown = (event) => event.key === 'Escape' && setMembersOpen(false);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [membersOpen]);

  return (
    <div className="app-shell">
      <Header onToggleMembers={() => setMembersOpen((open) => !open)} />
      <div className="app-body">
        <main className="chat-panel">
          <ConnectionBanner />
          <MessageList />
          <TypingIndicator />
          <MessageInput />
        </main>
        <UsersSidebar open={membersOpen} onClose={() => setMembersOpen(false)} />
      </div>
    </div>
  );
}
