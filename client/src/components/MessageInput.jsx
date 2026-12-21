import { CircleAlert, LoaderCircle, Reply, SendHorizontal, Sticker, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useChat } from '../context/ChatContext.jsx';
import { useDismiss } from '../hooks/useDismiss.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { useTypingEmitter } from '../hooks/useTypingEmitter.js';
import { MESSAGE_COUNTER_THRESHOLD, MESSAGE_MAX_LENGTH, MOBILE_QUERY } from '../utils/constants.js';
import { ReplyQuote } from './MessageItem.jsx';
import { StickerPicker } from './StickerPicker.jsx';

const MAX_TEXTAREA_HEIGHT = 168;
const STICKER_PANEL_ID = 'sticker-panel';

/** replyTo: the message being replied to (or null); onCancelReply clears it. */
export function MessageInput({ replyTo = null, onCancelReply }) {
  const { connection, sendMessage, sendSticker, setTyping, stickerPacks } = useChat();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [stickersOpen, setStickersOpen] = useState(false);
  const textareaRef = useRef(null);
  const composerRef = useRef(null);
  const typing = useTypingEmitter(setTyping);
  const isMobile = useMediaQuery(MOBILE_QUERY);

  const closeStickers = useCallback(() => setStickersOpen(false), []);
  useDismiss(composerRef, stickersOpen, closeStickers);

  function toggleStickers() {
    const opening = !stickersOpen;
    setStickersOpen(opening);
    // On phones the panel takes the keyboard's place, so hide the keyboard.
    if (opening && isMobile) textareaRef.current?.blur();
  }

  async function handleStickerSelect(stickerId) {
    setError(null);
    // The desktop dropdown closes after a pick; the phone panel stays open for more.
    if (!isMobile) {
      setStickersOpen(false);
      textareaRef.current?.focus();
    }
    const response = await sendSticker(stickerId, replyTo?.id);
    if (response.ok) onCancelReply?.();
    else setError(response.error);
  }

  // Starting a reply puts the cursor in the message box (on phones this also closes the stickers).
  useEffect(() => {
    if (replyTo) textareaRef.current?.focus();
  }, [replyTo]);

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

    const response = await sendMessage(text, replyTo?.id);
    setSending(false);
    if (response.ok) {
      setText('');
      onCancelReply?.();
    } else {
      setError(response.error);
    }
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
    if (event.key === 'Escape' && replyTo) {
      onCancelReply?.();
      return;
    }
    // Enter sends, Shift+Enter adds a new line. Ignore Enter while an IME is composing text.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  const showCounter = text.length >= MESSAGE_COUNTER_THRESHOLD;
  const remaining = MESSAGE_MAX_LENGTH - text.length;

  return (
    <div className="composer" ref={composerRef}>
      {error && (
        <p className="composer__error" role="alert">
          <CircleAlert size={14} aria-hidden="true" />
          {error}
        </p>
      )}

      {replyTo && (
        <div className="composer__reply">
          <Reply size={16} className="composer__reply-icon" aria-hidden="true" />
          <ReplyQuote className="reply-quote--composer" replyTo={replyTo} />
          <button
            type="button"
            className="composer__reply-cancel"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            title="Cancel reply"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <form
        className={`composer__box ${isConnected ? '' : 'composer__box--offline'}`}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <button
          type="button"
          className="composer__icon-button"
          onClick={toggleStickers}
          aria-label={stickersOpen ? 'Close stickers' : 'Open stickers'}
          aria-expanded={stickersOpen}
          aria-controls={STICKER_PANEL_ID}
          title="Stickers"
        >
          <Sticker size={20} aria-hidden="true" />
        </button>

        <textarea
          ref={textareaRef}
          className="composer__input"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          // On phones, typing brings the keyboard back in place of the sticker panel.
          onFocus={() => isMobile && setStickersOpen(false)}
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

      {stickersOpen && (
        <StickerPicker
          id={STICKER_PANEL_ID}
          packs={stickerPacks}
          disabled={!isConnected}
          onSelect={handleStickerSelect}
        />
      )}

      <p className="composer__hint">
        <kbd>Enter</kbd> to send, <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line
      </p>
    </div>
  );
}
