/**
 * ImmuneCheck application shell.
 *
 * Owns the hash router, auth guards, persistent state, view context actions,
 * bottom navigation, toast notifications, offline banner and service worker
 * registration. Views are pure functions that receive a context and return
 * an HTMLElement.
 */

import { OUTBREAKS } from './data/outbreaks.js';
import { createStore } from './core/store.js';
import {
  createUser,
  authenticateUser,
  normalizeEmail,
} from './core/auth.js';
import {
  MEMBER_COLORS,
  createMember,
  addRecord,
  updateRecord,
  removeRecord,
} from './core/records.js';
import {
  validateLogin,
  validateSignup,
  validateMemberInput,
  validateVaccinationInput,
} from './core/validation.js';
import { todayISO } from './core/dates.js';
import { getAllAlerts } from './core/outbreaks.js';
import { el, clear } from './ui/dom.js';
import { icon } from './ui/icons.js';

import { renderLogin } from './views/login.js';
import { renderSignup } from './views/signup.js';
import { renderFamily } from './views/family.js';
import { renderRecords } from './views/records.js';
import { renderAddVaccination } from './views/addVaccination.js';
import { renderAddMember } from './views/addMember.js';
import { renderTravel } from './views/travel.js';
import { renderDestination } from './views/destination.js';
import { renderMap } from './views/map.js';
import { renderAlerts } from './views/alerts.js';
import { renderProfile } from './views/profile.js';
import { renderSchedule } from './views/schedule.js';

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

/* --------------------------------------------------------------------------
   Hash routing
   -------------------------------------------------------------------------- */

const ROUTES = [
  { name: 'login', pattern: ['login'], view: renderLogin, access: 'guest', nav: null, title: () => 'Sign In' },
  { name: 'signup', pattern: ['signup'], view: renderSignup, access: 'guest', nav: null, title: () => 'Sign Up' },
  { name: 'family', pattern: ['family'], view: renderFamily, access: 'user', nav: 'family', title: () => 'My Records' },
  {
    name: 'records',
    pattern: ['member', ':id'],
    view: renderRecords,
    access: 'user',
    member: true,
    nav: 'family',
    title: (ctx) => (ctx.activeMember ? `${ctx.activeMember.name}'s Vaccinations` : 'Vaccinations'),
  },
  { name: 'addVaccination', pattern: ['member', ':id', 'add'], view: renderAddVaccination, access: 'user', member: true, nav: 'family', title: () => 'Add Vaccination' },
  { name: 'editVaccination', pattern: ['member', ':id', 'edit', ':recordId'], view: renderAddVaccination, access: 'user', member: true, nav: 'family', title: () => 'Edit Vaccination' },
  { name: 'addMember', pattern: ['add-member'], view: renderAddMember, access: 'user', nav: 'family', title: () => 'Add Family Member' },
  { name: 'travel', pattern: ['travel'], view: renderTravel, access: 'user', nav: 'travel', title: () => 'Travel' },
  { name: 'destination', pattern: ['travel', ':destinationId'], view: renderDestination, access: 'user', nav: 'travel', title: () => 'Destination' },
  { name: 'map', pattern: ['map'], view: renderMap, access: 'user', nav: 'map', title: () => 'Outbreak Map' },
  { name: 'alerts', pattern: ['alerts'], view: renderAlerts, access: 'user', nav: 'alerts', title: () => 'Alerts' },
  { name: 'profile', pattern: ['profile'], view: renderProfile, access: 'user', nav: 'profile', title: () => 'Profile & Settings' },
  { name: 'schedule', pattern: ['schedule'], view: renderSchedule, access: 'user', nav: 'profile', title: () => 'Routine Schedule' },
];

function normalizeHash(path) {
  let value = String(path === null || path === undefined ? '' : path).trim();
  if (!value) return '#/';
  if (value.startsWith('#')) value = value.slice(1);
  if (!value.startsWith('/')) value = `/${value}`;
  return `#${value}`;
}

function currentHash() {
  return window.location.hash || '';
}

