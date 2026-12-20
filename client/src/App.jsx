import { useChat } from './context/ChatContext.jsx';
import { ChatPage } from './pages/ChatPage.jsx';
import { SignUpPage } from './pages/SignUpPage.jsx';
import { SplashPage } from './pages/SplashPage.jsx';

export default function App() {
  const { authState } = useChat();

  if (authState === 'checking') return <SplashPage />;
  if (authState === 'signedIn') return <ChatPage />;
  return <SignUpPage />;
}
