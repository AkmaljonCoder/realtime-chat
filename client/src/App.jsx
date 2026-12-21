import { useChat } from './context/ChatContext.jsx';
import { isAdminPath, usePath } from './hooks/usePath.js';
import { AdminPage } from './pages/AdminPage.jsx';
import { ChatPage } from './pages/ChatPage.jsx';
import { SignUpPage } from './pages/SignUpPage.jsx';
import { SplashPage } from './pages/SplashPage.jsx';

export default function App() {
  const { authState } = useChat();
  const path = usePath();

  if (authState === 'checking') return <SplashPage />;
  if (isAdminPath(path)) return <AdminPage />;
  if (authState === 'signedIn') return <ChatPage />;
  return <SignUpPage />;
}