function parseHash() {
  let raw = currentHash();
  if (raw.startsWith('#')) raw = raw.slice(1);
  if (!raw.startsWith('/')) raw = `/${raw}`;

  const queryIndex = raw.indexOf('?');
  const pathPart = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
  const queryPart = queryIndex >= 0 ? raw.slice(queryIndex + 1) : '';

  const segments = pathPart
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch (error) {
        return segment;
      }
    });

  return { path: `/${segments.join('/')}`, segments, query: new URLSearchParams(queryPart) };
}

function matchRoute(segments) {
  for (const route of ROUTES) {
    if (route.pattern.length !== segments.length) continue;
    const params = {};
    let matched = true;
    for (let index = 0; index < route.pattern.length; index += 1) {
      const part = route.pattern[index];
      if (part.startsWith(':')) {
        params[part.slice(1)] = segments[index];
      } else if (part !== segments[index]) {
        matched = false;
        break;
      }
    }
    if (matched) return { route, params };
  }
  return null;
}

/**
 * Make sure state.activeMemberId points at a member of the signed-in user.
 * Falls back to the first member and persists the repair.
 */
function ensureActiveMember() {
  const user = store.getCurrentUser(state);
  if (!user) return null;

  const members = Array.isArray(user.members) ? user.members : [];
  let member = store.getMemberById(user, state.activeMemberId);

  if (!member && members.length > 0) {
    member = members[0];
    if (state.activeMemberId !== member.id) {
      state.activeMemberId = member.id;
      store.save(state);
    }
  } else if (!member && state.activeMemberId !== null) {
    state.activeMemberId = null;
    store.save(state);
  }

  return member || null;
}

/* Replace the current history entry (used by guards) and re-render. */
function setHash(path) {
  const target = normalizeHash(path);
  if (currentHash() === target) {
    render();
    return;
  }
  try {
    window.history.replaceState(null, '', target);
  } catch (error) {
    window.location.hash = target;
    return;
  }
  render();
}

/**
 * Navigate to a route. Accepts '#/family' or '/family'. Adds a history entry
 * and lets the hashchange listener render; if already there, re-renders.
 */
function navigate(path) {
  const target = normalizeHash(path);
  if (currentHash() === target) {
    render();
    return target;
  }
  window.location.hash = target;
  return target;
}

/* --------------------------------------------------------------------------
   Bottom navigation
   -------------------------------------------------------------------------- */

const NAV_ITEMS = [
  { id: 'family', label: 'My Records', iconName: 'home', href: '#/family' },
  { id: 'travel', label: 'Travel', iconName: 'plane', href: '#/travel' },
  { id: 'map', label: 'Map', iconName: 'map', href: '#/map' },
  { id: 'alerts', label: 'Alerts', iconName: 'bell', href: '#/alerts' },
  { id: 'profile', label: 'Profile', iconName: 'user', href: '#/profile' },
];

/**
 * Active alert count for the Alerts tab badge: outbreak alerts for the user's
 * home country plus expiry reminders, each gated by the user's settings.
 */
function countActiveAlerts(user) {
  if (!user) return 0;
  const settings = user.settings && typeof user.settings === 'object' ? user.settings : {};
  const outbreakOn = typeof settings.outbreakAlerts === 'boolean' ? settings.outbreakAlerts : true;
  const expiryOn = typeof settings.expiryAlerts === 'boolean' ? settings.expiryAlerts : true;

  try {
    const result = getAllAlerts({
      outbreaks: OUTBREAKS,
      homeCountry: user.homeCountry,
      members: Array.isArray(user.members) ? user.members : [],
      nowISO: todayISO(),
    });
    if (!result) return 0;
    let count = 0;
    if (outbreakOn && Array.isArray(result.outbreakAlerts)) count += result.outbreakAlerts.length;
    if (expiryOn && Array.isArray(result.expiryAlerts)) count += result.expiryAlerts.length;
    return count;
  } catch (error) {
    console.error('Could not count alerts:', error);
    return 0;
  }
}

