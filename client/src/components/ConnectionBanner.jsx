import { LoaderCircle, WifiOff } from 'lucide-react';
import { useChat } from '../context/ChatContext.jsx';

/** Warns the user, inside the chat, that messages cannot be delivered right now. */
export function ConnectionBanner() {
  const { connection } = useChat();
  if (connection === 'connected') return null;

  const disconnected = connection === 'disconnected';
  const Icon = disconnected ? WifiOff : LoaderCircle;

  return (
    <div className={`connection-banner connection-banner--${connection}`} role="alert">
      <Icon size={16} className={disconnected ? '' : 'spin'} aria-hidden="true" />
      <span>
        {disconnected
          ? 'You are disconnected from the server. We will keep trying to reconnect.'
          : 'Connection lost. Reconnecting...'}{' '}
        <strong>Messages cannot be sent until you are back online.</strong>
      </span>
    </div>
  );
}
