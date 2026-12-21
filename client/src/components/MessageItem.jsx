import { memo } from 'react';
import { stickerUrl } from '../utils/constants.js';
import { formatFullDate, formatTime } from '../utils/format.js';
import { Avatar } from './Avatar.jsx';

/**
 * A chat message. `grouped` messages follow another message from the same
 * sender within a few minutes, so their avatar and name are hidden.
 */
export const MessageItem = memo(function MessageItem({ message, isOwn, grouped }) {
  const time = formatTime(message.createdAt);
  const fullDate = formatFullDate(message.createdAt);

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
            {isOwn && <span className="tag">you</span>}
            <time className="message__time" dateTime={message.createdAt} title={fullDate}>
              {time}
            </time>
          </header>
        )}
        {message.sticker ? (
          <div className={`message__sticker sticker-fit--${message.sticker.fit ?? 'cover'}`}>
            <img src={stickerUrl(message.sticker.path)} alt="Sticker" decoding="async" draggable="false" />
          </div>
        ) : (
          <p className="message__bubble">{message.content}</p>
        )}
      </div>
    </article>
  );
});