function renderBottomNav(activeId, user) {
  clear(navRoot);
  const alertCount = countActiveAlerts(user);

  NAV_ITEMS.forEach((item) => {
    const attrs = { class: 'bottom-nav-item', href: item.href };
    if (item.id === activeId) attrs['aria-current'] = 'page';

    const iconWrap = el('span', { class: 'bottom-nav-icon' }, [icon(item.iconName)]);
    if (item.id === 'alerts' && alertCount > 0) {
      iconWrap.appendChild(el('span', {
        class: 'bottom-nav-badge',
        'aria-hidden': 'true',
        text: alertCount > 99 ? '99+' : String(alertCount),
      }));
      attrs['aria-label'] = `Alerts, ${alertCount} active ${alertCount === 1 ? 'alert' : 'alerts'}`;
    }

    navRoot.appendChild(el('a', attrs, [
      iconWrap,
      el('span', { class: 'bottom-nav-label', text: item.label }),
    ]));
  });

  navRoot.hidden = false;
  toastRegion.classList.add('toast-region--raised');
}

function hideBottomNav() {
  navRoot.hidden = true;
  clear(navRoot);
  toastRegion.classList.remove('toast-region--raised');
}

/* --------------------------------------------------------------------------
   Actions (exposed to views as ctx.actions)
   -------------------------------------------------------------------------- */

function firstError(errors, fallback) {
  if (errors && typeof errors === 'object') {
    const messages = Object.values(errors).filter((value) => typeof value === 'string' && value.trim());
    if (messages.length > 0) return messages[0];
  }
  return fallback;
}

function cleanString(value) {
  return String(value === null || value === undefined ? '' : value);
}

function firstNameOf(name) {
  return cleanString(name).trim().split(/\s+/)[0] || '';
}

const FALLBACK_MEMBER_COLORS = ['#5eb5df', '#f6a04d', '#8e7dff', '#3fbf8f', '#ef6f9b', '#4d8fd6'];

function pickMemberColor(members) {
  const palette = Array.isArray(MEMBER_COLORS) && MEMBER_COLORS.length > 0
    ? MEMBER_COLORS
    : FALLBACK_MEMBER_COLORS;
  const list = Array.isArray(members) ? members : [];
  const used = new Set(list.map((member) => cleanString(member && member.color).toLowerCase()));
  const free = palette.find((color) => !used.has(String(color).toLowerCase()));
  if (free) return free;
  return palette[list.length % palette.length];
}

function replaceMember(user, updatedMember) {
  user.members = (Array.isArray(user.members) ? user.members : [])
    .map((member) => (member.id === updatedMember.id ? updatedMember : member));
}

