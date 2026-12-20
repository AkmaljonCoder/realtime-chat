import { CircleAlert, LoaderCircle, SendHorizontal } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { useChat } from '../context/ChatContext.jsx';
import { useTypingEmitter } from '../hooks/useTypingEmitter.js';
import { MESSAGE_COUNTER_THRESHOLD, MESSAGE_MAX_LENGTH } from '../utils/constants.js';

const MAX_TEXTAREA_HEIGHT = 168;

export function MessageInput() {
  const { connection, sendMessage, setTyping } = useChat();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const textareaRef = useRef(null);
  const typing = useTypingEmitter(setTyping);

  const isConnected = connection === 'connected';
  const isEmpty = text.trim().length === 0;
  const canSend = isConnected && !isEmpty && !sending && text.length <= MESSAGE_MAX_LENGTH;

  // Grow the textarea with its content, up to a maximum height.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [text]);

  async function submit() {
    if (!canSend) return;
    setSending(true);
    setError(null);
    typing.stop();

    const response = await sendMessage(text);
    setSending(false);
    if (response.ok) setText('');
    else setError(response.error);
    textareaRef.current?.focus();
  }

  function handleChange(event) {
    const value = event.target.value;
    setText(value);
    setError(null);
    if (!isConnected) return;
    if (value.trim()) typing.ping();
    else typing.stop();
  }

  function handleKeyDown(event) {
    // Enter sends, Shift+Enter adds a new line. Ignore Enter while an IME is composing text.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  const showCounter = text.length >= MESSAGE_COUNTER_THRESHOLD;
  const remaining = MESSAGE_MAX_LENGTH - text.length;

  return (
    <div className="composer">
      {error && (
        <p className="composer__error" role="alert">
          <CircleAlert size={14} aria-hidden="true" />
          {error}
        </p>
      )}

      <form
        className={`composer__box ${isConnected ? '' : 'composer__box--offline'}`}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <textarea
          ref={textareaRef}
          className="composer__input"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={typing.stop}
          readOnly={sending}
          rows={1}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder={isConnected ? 'Message the global chat' : 'Waiting for connection. Messages cannot be sent right now.'}
          aria-label="Message"
        />

        <div className="composer__actions">
          {showCounter && (
            <span
              className={`composer__counter ${remaining <= 50 ? 'composer__counter--danger' : ''}`}
              aria-live="polite"
            >
              {text.length} / {MESSAGE_MAX_LENGTH}
            </span>
          )}
          <button
            type="submit"
            className="send-button"
            disabled={!canSend}
            aria-label="Send message"
            title={isConnected ? 'Send message' : 'Not connected'}
          >
            {sending ? (
              <LoaderCircle size={18} className="spin" aria-hidden="true" />
            ) : (
              <SendHorizontal size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </form>

      <p className="composer__hint">
        <kbd>Enter</kbd> to send, <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line
      </p>
    </div>
  );
}
