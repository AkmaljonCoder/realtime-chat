import { LoaderCircle, Wifi, WifiOff } from 'lucide-react';
import { useChat } from '../context/ChatContext.jsx';

const STATES = {
  connected: { label: 'Connected', Icon: Wifi },
  connecting: { label: 'Connecting', Icon: LoaderCircle },
  reconnecting: { label: 'Reconnecting', Icon: LoaderCircle },
  disconnected: { label: 'Disconnected', Icon: WifiOff },
};

/** Small pill showing the socket connection state. */
export function ConnectionStatus() {
  const { connection } = useChat();
  const { label, Icon } = STATES[connection];

  return (
    <span
      className={`connection-status connection-status--${connection}`}
      role="status"
      aria-live="polite"
      title={label}
      data-connection={connection}
    >
      <Icon size={14} className="connection-status__icon" aria-hidden="true" />
      <span className="connection-status__label">{label}</span>
    </span>
  );
}
