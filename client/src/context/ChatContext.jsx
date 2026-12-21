import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { clearSessionToken, getSessionToken, saveSessionToken } from '../utils/session.js';
import { request, socket } from '../utils/socket.js';
import { playMessageSound, unlockSound } from '../utils/sound.js';

const ChatContext = createContext(null);

const SESSION_ENDED_NOTICES = {
  left: 'You left the chat from another tab.',
  banned: 'You have been banned from this chat.',
  'admin-removed': 'Your admin access was removed.',
};

// After this many failed reconnect attempts we show "Disconnected" instead of "Reconnecting".
const RECONNECTING_ATTEMPTS = 3;

/**
 * Owns the socket connection and all shared chat state.
 *
 * connection: 'connecting' | 'connected' | 'reconnecting' | 'disconnected'
 * authState:  'checking' (resuming a saved session) | 'signedOut' | 'signedIn'
 */
export function ChatProvider({ children }) {
  const [connection, setConnection] = useState('connecting');
  const [authState, setAuthState] = useState(() => (getSessionToken() ? 'checking' : 'signedOut'));
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [syncId, setSyncId] = useState(0);
  const [notice, setNotice] = useState(null);
  const [stickerPacks, setStickerPacks] = useState([]);
  const [musicTracks, setMusicTracks] = useState([]);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const loadingOlderRef = useRef(false);

  // Replaces local state with the server's snapshot (after sign-in or reconnect).
  const applySync = useCallback((data) => {
    setCurrentUser(data.user);
    setUsers(data.users);
    setMessages(data.messages);
    setHasMore(data.hasMore);
    setTypingUsers(data.typing);
    setStickerPacks(data.stickerPacks ?? []);
    setMusicTracks(data.musicTracks ?? []);
    setSyncId((id) => id + 1);
    setAuthState('signedIn');
  }, []);

  const resetSession = useCallback((noticeText = null) => {
    clearSessionToken();
    setCurrentUser(null);
    setUsers([]);
    setMessages([]);
    setHasMore(false);
    setTypingUsers([]);
    setAuthState('signedOut');
    setNotice(noticeText);
  }, []);

  // ---------- Socket lifecycle ----------
  useEffect(() => {
    let retryTimer = null;

    async function resumeSession() {
      const sessionToken = getSessionToken();
      if (!sessionToken) {
        setAuthState('signedOut');
        return;
      }
      try {
        const response = await request('session:resume', { sessionToken });
        if (response.ok) applySync(response);
        else resetSession(response.error);
      } catch {
        // No answer in time. Try again if we are still connected;
        // otherwise the next "connect" event will retry.
        retryTimer = setTimeout(() => socket.connected && resumeSession(), 2000);
      }
    }

    const onConnect = () => {
      setConnection('connected');
      resumeSession();
    };

    const onDisconnect = (reason) => {
      setTypingUsers([]);
      if (reason === 'io client disconnect') {
        setConnection('disconnected');
        return;
      }
      setConnection('reconnecting');
      // The server closed the connection on purpose; Socket.IO will not retry by itself.
      if (reason === 'io server disconnect') socket.connect();
    };

    const onReconnectAttempt = (attempt) => {
      setConnection(attempt > RECONNECTING_ATTEMPTS ? 'disconnected' : 'reconnecting');
    };

    const onConnectError = (error) => {
      console.warn('[socket] connection error:', error.message);
      // socket.active is false when Socket.IO has given up retrying.
      if (!socket.active) setConnection('disconnected');
    };

    const onUsersUpdate = (list) => setUsers(list);

    const onNewMessage = (message) => {
      // Play the sound only for new messages from other people.
      const isNew = !messagesRef.current.some((m) => m.id === message.id);
      if (isNew && message.type === 'user' && message.userId !== currentUserRef.current?.id) {
        playMessageSound();
      }
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    };

    const onTypingUpdate = (list) => setTypingUsers(list);

    const onSessionEnded = ({ reason } = {}) => resetSession(SESSION_ENDED_NOTICES[reason] ?? SESSION_ENDED_NOTICES.left);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('users:update', onUsersUpdate);
    socket.on('message:new', onNewMessage);
    socket.on('typing:update', onTypingUpdate);
    socket.on('session:ended', onSessionEnded);
    socket.io.on('reconnect_attempt', onReconnectAttempt);

    socket.connect();

    return () => {
      clearTimeout(retryTimer);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('users:update', onUsersUpdate);
      socket.off('message:new', onNewMessage);
      socket.off('typing:update', onTypingUpdate);
      socket.off('session:ended', onSessionEnded);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.disconnect();
    };
  }, [applySync, resetSession]);

  // Browsers allow audio only after a user interaction, so unlock it on taps and key presses.
  useEffect(() => {
    document.addEventListener('pointerdown', unlockSound);
    document.addEventListener('keydown', unlockSound);
    return () => {
      document.removeEventListener('pointerdown', unlockSound);
      document.removeEventListener('keydown', unlockSound);
    };
  }, []);

  // ---------- Actions ----------

  const register = useCallback(
    async (values) => {
      try {
        const response = await request('user:register', values);
        if (!response.ok) return response;
        saveSessionToken(response.sessionToken);
        setNotice(null);
        applySync(response);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not reach the server. Check your connection and try again.' };
      }
    },
    [applySync],
  );

  /** Signs in on the admin page; the admin then also chats with an admin tag. */
  const adminLogin = useCallback(
    async (username, password) => {
      try {
        const response = await request('admin:login', { username, password });
        if (!response.ok) return response;
        saveSessionToken(response.sessionToken);
        setNotice(null);
        applySync(response);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not reach the server. Check your connection and try again.' };
      }
    },
    [applySync],
  );

  /** Admin-only requests (overview, ban, unban, create, remove). */
  const adminRequest = useCallback(async (event, payload) => {
    try {
      return await request(event, payload);
    } catch {
      return { ok: false, error: 'The server did not answer. Check your connection and try again.' };
    }
  }, []);

  // replyToId is optional: the id of the message being replied to.
  const sendMessage = useCallback(
    (content, replyToId) => submitMessage('message:send', { content, replyToId }),
    [],
  );
  const sendSticker = useCallback(
    (stickerId, replyToId) => submitMessage('sticker:send', { stickerId, replyToId }),
    [],
  );

  /** Sends a text or sticker message and adds the confirmed message to the list. */
  async function submitMessage(event, payload) {
    try {
      const response = await request(event, payload);
      if (response.ok) {
        // The broadcast usually arrives first; this is only a fallback. Duplicates are ignored.
        setMessages((prev) =>
          prev.some((m) => m.id === response.message.id) ? prev : [...prev, response.message],
        );
      }
      return response;
    } catch (error) {
      return {
        ok: false,
        error:
          error.message === 'offline'
            ? 'You are offline. Your message was not sent.'
            : 'The server did not confirm your message. It may not have been delivered.',
      };
    }
  }

  const loadOlderMessages = useCallback(async () => {
    const oldest = messagesRef.current[0];
    if (!oldest || loadingOlderRef.current) return;
    loadingOlderRef.current = true;
    try {
      const response = await request('messages:history', { before: oldest.id });
      if (!response.ok) return;
      setMessages((prev) => {
        // Ignore the result if the list was replaced (for example by a reconnect sync) meanwhile.
        if (prev[0]?.id !== oldest.id) return prev;
        const known = new Set(prev.map((m) => m.id));
        return [...response.messages.filter((m) => !known.has(m.id)), ...prev];
      });
      setHasMore(response.hasMore);
    } catch {
      // Offline or timed out: the user can scroll up again to retry.
    } finally {
      loadingOlderRef.current = false;
    }
  }, []);

  const setTyping = useCallback((isTyping) => {
    if (socket.connected) socket.emit(isTyping ? 'typing:start' : 'typing:stop');
  }, []);

  const leaveChat = useCallback(async () => {
    try {
      await request('user:leave');
    } catch {
      // Even if the server did not answer, the local session is cleared below.
    }
    resetSession();
    // Start a fresh anonymous connection for the sign-up screen.
    socket.disconnect();
    socket.connect();
  }, [resetSession]);

  const value = useMemo(
    () => ({
      connection,
      authState,
      currentUser,
      users,
      messages,
      hasMore,
      typingUsers,
      syncId,
      notice,
      stickerPacks,
      musicTracks,
      register,
      adminLogin,
      adminRequest,
      sendMessage,
      sendSticker,
      loadOlderMessages,
      setTyping,
      leaveChat,
    }),
    [
      connection,
      authState,
      currentUser,
      users,
      messages,
      hasMore,
      typingUsers,
      syncId,
      notice,
      stickerPacks,
      musicTracks,
      register,
      adminLogin,
      adminRequest,
      sendMessage,
      sendSticker,
      loadOlderMessages,
      setTyping,
      leaveChat,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used inside <ChatProvider>');
  return context;
}
