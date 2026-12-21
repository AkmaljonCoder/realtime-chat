import { ArrowDown, LoaderCircle, MessagesSquare } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '../context/ChatContext.jsx';
import { dayKey, formatDayLabel } from '../utils/format.js';
import { EmptyState } from './EmptyState.jsx';
import { MessageItem } from './MessageItem.jsx';
import { SystemMessage } from './SystemMessage.jsx';

const NEAR_BOTTOM_PX = 150;
const LOAD_OLDER_TRIGGER_PX = 80;
const GROUP_WINDOW_MS = 5 * 60 * 1000;

/** Turns messages into render items, adding date separators and grouping flags. */
function buildItems(messages) {
  const items = [];
  let previous = null;

  for (const message of messages) {
    const day = dayKey(message.createdAt);
    const newDay = !previous || dayKey(previous.createdAt) !== day;

    if (newDay) {
      items.push({ kind: 'date', key: `date-${day}`, createdAt: message.createdAt });
    }

    const grouped =
      !newDay &&
      message.type === 'user' &&
      previous.type === 'user' &&
      previous.userId === message.userId &&
      new Date(message.createdAt) - new Date(previous.createdAt) < GROUP_WINDOW_MS;

    items.push({ kind: message.type, key: message.id, message, grouped });
    previous = message;
  }
  return items;
}

export function MessageList({ onReply }) {
  const { messages, currentUser, hasMore, loadOlderMessages, syncId } = useChat();
  const listRef = useRef(null);
  const nearBottomRef = useRef(true);
  const previousRef = useRef({ firstId: null, lastId: null, scrollHeight: 0, syncId: null });
  const [unseenCount, setUnseenCount] = useState(0);
  const [showJump, setShowJump] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const items = useMemo(() => buildItems(messages), [messages]);

  function scrollToBottom(behavior = 'auto') {
    const list = listRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior });
  }

  // Decide how to scroll after the message list changes (runs before paint).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const previous = previousRef.current;
    const firstId = messages[0]?.id ?? null;
    const last = messages[messages.length - 1];
    const lastId = last?.id ?? null;

    if (previous.syncId !== syncId) {
      // Fresh data from the server (sign-in or reconnect): jump to the newest message.
      list.scrollTop = list.scrollHeight;
      nearBottomRef.current = true;
      setUnseenCount(0);
      setShowJump(false);
    } else if (previous.firstId && firstId !== previous.firstId && lastId === previous.lastId) {
      // Older messages were added on top: keep the same messages in view.
      list.scrollTop += list.scrollHeight - previous.scrollHeight;
    } else if (last && lastId !== previous.lastId) {
      const isOwn = last.type === 'user' && last.userId === currentUser?.id;
      if (nearBottomRef.current || isOwn) {
        scrollToBottom('smooth');
        nearBottomRef.current = true;
        setUnseenCount(0);
      } else if (last.type === 'user') {
        setUnseenCount((count) => count + 1);
      }
    }

    previousRef.current = { firstId, lastId, scrollHeight: list.scrollHeight, syncId };
  }, [messages, syncId, currentUser]);

  // When the list gets shorter (the phone keyboard or the sticker panel opens),
  // keep the newest messages in view if the user was already at the bottom.
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      if (nearBottomRef.current) list.scrollTop = list.scrollHeight;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  async function loadOlder() {
    if (loadingOlder) return;
    setLoadingOlder(true);
    await loadOlderMessages();
    setLoadingOlder(false);
  }

  function handleScroll() {
    const list = listRef.current;
    const distanceFromBottom = list.scrollHeight - list.scrollTop - list.clientHeight;
    const nearBottom = distanceFromBottom < NEAR_BOTTOM_PX;

    nearBottomRef.current = nearBottom;
    setShowJump(!nearBottom);
    if (nearBottom) setUnseenCount(0);
    if (list.scrollTop < LOAD_OLDER_TRIGGER_PX && hasMore) loadOlder();
  }

  return (
    <div className="message-list-wrapper">
      <div
        className="message-list"
        ref={listRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        {messages.length === 0 ? (
          <EmptyState
            icon={MessagesSquare}
            title="No messages yet"
            description="Start the conversation. Everyone in the global chat will see it instantly."
          />
        ) : (
          <>
            <div className="message-list__top">
              {hasMore ? (
                <button type="button" className="text-button" onClick={loadOlder} disabled={loadingOlder}>
                  {loadingOlder ? (
                    <>
                      <LoaderCircle size={14} className="spin" aria-hidden="true" /> Loading older messages
                    </>
                  ) : (
                    'Load older messages'
                  )}
                </button>
              ) : (
                <span className="message-list__start">This is the beginning of the global chat.</span>
              )}
            </div>

            {items.map((item) => {
              if (item.kind === 'date') {
                return (
                  <div key={item.key} className="date-separator" role="separator">
                    <span>{formatDayLabel(item.createdAt)}</span>
                  </div>
                );
              }
              if (item.kind === 'system') {
                return <SystemMessage key={item.key} message={item.message} />;
              }
              return (
                <MessageItem
                  key={item.key}
                  message={item.message}
                  grouped={item.grouped}
                  isOwn={item.message.userId === currentUser?.id}
                  onReply={onReply}
                />
              );
            })}
          </>
        )}
      </div>

      {showJump && (
        <button
          type="button"
          className={`jump-button ${unseenCount > 0 ? 'jump-button--unseen' : ''}`}
          onClick={() => scrollToBottom('smooth')}
        >
          <ArrowDown size={15} aria-hidden="true" />
          {unseenCount > 0
            ? `${unseenCount} new message${unseenCount === 1 ? '' : 's'}`
            : 'Jump to latest'}
        </button>
      )}
    </div>
  );
}
