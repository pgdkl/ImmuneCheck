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

/* --------------------------------------------------------------------------
   Form fields
   -------------------------------------------------------------------------- */

function toOptionNode(choice) {
  if (choice === null || choice === undefined || choice === false) return null;
  if (typeof choice === 'string' || typeof choice === 'number') {
    return el('option', { value: String(choice), text: String(choice) });
  }
  const value = choice.value !== undefined && choice.value !== null ? choice.value : choice.label;
  const label = choice.label !== undefined && choice.label !== null ? choice.label : value;
  return el('option', {
    value: String(value === undefined || value === null ? '' : value),
    text: String(label === undefined || label === null ? '' : label),
    disabled: Boolean(choice.disabled),
    selected: Boolean(choice.selected),
  });
}

function buildOptionNodes(choices, placeholder) {
  const nodes = [];
  if (placeholder) nodes.push(el('option', { value: '', text: String(placeholder) }));
  if (!Array.isArray(choices)) return nodes;

  choices.forEach((choice) => {
    if (!choice) return;
    if (Array.isArray(choice.options)) {
      const groupLabel = choice.group || choice.label || '';
      const children = choice.options.map(toOptionNode).filter(Boolean);
      if (children.length > 0) {
        nodes.push(el('optgroup', { label: String(groupLabel) }, children));
      }
      return;
    }
    const option = toOptionNode(choice);
    if (option) nodes.push(option);
  });

  return nodes;
}

/**
 * Accessible labelled form control with hint and inline error slot.
 *
 * Supports text-like inputs, textareas and selects. For selects pass
 * `options: [{ value, label }]` or grouped `{ group, options: [...] }`.
 * The returned wrapper exposes `.control` and `.errorEl` references.
 */
export function field(options = {}) {
  const {
    id,
    label = '',
    type = 'text',
    control: controlOption,
    name,
    value = '',
    placeholder = '',
    autocomplete,
    required = false,
    disabled = false,
    readonly = false,
    hint = '',
    error = '',
    iconName = '',
    min,
    max,
    maxlength,
    minlength,
    step,
    inputmode,
    pattern,
    rows,
    spellcheck,
    className = '',
    options: choices = null,
  } = options;

  if (!id) throw new Error('field() requires an id option');

  const fieldName = name || id;
  const controlType = controlOption || (type === 'textarea' ? 'textarea' : type === 'select' ? 'select' : 'input');
  const stringValue = value === null || value === undefined ? '' : String(value);

  const describedBy = [];
  if (hint) describedBy.push(`${id}-hint`);
  describedBy.push(`${id}-error`);

  const common = {
    id,
    name: fieldName,
    class: 'input',
    required: Boolean(required),
    disabled: Boolean(disabled),
    readonly: Boolean(readonly),
    'aria-describedby': describedBy.join(' '),
    'aria-invalid': error ? 'true' : 'false',
  };

  let control;
  if (controlType === 'select') {
    control = el('select', { ...common, autocomplete, value: stringValue }, buildOptionNodes(choices, placeholder));
  } else if (controlType === 'textarea') {
    control = el('textarea', {
      ...common,
      placeholder,
      autocomplete,
      maxlength,
      minlength,
      rows,
      spellcheck,
    }, stringValue);
  } else {
    const inputType = typeof type === 'string' && type !== 'select' && type !== 'textarea' ? type : 'text';
    control = el('input', {
      ...common,
      type: inputType,
      placeholder,
      autocomplete,
      value: stringValue,
      min,
      max,
      maxlength,
      minlength,
      step,
      inputmode,
      pattern,
      spellcheck,
    });
  }

  const hasIcon = Boolean(iconName) && controlType === 'input';
  const labelNode = label
    ? el('label', { class: 'field-label', for: id }, [
      el('span', { text: String(label) }),
      required ? el('span', { class: 'field-req', 'aria-hidden': 'true', text: '*' }) : null,
    ])
    : null;

  const controlWrap = el('div', { class: ['field-control', hasIcon ? 'field-control--icon' : ''].filter(Boolean).join(' ') }, [
    hasIcon ? el('span', { class: 'field-icon', 'aria-hidden': 'true' }, [icon(iconName)]) : null,
    control,
  ]);

  const hintNode = hint
    ? el('p', { class: 'field-hint', id: `${id}-hint`, text: String(hint) })
    : null;

  const errorNode = el('p', {
    class: 'field-error',
    id: `${id}-error`,
    'data-error-for': fieldName,
    'aria-live': 'polite',
    'aria-atomic': 'true',
    text: error ? String(error) : '',
  });

  const wrapper = el('div', {
    class: ['field', error ? 'field--invalid' : '', className].filter(Boolean).join(' '),
    dataset: { field: fieldName },
  }, [labelNode, controlWrap, hintNode, errorNode]);

  wrapper.control = control;
  wrapper.errorEl = errorNode;

  // Clear stale validation messages as soon as the user corrects the field.
  const clearIfInvalid = () => {
    if (wrapper.classList.contains('field--invalid')) setFieldError(wrapper, '');
  };
  control.addEventListener('input', clearIfInvalid);
  control.addEventListener('change', clearIfInvalid);

  return wrapper;
}

