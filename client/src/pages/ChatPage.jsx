import { useCallback, useEffect, useState } from 'react';
import { ConnectionBanner } from '../components/ConnectionBanner.jsx';
import { Header } from '../components/Header.jsx';
import { MessageInput } from '../components/MessageInput.jsx';
import { MessageList } from '../components/MessageList.jsx';
import { MusicLibrary } from '../components/MusicLibrary.jsx';
import { MusicPlayer } from '../components/MusicPlayer.jsx';
import { TypingIndicator } from '../components/TypingIndicator.jsx';
import { UsersSidebar } from '../components/UsersSidebar.jsx';
import { MusicProvider } from '../context/MusicContext.jsx';

export function ChatPage() {
  const [membersOpen, setMembersOpen] = useState(false);
  // The message the user is replying to, shown above the message box.
  const [replyTo, setReplyTo] = useState(null);
  const cancelReply = useCallback(() => setReplyTo(null), []);

  // Close the mobile members drawer with Escape.
  useEffect(() => {
    if (!membersOpen) return undefined;
    const onKeyDown = (event) => event.key === 'Escape' && setMembersOpen(false);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [membersOpen]);

  return (
    <MusicProvider>
      <div className="app-shell">
        <Header onToggleMembers={() => setMembersOpen((open) => !open)} />
        <MusicPlayer />
        <div className="app-body">
        <main className="chat-panel">
          <ConnectionBanner />
          <MessageList onReply={setReplyTo} />
          <TypingIndicator />
          <MessageInput replyTo={replyTo} onCancelReply={cancelReply} />
        </main>
        <UsersSidebar open={membersOpen} onClose={() => setMembersOpen(false)} />
        </div>
      </div>
      <MusicLibrary />
    </MusicProvider>
  );
}
