import { useChat } from '../context/ChatContext.jsx';
import { formatTypingText } from '../utils/format.js';

export function TypingIndicator() {
  const { typingUsers, currentUser } = useChat();
  // Never show the current user's own typing state.
  const names = typingUsers.filter((user) => user.id !== currentUser?.id).map((user) => user.name);

  return (
    <div className="typing-indicator" aria-live="polite">
      {names.length > 0 && (
        <>
          <span className="typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="typing-indicator__text">{formatTypingText(names)}</span>
        </>
      )}
    </div>
  );
}
