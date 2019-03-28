/**
 * DOM helpers shared by every ImmuneCheck view.
 *
 * Nodes are built with real DOM APIs so any user-provided text is inserted
 * via textContent and is never parsed as HTML.
 */

const BOOLEAN_ATTRS = new Set([
  'required',
  'disabled',
  'readonly',
  'checked',
  'selected',
  'multiple',
  'hidden',
  'novalidate',
  'autofocus',
]);

function toClassString(value) {
  if (!value) return '';
  if (Array.isArray(value)) {
    return value
      .map((part) => toClassString(part))
      .filter(Boolean)
      .join(' ');
  }
  return String(value).trim();
}

function isNode(value) {
  return Boolean(value) && typeof value === 'object' && typeof value.nodeType === 'number';
}

function appendChildren(parent, children) {
  if (children === null || children === undefined || children === false || children === true) {
    return;
  }
  if (Array.isArray(children)) {
    children.forEach((child) => appendChildren(parent, child));
    return;
  }
  if (isNode(children)) {
    parent.appendChild(children);
    return;
  }
  if (typeof children === 'string' || typeof children === 'number' || typeof children === 'bigint') {
    parent.appendChild(document.createTextNode(String(children)));
  }
}

/**
 * Create an element.
 *
 * Supported attrs:
 * - class, id, text
 * - any regular attribute (href, type, value, placeholder, required, disabled,
 *   for, min, max, maxlength, name, autocomplete, title, role, aria-*, data-*)
 * - dataset object (assigned to node.dataset), style object or string
 * - event handlers such as onClick, onInput, onChange, onSubmit
 * - children: string | Node | nested array of either
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  const options = attrs && typeof attrs === 'object' ? attrs : {};
  const classes = [];
  const postProps = {};
  const tagName = String(tag).toLowerCase();

  Object.keys(options).forEach((key) => {
    const value = options[key];
    if (value === null || value === undefined || value === false) return;

    if (key === 'class') {
      const cls = toClassString(value);
      if (cls) classes.push(cls);
      return;
    }

    if (key === 'text') return; // applied after attributes below

    if (key === 'dataset') {
      if (typeof value === 'object') {
        Object.keys(value).forEach((dataKey) => {
          if (value[dataKey] !== null && value[dataKey] !== undefined) {
            node.dataset[dataKey] = String(value[dataKey]);
          }
        });
      }
      return;
    }

    if (key === 'style') {
      if (typeof value === 'string') {
        node.setAttribute('style', value);
      } else if (typeof value === 'object') {
        Object.keys(value).forEach((prop) => {
          if (value[prop] === null || value[prop] === undefined) return;
          if (prop.startsWith('--')) {
            node.style.setProperty(prop, String(value[prop]));
          } else {
            node.style[prop] = value[prop];
          }
        });
      }
      return;
    }

    if (key === 'value' || key === 'checked' || key === 'selected') {
      postProps[key] = value;
      return;
    }

    if (/^on[a-z]/i.test(key) && typeof value === 'function') {
      const eventName = key.slice(2).toLowerCase();
      node.addEventListener(eventName, value);
      return;
    }

    if (BOOLEAN_ATTRS.has(key.toLowerCase())) {
      if (value) {
        node.setAttribute(key.toLowerCase(), '');
        const prop = key.toLowerCase() === 'readonly' ? 'readOnly' : key;
        try {
          node[prop] = true;
        } catch (error) {
          /* property not writable on this element; attribute is enough */
        }
      }
      return;
    }

    if (key === 'for') {
      node.setAttribute('for', String(value));
      return;
    }

    node.setAttribute(key, value === true ? '' : String(value));
  });

  if (classes.length > 0) {
    node.setAttribute('class', classes.join(' '));
  }

  if (options.text !== null && options.text !== undefined) {
    node.textContent = String(options.text);
  }

  appendChildren(node, children);

  // Apply live form state after children exist so <select> options are present.
  if ('value' in postProps) {
    if (tagName === 'select' || tagName === 'input' || tagName === 'textarea' || tagName === 'option') {
      node.value = String(postProps.value);
    } else {
      node.setAttribute('value', String(postProps.value));
    }
  }
  if ('checked' in postProps) node.checked = Boolean(postProps.checked);
  if ('selected' in postProps) node.selected = Boolean(postProps.selected);

  return node;
}

/**
 * Remove every child of a node and return the node for chaining.
 */
export function clear(node) {
  if (!node) return node;
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
  return node;
}

/**
 * Query a single element.
 */
export function qs(selector, root = document) {
  if (!root || typeof root.querySelector !== 'function') return null;
  return root.querySelector(selector);
}

/**
 * Query all matching elements as a real array.
 */
export function qsa(selector, root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  return Array.from(root.querySelectorAll(selector));
}

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escape a value for safe interpolation into HTML strings.
 * Views should still prefer textContent / el() for user-provided data.
 */
export function escapeHTML(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}