/* --------------------------------------------------------------------------
   Inline validation helpers
   -------------------------------------------------------------------------- */

/**
 * Show or clear the inline error of a field() wrapper.
 */
export function setFieldError(fieldEl, message = '') {
  if (!fieldEl) return;
  const text = message ? String(message) : '';
  const errorEl = fieldEl.errorEl || qs('.field-error', fieldEl);
  const control = fieldEl.control || qs('.input', fieldEl);
  if (errorEl) errorEl.textContent = text;
  if (control) control.setAttribute('aria-invalid', text ? 'true' : 'false');
  fieldEl.classList.toggle('field--invalid', Boolean(text));
}

/**
 * Clear every inline error inside a form.
 */
export function clearFormErrors(formEl) {
  if (!formEl) return;
  qsa('.field', formEl).forEach((fieldEl) => setFieldError(fieldEl, ''));
}

/**
 * Apply an { fieldName: message } map to matching fields inside a form.
 * Returns the entries that did not match any field (e.g. { form: '...' }).
 */
export function setFormErrors(formEl, errors = {}) {
  const remaining = { ...(errors || {}) };
  if (!formEl) return remaining;

  qsa('.field', formEl).forEach((fieldEl) => {
    const control = fieldEl.control || qs('.input', fieldEl);
    const key = (control && (control.name || control.id)) || fieldEl.dataset.field;
    const message = key && Object.prototype.hasOwnProperty.call(remaining, key) ? remaining[key] : '';
    setFieldError(fieldEl, message || '');
    if (message) delete remaining[key];
  });

  return remaining;
}

/* --------------------------------------------------------------------------
   Confirmation dialog
   -------------------------------------------------------------------------- */

/**
 * Promise-based confirmation modal.
 * options: { title, message, confirmLabel, cancelLabel, tone: 'danger'|'primary' }
 * Resolves true when confirmed and false when cancelled, dismissed with
 * Escape or closed by clicking the backdrop. Focus is trapped inside the
 * dialog and returned to the previously focused element on close.
 */
export function confirmDialog(options = {}) {
  return new Promise((resolve) => {
    const {
      title = 'Are you sure?',
      message = '',
      confirmLabel = 'Confirm',
      cancelLabel = 'Cancel',
      tone = 'danger',
    } = options;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    let settled = false;

    const titleId = `confirm-title-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
    const descId = `${titleId}-desc`;

    const cancelBtn = el('button', {
      type: 'button',
      class: 'btn btn-secondary',
      text: String(cancelLabel),
    });
    const confirmBtn = el('button', {
      type: 'button',
      class: `btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`,
      text: String(confirmLabel),
    });

    const modal = el('div', {
      class: 'modal',
      role: 'alertdialog',
      'aria-modal': 'true',
      'aria-labelledby': titleId,
      'aria-describedby': message ? descId : null,
    }, [
      el('div', { class: 'modal-icon', 'aria-hidden': 'true' }, [icon(tone === 'danger' ? 'alert' : 'info')]),
      el('h2', { class: 'modal-title', id: titleId, text: String(title) }),
      message ? el('p', { class: 'modal-text', id: descId, text: String(message) }) : null,
      el('div', { class: 'modal-actions' }, [cancelBtn, confirmBtn]),
    ]);

    const overlay = el('div', {
      class: 'modal-backdrop',
      onClick: (event) => {
        if (event.target === overlay) close(false);
      },
    }, [modal]);

    function getFocusable() {
      return qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
        .filter((node) => !node.disabled && node.getAttribute('aria-hidden') !== 'true');
    }

    function onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        close(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const current = items.indexOf(document.activeElement);
      let nextIndex;
      if (event.shiftKey) {
        nextIndex = current <= 0 ? items.length - 1 : current - 1;
      } else {
        nextIndex = current === items.length - 1 || current === -1 ? 0 : current + 1;
      }
      event.preventDefault();
      items[nextIndex].focus();
    }

    function close(result) {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKeydown, true);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      document.body.style.overflow = previousOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
        try {
          previousFocus.focus({ preventScroll: true });
        } catch (error) {
          previousFocus.focus();
        }
      }
      resolve(result);
    }

    cancelBtn.addEventListener('click', () => close(false));
    confirmBtn.addEventListener('click', () => close(true));

    document.addEventListener('keydown', onKeydown, true);
    document.body.style.overflow = 'hidden';
    document.body.appendChild(overlay);

    // Focus the least destructive option first so Enter never deletes by accident.
    cancelBtn.focus();
  });
}
