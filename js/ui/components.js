/**
 * Reusable UI building blocks shared by ImmuneCheck views.
 * Every helper returns a real DOM element built through el()/icon().
 */

import { el, qs, qsa } from './dom.js';
import { icon } from './icons.js';

/* --------------------------------------------------------------------------
   Avatars and icon buttons
   -------------------------------------------------------------------------- */

/**
 * Compute 1-2 uppercase initials for a display name.
 */
export function initialsOf(name) {
  const parts = String(name === null || name === undefined ? '' : name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return '?';
  if (parts.length === 1) return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  const first = Array.from(parts[0])[0] || '';
  const last = Array.from(parts[parts.length - 1])[0] || '';
  return (first + last).toUpperCase();
}

function parseHexColor(value) {
  if (typeof value !== 'string') return null;
  const hex = value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    return {
      r: parseInt(hex[0] + hex[0], 16),
      g: parseInt(hex[1] + hex[1], 16),
      b: parseInt(hex[2] + hex[2], 16),
    };
  }
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }
  return null;
}

function readableTextColor(background) {
  const rgb = parseHexColor(background);
  if (!rgb) return '#ffffff';
  const linear = (channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * linear(rgb.r) + 0.7152 * linear(rgb.g) + 0.0722 * linear(rgb.b);
  return luminance > 0.5 ? '#10222c' : '#ffffff';
}

/**
 * Round initials avatar.
 * options: { size: 'sm'|'md'|'lg'|'xl', ring: boolean, label: string, className: string }
 */
export function avatar(name, color, options = {}) {
  const size = ['sm', 'md', 'lg', 'xl'].includes(options.size) ? options.size : 'md';
  const hasColor = typeof color === 'string' && color.trim() !== '';
  const classes = ['avatar', `avatar--${size}`];
  if (options.ring) classes.push('avatar--ring');
  if (options.className) classes.push(options.className);

  const attrs = {
    class: classes.join(' '),
    style: {
      backgroundColor: hasColor ? color : 'var(--primary)',
      color: hasColor ? readableTextColor(color) : 'var(--primary-ink)',
    },
    text: initialsOf(name),
  };

  if (options.label) {
    attrs.role = 'img';
    attrs['aria-label'] = String(options.label);
  } else {
    attrs['aria-hidden'] = 'true';
  }

  return el('span', attrs);
}

/**
 * Round icon-only control. Renders an anchor when options.href is given,
 * otherwise a type="button" button.
 * options: { href, onClick, className, id, disabled }
 */
export function iconButton(iconName, label, options = {}) {
  const classes = ['icon-btn'];
  if (options.className) classes.push(options.className);
  const attrs = {
    class: classes.join(' '),
    'aria-label': String(label || iconName),
    title: String(label || iconName),
  };

  if (options.href) {
    attrs.href = options.href;
    if (options.id) attrs.id = options.id;
    return el('a', attrs, [icon(iconName)]);
  }

  attrs.type = 'button';
  if (options.id) attrs.id = options.id;
  if (typeof options.onClick === 'function') attrs.onClick = options.onClick;
  if (options.disabled) attrs.disabled = true;
  return el('button', attrs, [icon(iconName)]);
}

/* --------------------------------------------------------------------------
   Top bar and status pills
   -------------------------------------------------------------------------- */

/**
 * Light-blue screen header.
 * options: { title, subtitle, left, right, center, className }
 * `left`/`right` are nodes (usually iconButton() results), `center` replaces
 * the default title/subtitle heading.
 */
export function topBar(options = {}) {
  const { title = '', subtitle = '', left = null, right = null, center = null, className = '' } = options;
  const heading = center || el('div', { class: 'topbar-heading' }, [
    el('h1', { class: 'topbar-title', text: String(title) }),
    subtitle ? el('p', { class: 'topbar-subtitle', text: String(subtitle) }) : null,
  ]);

  return el('header', { class: ['topbar', className].filter(Boolean).join(' ') }, [
    el('div', { class: 'topbar-left' }, left ? [left] : []),
    el('div', { class: 'topbar-center' }, [heading]),
    el('div', { class: 'topbar-right' }, right ? [right] : []),
  ]);
}

const STATUS_META = {
  expired: { tone: 'red', label: 'Expired' },
  soon: { tone: 'amber', label: 'Expires soon' },
  ok: { tone: 'green', label: 'Up to date' },
  unknown: { tone: 'gray', label: 'Unknown' },
  missing: { tone: 'red', label: 'Missing' },
  covered: { tone: 'green', label: 'Covered' },
};

const PILL_TONES = ['red', 'amber', 'green', 'gray', 'blue'];

/**
 * Coloured status pill. Accepts a status object ({ code, tone, label }) or
 * a status code string ('expired' | 'soon' | 'ok' | 'unknown' | 'missing').
 */
export function statusPill(status, labelOverride = '') {
  let code = 'unknown';
  let tone = 'gray';
  let label = 'Unknown';

  if (typeof status === 'string') {
    code = status;
    const meta = STATUS_META[code] || STATUS_META.unknown;
    tone = meta.tone;
    label = meta.label;
  } else if (status && typeof status === 'object') {
    code = typeof status.code === 'string' ? status.code : 'unknown';
    const meta = STATUS_META[code] || STATUS_META.unknown;
    tone = PILL_TONES.includes(status.tone) ? status.tone : meta.tone;
    label = typeof status.label === 'string' && status.label ? status.label : meta.label;
  }

  const safeTone = PILL_TONES.includes(tone) ? tone : 'gray';
  const text = labelOverride ? String(labelOverride) : label;

  return el('span', { class: `pill pill--${safeTone}`, dataset: { status: code } }, [
    el('span', { class: 'pill-dot', 'aria-hidden': 'true' }),
    el('span', { text }),
  ]);
}

/* --------------------------------------------------------------------------
   Section headers, notices and stat chips
   -------------------------------------------------------------------------- */

/**
 * Heading row for a section of content.
 * options: { subtitle, action, className, id }
 */
export function sectionHeader(title, options = {}) {
  const { subtitle = '', action = null, className = '', id } = options;
  const heading = el('h2', { class: 'section-title', id, text: String(title) });
  return el('div', { class: ['section-header', className].filter(Boolean).join(' ') }, [
    el('div', { class: 'section-header-main' }, [
      heading,
      subtitle ? el('p', { class: 'section-subtitle', text: String(subtitle) }) : null,
    ]),
    action || null,
  ]);
}

const NOTICE_META = {
  info: { icon: 'info' },
  success: { icon: 'check' },
  warning: { icon: 'alert' },
  error: { icon: 'alert' },
};

/**
 * Inline informational banner. Error notices are announced as alerts.
 * options: { role, className, title }
 */
export function notice(message, tone = 'info', options = {}) {
  const safeTone = Object.prototype.hasOwnProperty.call(NOTICE_META, tone) ? tone : 'info';
  const meta = NOTICE_META[safeTone];
  const attrs = {
    class: ['notice', `notice--${safeTone}`, options.className || ''].filter(Boolean).join(' '),
  };
  const role = options.role !== undefined ? options.role : safeTone === 'error' ? 'alert' : null;
  if (role) attrs.role = role;

  const body = typeof message === 'string' || typeof message === 'number'
    ? el('p', { text: String(message) })
    : message;

  return el('div', attrs, [icon(meta.icon), body || null]);
}

/**
 * Compact summary statistic card used above lists.
 */
export function statChip(label, value, tone = '') {
  const safeTone = ['red', 'amber', 'green', 'gray'].includes(tone) ? `stat--${tone}` : '';
  return el('div', { class: ['stat', safeTone].filter(Boolean).join(' ') }, [
    el('span', { class: 'stat-value', text: String(value) }),
    el('span', { class: 'stat-label', text: String(label) }),
  ]);
}

/* --------------------------------------------------------------------------
   Empty states
   -------------------------------------------------------------------------- */

/**
 * Friendly placeholder shown when a list or screen has no data yet.
 * options: { iconName, title, message, action, className }
 */
export function emptyState(options = {}) {
  const { iconName = 'info', title = '', message = '', action = null, className = '' } = options;
  return el('div', { class: ['empty-state', className].filter(Boolean).join(' ') }, [
    el('div', { class: 'empty-icon', 'aria-hidden': 'true' }, [icon(iconName)]),
    title ? el('h3', { class: 'empty-title', text: String(title) }) : null,
    message ? el('p', { class: 'empty-text', text: String(message) }) : null,
    action || null,
  ]);
}