const actions = {
  async login(email, password) {
    const input = {
      email: cleanString(email).trim(),
      password: cleanString(password),
    };

    const check = validateLogin(input);
    if (!check || !check.valid) {
      return {
        ok: false,
        error: firstError(check && check.errors, 'Please check your email and password.'),
      };
    }

    let user = null;
    try {
      user = await authenticateUser(
        Array.isArray(state.users) ? state.users : [],
        input.email,
        input.password
      );
    } catch (error) {
      console.error('Sign in failed:', error);
      return { ok: false, error: 'We could not sign you in right now. Please try again.' };
    }

    if (!user) {
      return {
        ok: false,
        error: 'Incorrect email or password. Try the demo account if you are exploring the prototype.',
      };
    }

    state.session = { userId: user.id };
    const members = Array.isArray(user.members) ? user.members : [];
    state.activeMemberId = members[0] ? members[0].id : null;
    store.save(state);

    const firstName = firstNameOf(user.name);
    toast(firstName ? `Welcome back, ${firstName}!` : 'Welcome back!', 'success');
    navigate('/family');
    return { ok: true };
  },

  logout() {
    state.session = null;
    state.activeMemberId = null;
    store.save(state);
    toast('You have been signed out.', 'info');
    navigate('/login');
    return { ok: true };
  },

  async signup(input = {}) {
    const data = input && typeof input === 'object' ? input : {};
    const name = cleanString(data.name).trim();
    const email = cleanString(data.email).trim();
    const password = cleanString(data.password);
    const confirmPassword = cleanString(data.confirmPassword);
    const homeCountry = cleanString(data.homeCountry).trim() || 'Canada';

    const check = validateSignup({ name, email, password, confirmPassword });
    const errors = { ...((check && check.errors) || {}) };

    if (!errors.email) {
      const normalized = normalizeEmail(email);
      const taken = (Array.isArray(state.users) ? state.users : [])
        .some((user) => normalizeEmail(user.email) === normalized);
      if (taken) {
        errors.email = 'An account with this email already exists. Try signing in instead.';
      }
    }

    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    let user;
    try {
      user = await createUser({
        name,
        email: normalizeEmail(email),
        password,
        homeCountry,
      });
    } catch (error) {
      console.error('Account creation failed:', error);
      return {
        ok: false,
        errors: { form: 'We could not create your account right now. Please try again.' },
      };
    }

    state.users = [...(Array.isArray(state.users) ? state.users : []), user];
    state.session = { userId: user.id };
    const members = Array.isArray(user.members) ? user.members : [];
    state.activeMemberId = members[0] ? members[0].id : null;
    store.save(state);

    const firstName = firstNameOf(user.name);
    toast(firstName ? `Welcome to ImmuneCheck, ${firstName}!` : 'Welcome to ImmuneCheck!', 'success');
    navigate('/family');
    return { ok: true };
  },

  selectMember(memberId) {
    const user = store.getCurrentUser(state);
    if (!user) return { ok: false, error: 'Please sign in first.' };
    const member = store.getMemberById(user, memberId);
    if (!member) return { ok: false, error: 'That family member could not be found.' };

    state.activeMemberId = member.id;
    store.save(state);
    navigate(`/member/${encodeURIComponent(member.id)}`);
    return { ok: true, member };
  },

  addMember(input = {}) {
    const user = store.getCurrentUser(state);
    if (!user) return { ok: false, errors: { form: 'Please sign in first.' } };

    const data = input && typeof input === 'object' ? input : {};
    const payload = {
      name: cleanString(data.name).trim(),
      relationship: cleanString(data.relationship).trim(),
    };

    const check = validateMemberInput(payload);
    if (!check || !check.valid) {
      return {
        ok: false,
        errors: (check && check.errors) || { form: 'Please check the family member details.' },
      };
    }

    let member;
    try {
      member = createMember({
        name: payload.name,
        relationship: payload.relationship,
        color: pickMemberColor(user.members),
      });
    } catch (error) {
      console.error('Could not create member:', error);
      return { ok: false, errors: { form: 'We could not add this family member. Please try again.' } };
    }

    user.members = [...(Array.isArray(user.members) ? user.members : []), member];
    if (!state.activeMemberId) state.activeMemberId = member.id;
    store.save(state);
    render();
    return { ok: true, member };
  },

  removeMember(memberId) {
    const user = store.getCurrentUser(state);
    if (!user) return { ok: false, error: 'Please sign in first.' };
    const member = store.getMemberById(user, memberId);
    if (!member) return { ok: false, error: 'That family member could not be found.' };

    user.members = (Array.isArray(user.members) ? user.members : [])
      .filter((item) => item.id !== memberId);
    if (state.activeMemberId === memberId) {
      state.activeMemberId = user.members[0] ? user.members[0].id : null;
    }
    store.save(state);
    render();
    return { ok: true };
  },

  addVaccination(memberId, data = {}) {
    const user = store.getCurrentUser(state);
    if (!user) return { ok: false, errors: { form: 'Please sign in first.' } };
    const member = store.getMemberById(user, memberId);
    if (!member) return { ok: false, errors: { form: 'That family member could not be found.' } };

    const input = data && typeof data === 'object' ? data : {};
    const payload = {
      vaccineId: cleanString(input.vaccineId),
      administeredOn: cleanString(input.administeredOn).trim(),
    };

    const check = validateVaccinationInput(payload, todayISO());
    if (!check || !check.valid) {
      return {
        ok: false,
        errors: (check && check.errors) || { form: 'Please check the vaccination details.' },
      };
    }

    const notes = cleanString(input.notes).trim().slice(0, 300);

    let updated;
    try {
      updated = addRecord(member, {
        vaccineId: payload.vaccineId,
        administeredOn: payload.administeredOn,
        notes,
      });
    } catch (error) {
      console.error('Could not add vaccination:', error);
      return { ok: false, errors: { form: 'We could not save this vaccination. Please try again.' } };
    }

    replaceMember(user, updated);
    store.save(state);
    render();
    const records = Array.isArray(updated.records) ? updated.records : [];
    return { ok: true, record: records[records.length - 1] || null };
  },

  updateVaccination(memberId, recordId, data = {}) {
    const user = store.getCurrentUser(state);
    if (!user) return { ok: false, errors: { form: 'Please sign in first.' } };
    const member = store.getMemberById(user, memberId);
    if (!member) return { ok: false, errors: { form: 'That family member could not be found.' } };

    const existing = (Array.isArray(member.records) ? member.records : [])
      .find((record) => record.id === recordId);
    if (!existing) {
      return { ok: false, errors: { form: 'That vaccination record could not be found.' } };
    }

    const input = data && typeof data === 'object' ? data : {};
    const payload = {
      vaccineId: input.vaccineId === undefined || input.vaccineId === null
        ? cleanString(existing.vaccineId)
        : cleanString(input.vaccineId),
      administeredOn: (input.administeredOn === undefined || input.administeredOn === null
        ? cleanString(existing.administeredOn)
        : cleanString(input.administeredOn)).trim(),
    };

    const check = validateVaccinationInput(payload, todayISO());
    if (!check || !check.valid) {
      return {
        ok: false,
        errors: (check && check.errors) || { form: 'Please check the vaccination details.' },
      };
    }

    const notes = input.notes === undefined
      ? cleanString(existing.notes)
      : cleanString(input.notes).trim().slice(0, 300);

    let updated;
    try {
      updated = updateRecord(member, recordId, {
        vaccineId: payload.vaccineId,
        administeredOn: payload.administeredOn,
        notes,
      });
    } catch (error) {
      console.error('Could not update vaccination:', error);
      return { ok: false, errors: { form: 'We could not update this vaccination. Please try again.' } };
    }

    replaceMember(user, updated);
    store.save(state);
    render();
    return { ok: true };
  },

  removeVaccination(memberId, recordId) {
    const user = store.getCurrentUser(state);
    if (!user) return { ok: false, error: 'Please sign in first.' };
    const member = store.getMemberById(user, memberId);
    if (!member) return { ok: false, error: 'That family member could not be found.' };

    const hasRecord = (Array.isArray(member.records) ? member.records : [])
      .some((record) => record.id === recordId);
    if (!hasRecord) return { ok: false, error: 'That vaccination record could not be found.' };

    let updated;
    try {
      updated = removeRecord(member, recordId);
    } catch (error) {
      console.error('Could not remove vaccination:', error);
      return { ok: false, error: 'We could not delete this vaccination. Please try again.' };
    }

    replaceMember(user, updated);
    store.save(state);
    render();
    return { ok: true };
  },

  updateProfile(input = {}) {
    const user = store.getCurrentUser(state);
    if (!user) return { ok: false, errors: { form: 'Please sign in first.' } };

    const data = input && typeof input === 'object' ? input : {};
    const errors = {};

    const name = data.name === undefined
      ? cleanString(user.name)
      : cleanString(data.name).trim();
    if (!name) errors.name = 'Name is required.';
    else if (name.length > 60) errors.name = 'Name must be 60 characters or fewer.';

    const homeCountry = data.homeCountry === undefined
      ? cleanString(user.homeCountry)
      : cleanString(data.homeCountry).trim();
    if (!homeCountry) errors.homeCountry = 'Please choose a home country.';
    else if (homeCountry.length > 80) errors.homeCountry = 'Country name is too long.';

    if (Object.keys(errors).length > 0) return { ok: false, errors };

    const current = user.settings && typeof user.settings === 'object' ? user.settings : {};
    const incoming = data.settings && typeof data.settings === 'object' ? data.settings : {};
    const currentExpiry = typeof current.expiryAlerts === 'boolean' ? current.expiryAlerts : true;
    const currentOutbreak = typeof current.outbreakAlerts === 'boolean' ? current.outbreakAlerts : true;

    user.name = name;
    user.homeCountry = homeCountry;
    user.settings = {
      expiryAlerts: typeof incoming.expiryAlerts === 'boolean' ? incoming.expiryAlerts : currentExpiry,
      outbreakAlerts: typeof incoming.outbreakAlerts === 'boolean' ? incoming.outbreakAlerts : currentOutbreak,
    };

    store.save(state);
    render();
    return { ok: true };
  },

  importData(jsonText) {
    let result;
    try {
      result = store.importData(cleanString(jsonText));
    } catch (error) {
      console.error('Import failed:', error);
      return { ok: false, error: 'The data could not be read. Paste a valid ImmuneCheck export.' };
    }

    if (!result || !result.ok) {
      return { ok: false, error: (result && result.error) || 'The data could not be imported.' };
    }

    state = result.state;
    store.save(state);
    ensureActiveMember();
    render();
    return { ok: true };
  },

  resetDemo() {
    state = store.reset(todayISO());
    // Sign out of the restored demo family so the reset lands on #/login
    // instead of being redirected straight back to the protected routes.
    state.session = null;
    store.save(state);
    toast('Demo data restored. Sign in again or use the demo account.', 'success');
    navigate('/login');
    return { ok: true };
  },

  toast,
};

