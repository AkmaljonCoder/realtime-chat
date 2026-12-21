import { Ban, LogIn, LogOut } from 'lucide-react';
import { memo } from 'react';
import { formatFullDate, formatTime } from '../utils/format.js';

const ICONS = { join: LogIn, leave: LogOut, ban: Ban };

export const SystemMessage = memo(function SystemMessage({ message }) {
  const Icon = ICONS[message.event] ?? LogIn;

  return (
    <div className={`system-message system-message--${message.event}`} data-message-id={message.id}>
      <Icon size={13} aria-hidden="true" />
      <span>{message.content}</span>
      <time dateTime={message.createdAt} title={formatFullDate(message.createdAt)}>
        {formatTime(message.createdAt)}
      </time>
    </div>
  );
});
