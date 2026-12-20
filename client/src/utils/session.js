// The session token lives in sessionStorage: it survives a page refresh,
// but each new tab or browser session starts fresh.

const KEY = 'pulse.session';

export function getSessionToken() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveSessionToken(token) {
  try {
    sessionStorage.setItem(KEY, token);
  } catch {
    // Storage can be unavailable (private mode); the session then lasts until refresh.
  }
}

export function clearSessionToken() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
