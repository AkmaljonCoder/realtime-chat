import { LoaderCircle } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { useChat } from '../context/ChatContext.jsx';

/** Shown while a saved session is being restored. */
export function SplashPage() {
  const { connection } = useChat();
  const waiting = connection === 'reconnecting' || connection === 'disconnected';

  return (
    <div className="splash">
      <Logo size={44} />
      <p className="splash__text">
        <LoaderCircle size={16} className="spin" aria-hidden="true" />
        {waiting ? 'Cannot reach the server. Retrying...' : 'Restoring your session...'}
      </p>
    </div>
  );
}
