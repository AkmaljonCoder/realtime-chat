import { ArrowRight, Check, CircleAlert, Info, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '../components/Avatar.jsx';
import { ConnectionStatus } from '../components/ConnectionStatus.jsx';
import { Logo } from '../components/Logo.jsx';
import { ThemeSelector } from '../components/ThemeSelector.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { AVATAR_COLORS, AVATARS, randomItem } from '../utils/avatars.js';
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from '../utils/constants.js';
import { normalizeName } from '../utils/format.js';

function getNameError(name) {
  if (name.length === 0) return 'Display name is required.';
  if (name.length < NAME_MIN_LENGTH) return `Use at least ${NAME_MIN_LENGTH} characters.`;
  if (name.length > NAME_MAX_LENGTH) return `Use at most ${NAME_MAX_LENGTH} characters.`;
  return null;
}

export function SignUpPage() {
  const { register, connection, notice } = useChat();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(() => randomItem(AVATARS).key);
  const [color, setColor] = useState(() => randomItem(AVATAR_COLORS).value);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const cleanName = normalizeName(name);
  const nameError = getNameError(cleanName);
  const isConnected = connection === 'connected';

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched(true);
    if (nameError || !isConnected || submitting) return;

    setSubmitting(true);
    setServerError(null);
    const response = await register({ name: cleanName, avatar, avatarColor: color });
    // On success this page unmounts, so only update state on failure.
    if (!response.ok) {
      setServerError(response.error);
      setSubmitting(false);
    }
  }

  const showNameError = touched && nameError;

  return (
    <div className="signup">
      <div className="signup__toolbar">
        <ConnectionStatus />
        <ThemeSelector />
      </div>

      <main className="signup__card">
        <div className="signup__brand">
          <Logo size={40} showName={false} />
          <h1 className="signup__title">Join Pulse</h1>
          <p className="signup__subtitle">Pick a name and an avatar to enter the global chat.</p>
        </div>

        {notice && (
          <p className="notice" role="status">
            <Info size={16} aria-hidden="true" />
            {notice}
          </p>
        )}

        <div className="signup__preview" aria-live="polite">
          <Avatar avatar={avatar} color={color} size={64} label="Your avatar preview" />
          <span className={`signup__preview-name ${cleanName ? '' : 'signup__preview-name--empty'}`}>
            {cleanName || 'Your name'}
          </span>
        </div>

        <form className="signup__form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <div className="field__label-row">
              <label htmlFor="display-name" className="field__label">
                Display name
              </label>
              <span className="field__counter">
                {cleanName.length}/{NAME_MAX_LENGTH}
              </span>
            </div>
            <input
              id="display-name"
              className={`input ${showNameError ? 'input--invalid' : ''}`}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setServerError(null);
              }}
              onBlur={() => setTouched(true)}
              maxLength={NAME_MAX_LENGTH + 4}
              placeholder="e.g. Alex"
              autoComplete="nickname"
              autoFocus
              aria-invalid={Boolean(showNameError)}
              aria-describedby="display-name-error"
            />
            <p id="display-name-error" className="field__error">
              {showNameError || ''}
            </p>
          </div>

          <fieldset className="field">
            <legend className="field__label">Avatar</legend>
            <div className="avatar-grid" role="radiogroup" aria-label="Avatar icon">
              {AVATARS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={avatar === key}
                  aria-label={label}
                  title={label}
                  className={`avatar-option ${avatar === key ? 'avatar-option--selected' : ''}`}
                  style={{ '--avatar-color': color }}
                  onClick={() => setAvatar(key)}
                >
                  <Icon size={20} aria-hidden="true" />
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="field__label">Color</legend>
            <div className="color-grid" role="radiogroup" aria-label="Avatar color">
              {AVATAR_COLORS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={color === value}
                  aria-label={label}
                  title={label}
                  className={`color-swatch ${color === value ? 'color-swatch--selected' : ''}`}
                  style={{ '--swatch-color': value }}
                  onClick={() => setColor(value)}
                >
                  {color === value && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </fieldset>

          {serverError && (
            <p className="form-error" role="alert">
              <CircleAlert size={16} aria-hidden="true" />
              {serverError}
            </p>
          )}

          <button type="submit" className="button button--primary button--block" disabled={submitting || !isConnected}>
            {submitting ? (
              <>
                <LoaderCircle size={18} className="spin" aria-hidden="true" /> Joining
              </>
            ) : !isConnected ? (
              <>
                <LoaderCircle size={18} className="spin" aria-hidden="true" /> Connecting to server
              </>
            ) : (
              <>
                Join Chat <ArrowRight size={18} aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
