'use client';

import { useEffect } from 'react';

/**
 * Registers the service worker of the website after the page has loaded. Never in the
 * desktop and Android apps, where a cache would hide the files of an updated version.
 */
export function Offline() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || '__TAURI_INTERNALS__' in window) return;
    if (!('serviceWorker' in navigator)) return;
    // Storing the whole site takes about 3 MB
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Private windows can refuse it: the site works, only not offline
      });
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);
  return null;
}
