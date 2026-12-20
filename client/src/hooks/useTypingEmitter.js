import { useCallback, useEffect, useRef } from 'react';

const IDLE_MS = 2000; // stop typing after this long without keystrokes
const HEARTBEAT_MS = 3000; // re-send "typing:start" while the user keeps typing

/**
 * Debounces typing events so we do not emit on every keystroke:
 *  - "start" is sent once, then at most every HEARTBEAT_MS while typing continues
 *  - "stop" is sent after IDLE_MS of inactivity, on send, on blur, or on unmount
 */
export function useTypingEmitter(setTyping) {
  const isTypingRef = useRef(false);
  const lastStartRef = useRef(0);
  const idleTimerRef = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(idleTimerRef.current);
    idleTimerRef.current = null;
    if (isTypingRef.current) {
      isTypingRef.current = false;
      setTyping(false);
    }
  }, [setTyping]);

  const ping = useCallback(() => {
    const now = Date.now();
    if (!isTypingRef.current || now - lastStartRef.current > HEARTBEAT_MS) {
      isTypingRef.current = true;
      lastStartRef.current = now;
      setTyping(true);
    }
    clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(stop, IDLE_MS);
  }, [setTyping, stop]);

  useEffect(() => stop, [stop]);

  return { ping, stop };
}
