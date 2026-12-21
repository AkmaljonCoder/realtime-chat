import { useSyncExternalStore } from 'react';

// A tiny router: the app only has two addresses, "/" (chat) and "/admin".

const NAVIGATE_EVENT = 'pulse:navigate';

function subscribe(onChange) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAVIGATE_EVENT, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAVIGATE_EVENT, onChange);
  };
}

/** The current URL path, for example "/admin". */
export function usePath() {
  return useSyncExternalStore(subscribe, () => window.location.pathname);
}

export function navigate(path) {
  if (window.location.pathname === path) return;
  window.history.pushState(null, '', path);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

export const isAdminPath = (path) => path === '/admin' || path.startsWith('/admin/');
