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
