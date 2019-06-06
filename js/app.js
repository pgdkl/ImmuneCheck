/**
 * ImmuneCheck application shell.
 *
 * Owns the hash router, auth guards, persistent state, view context actions,
 * bottom navigation, toast notifications, offline banner and service worker
 * registration. Views are pure functions that receive a context and return
 * an HTMLElement.
 */

import { createStore } from './core/store.js';
import { el, clear } from './ui/dom.js';
import { icon } from './ui/icons.js';

const DEFAULT_DOCUMENT_TITLE = 'ImmuneCheck — Vaccination Records & Travel Health';
const TOAST_DURATION = { info: 3400, success: 3400, error: 5200 };

/* --------------------------------------------------------------------------
   Persistent state
   -------------------------------------------------------------------------- */

const store = createStore(window.localStorage);
let state = store.load();

/* --------------------------------------------------------------------------
   App shell
   -------------------------------------------------------------------------- */

const root = document.getElementById('app') || document.body.appendChild(el('div', { id: 'app' }));

const offlineBanner = el('div', {
  class: 'offline-banner',
  id: 'offline-banner',
  role: 'status',
  'aria-live': 'polite',
  hidden: true,
}, [
  icon('info'),
  el('span', { text: "You're offline. Records are saved on this device." }),
]);

const viewRoot = el('main', { id: 'view', tabindex: '-1' });

const navRoot = el('nav', {
  class: 'bottom-nav',
  id: 'bottom-nav',
  'aria-label': 'Primary navigation',
  hidden: true,
});

const toastRegion = el('div', {
  class: 'toast-region',
  id: 'toast-region',
  role: 'region',
  'aria-label': 'Notifications',
  'aria-live': 'polite',
  'aria-atomic': 'false',
});

const shell = el('div', { class: 'app-shell' }, [offlineBanner, viewRoot, navRoot, toastRegion]);

function mountShell() {
  clear(root);
  root.appendChild(shell);
}

/* --------------------------------------------------------------------------
   Toasts
   -------------------------------------------------------------------------- */

/**
 * Show a transient notification. tone: 'info' | 'success' | 'error'.
 */
function toast(message, tone = 'info') {
  const safeTone = tone === 'success' || tone === 'error' ? tone : 'info';
  const text = String(message === null || message === undefined ? '' : message).trim();
  if (!text) return null;

  while (toastRegion.children.length >= 3) {
    toastRegion.removeChild(toastRegion.firstChild);
  }

  const iconName = safeTone === 'success' ? 'check' : safeTone === 'error' ? 'alert' : 'info';
  const node = el('div', {
    class: `toast toast--${safeTone}`,
    role: safeTone === 'error' ? 'alert' : 'status',
  }, [
    icon(iconName),
    el('span', { class: 'toast-message', text }),
  ]);

  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    node.classList.add('toast--leaving');
    window.setTimeout(() => {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 190);
  };

  node.addEventListener('click', remove);
  toastRegion.appendChild(node);
  window.setTimeout(remove, TOAST_DURATION[safeTone]);
  return node;
}

/* --------------------------------------------------------------------------
   Offline banner and service worker
   -------------------------------------------------------------------------- */

function updateOfflineBanner() {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  offlineBanner.hidden = !offline;
}

window.addEventListener('online', updateOfflineBanner);
window.addEventListener('offline', updateOfflineBanner);

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = navigator.serviceWorker.register('sw.js');
    if (registration && typeof registration.catch === 'function') {
      registration.catch(() => {});
    }
  } catch (error) {
    /* Service workers are an optional enhancement; ignore registration failures. */
  }
}
