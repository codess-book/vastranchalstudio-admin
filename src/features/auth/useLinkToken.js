import { useEffect, useState } from 'react';

/**
 * The secret from an emailed link (/invite#token, /reset-password#token).
 * It is read once and then removed from the address bar, so it doesn't stay
 * in the browser history or get copied along with the address.
 */
export function useLinkToken() {
  const [token] = useState(() => window.location.hash.slice(1));
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
  }, []);
  return token;
}