/* --------------------------------------------------------------------------
   Rendering
   -------------------------------------------------------------------------- */

function buildErrorScreen(user) {
  return el('section', { class: 'view' }, [
    el('div', { class: 'view-error', role: 'alert' }, [
      el('div', { class: 'view-error-icon', 'aria-hidden': 'true' }, [icon('alert')]),
      el('h1', { class: 'view-error-title', text: 'Something went wrong' }),
      el('p', {
        class: 'view-error-text',
        text: 'This screen could not be loaded. Your saved records are safe on this device.',
      }),
      el('a', {
        class: 'btn btn-primary',
        href: user ? '#/family' : '#/login',
        text: user ? 'Back to My Records' : 'Go to sign in',
      }),
    ]),
  ]);
}

function render() {
  const { segments, query } = parseHash();
  const user = store.getCurrentUser(state);
  const matched = matchRoute(segments);

  if (!matched) {
    setHash(user ? '/family' : '/login');
    return;
  }

  const { route } = matched;
  const params = { ...matched.params };
  // Destination detail views can read either param name.
  if (route.name === 'destination' && params.id === undefined) {
    params.id = params.destinationId;
  }

  // Auth guards
  if (route.access === 'guest' && user) {
    setHash('/family');
    return;
  }
  if (route.access === 'user' && !user) {
    setHash('/login');
    return;
  }

  // Member and record guards
  let activeMember = null;
  if (user) {
    if (route.member) {
      const member = store.getMemberById(user, params.id);
      if (!member) {
        setHash('/family');
        return;
      }
      if (state.activeMemberId !== member.id) {
        state.activeMemberId = member.id;
        store.save(state);
      }
      if (route.name === 'editVaccination') {
        const hasRecord = Array.isArray(member.records)
          && member.records.some((record) => record.id === params.recordId);
        if (!hasRecord) {
          setHash(`/member/${encodeURIComponent(member.id)}`);
          return;
        }
      }
      activeMember = member;
    } else {
      activeMember = ensureActiveMember();
    }
  }

  const ctx = {
    state,
    user,
    activeMember,
    params,
    query,
    actions,
    navigate,
  };

  const titleText = typeof route.title === 'function' ? route.title(ctx) : '';
  document.title = titleText ? `${titleText} · ImmuneCheck` : DEFAULT_DOCUMENT_TITLE;

  let viewNode;
  try {
    viewNode = route.view(ctx);
    if (!(viewNode instanceof Node)) {
      throw new Error(`View "${route.name}" did not return a DOM node.`);
    }
  } catch (error) {
    console.error(`Failed to render view "${route.name}":`, error);
    viewNode = buildErrorScreen(user);
  }

  clear(viewRoot);
  viewRoot.appendChild(viewNode);

  hideBottomNav();
  if (user) {
    if (viewNode.nodeType === 1) viewNode.classList.add('view--with-nav');
    renderBottomNav(route.nav, user);
  }

  window.scrollTo(0, 0);
  try {
    viewRoot.focus({ preventScroll: true });
  } catch (error) {
    /* Older browsers without focus options still work. */
  }
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

let booted = false;

function init() {
  if (booted) return;
  booted = true;
  mountShell();
  updateOfflineBanner();
  window.addEventListener('hashchange', render);
  registerServiceWorker();
  render();
}

init();
