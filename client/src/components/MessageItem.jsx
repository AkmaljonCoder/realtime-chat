import { Reply } from 'lucide-react';
import { memo } from 'react';
import { isAdminRole, stickerUrl } from '../utils/constants.js';
import { formatFullDate, formatTime } from '../utils/format.js';
import { Avatar } from './Avatar.jsx';

/** Scrolls to a message in the list (if it is loaded) and flashes it briefly. */
function jumpToMessage(id) {
  const element = document.querySelector(`[data-message-id="${CSS.escape(id)}"]`);
  if (!element) return;
  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  element.classList.remove('message--flash');
  void element.offsetWidth; // restart the animation if it is already running
  element.classList.add('message--flash');
  setTimeout(() => element.classList.remove('message--flash'), 1600);
}

/** The quoted message shown above a reply. Clicking it jumps to the original. */
export function ReplyQuote({ replyTo, onClick, className = '' }) {
  return (
    <button
      type="button"
      className={`reply-quote ${className}`}
      onClick={onClick ?? (() => jumpToMessage(replyTo.id))}
      title="Show the original message"
    >
      {replyTo.sticker && (
        <img className="reply-quote__thumb" src={stickerUrl(replyTo.sticker.path)} alt="" draggable="false" />
      )}
      <span className="reply-quote__text">
        <span className="reply-quote__author">{replyTo.username}</span>
        <span className="reply-quote__content">{replyTo.sticker ? 'Sticker' : replyTo.content}</span>
      </span>
    </button>
  );
}

/**
 * A chat message. `grouped` messages follow another message from the same
 * sender within a few minutes, so their avatar and name are hidden.
 */
export const MessageItem = memo(function MessageItem({ message, isOwn, grouped, onReply }) {
  const time = formatTime(message.createdAt);
  const fullDate = formatFullDate(message.createdAt);
  const fromAdmin = isAdminRole(message.role);

  return (
    <article
      className={`message ${isOwn ? 'message--own' : ''} ${grouped ? 'message--grouped' : ''}`}
      data-message-id={message.id}
    >
      <div className="message__gutter">
        {grouped ? (
          <time className="message__hover-time" dateTime={message.createdAt} title={fullDate}>
            {time}
          </time>
        ) : (
          <Avatar avatar={message.avatar} color={message.avatarColor} size={36} />
        )}
      </div>

      <div className="message__body">
        {!grouped && (
          <header className="message__meta">
            <span className="message__author">{message.username}</span>
            {fromAdmin && <span className="tag tag--admin">admin</span>}
            {isOwn && <span className="tag">you</span>}
            <time className="message__time" dateTime={message.createdAt} title={fullDate}>
              {time}
            </time>
          </header>
        )}

        {message.replyTo && <ReplyQuote replyTo={message.replyTo} />}

        <div className="message__row">
          {message.sticker ? (
            <div className={`message__sticker sticker-fit--${message.sticker.fit ?? 'cover'}`}>
              <img src={stickerUrl(message.sticker.path)} alt="Sticker" decoding="async" draggable="false" />
            </div>
          ) : (
            <p className="message__bubble">{message.content}</p>
          )}
          {onReply && (
            <button
              type="button"
              className="message__reply-button"
              onClick={() => onReply(message)}
              aria-label={`Reply to ${message.username}`}
              title="Reply"
            >
              <Reply size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
