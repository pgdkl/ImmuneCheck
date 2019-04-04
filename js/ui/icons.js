/**
 * Inline SVG icon set for ImmuneCheck.
 *
 * Every icon is a 24x24 stroke glyph drawn with currentColor so it inherits
 * the surrounding text colour. Unknown names fall back to a small dot.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const DOT_ICON = [
  ['circle', { cx: 12, cy: 12, r: 3, fill: 'currentColor', stroke: 'none' }],
];

const ICONS = {
  /* Navigation and primary tabs */
  menu: [
    ['path', { d: 'M4 6h16' }],
    ['path', { d: 'M4 12h16' }],
    ['path', { d: 'M4 18h16' }],
  ],
  home: [
    ['path', { d: 'M3 10.5 12 3l9 7.5' }],
    ['path', { d: 'M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5' }],
    ['path', { d: 'M9.5 21v-6h5v6' }],
  ],
  plane: [
    ['path', { d: 'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z' }],
  ],
  map: [
    ['path', { d: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z' }],
    ['path', { d: 'M9 4v14' }],
    ['path', { d: 'M15 6v14' }],
  ],
  user: [
    ['path', { d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' }],
    ['circle', { cx: 12, cy: 7, r: 4 }],
  ],
  bell: [
    ['path', { d: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9' }],
    ['path', { d: 'M13.73 21a2 2 0 0 1-3.46 0' }],
  ],

  /* Actions, chevrons and status glyphs */
  plus: [
    ['path', { d: 'M12 5v14' }],
    ['path', { d: 'M5 12h14' }],
  ],
  chevronRight: [
    ['path', { d: 'm9 18 6-6-6-6' }],
  ],
  chevronLeft: [
    ['path', { d: 'm15 18-6-6 6-6' }],
  ],
  chevronDown: [
    ['path', { d: 'm6 9 6 6 6-6' }],
  ],
  search: [
    ['circle', { cx: 11, cy: 11, r: 7 }],
    ['path', { d: 'm21 21-4.3-4.3' }],
  ],
  calendar: [
    ['rect', { x: 3, y: 5, width: 18, height: 16, rx: 2 }],
    ['path', { d: 'M16 3v4' }],
    ['path', { d: 'M8 3v4' }],
    ['path', { d: 'M3 10h18' }],
  ],
  shield: [
    ['path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' }],
    ['path', { d: 'm9 12 2 2 4-4' }],
  ],
  alert: [
    ['path', { d: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }],
    ['path', { d: 'M12 9v4' }],
    ['circle', { cx: 12, cy: 17, r: 1, fill: 'currentColor', stroke: 'none' }],
  ],
  check: [
    ['path', { d: 'M20 6 9 17l-5-5' }],
  ],

  /* Records, account and data management */
  trash: [
    ['path', { d: 'M3 6h18' }],
    ['path', { d: 'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2' }],
    ['path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }],
    ['path', { d: 'M10 11v6' }],
    ['path', { d: 'M14 11v6' }],
  ],
  edit: [
    ['path', { d: 'M12 20h9' }],
    ['path', { d: 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z' }],
  ],
  close: [
    ['path', { d: 'M18 6 6 18' }],
    ['path', { d: 'm6 6 12 12' }],
  ],
  logout: [
    ['path', { d: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' }],
    ['path', { d: 'm16 17 5-5-5-5' }],
    ['path', { d: 'M21 12H9' }],
  ],
  globe: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { d: 'M3 12h18' }],
    ['path', { d: 'M12 3a14 14 0 0 1 4 9 14 14 0 0 1-4 9 14 14 0 0 1-4-9 14 14 0 0 1 4-9z' }],
  ],
  download: [
    ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
    ['path', { d: 'm7 10 5 5 5-5' }],
    ['path', { d: 'M12 15V3' }],
  ],
  upload: [
    ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
    ['path', { d: 'm17 8-5-5-5 5' }],
    ['path', { d: 'M12 3v12' }],
  ],
  refresh: [
    ['path', { d: 'M21 4v6h-6' }],
    ['path', { d: 'M3 20v-6h6' }],
    ['path', { d: 'M3.51 9a9 9 0 0 1 14.85-3.36L21 10' }],
    ['path', { d: 'M20.49 15A9 9 0 0 1 5.64 18.36L3 14' }],
  ],
  info: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'M12 16v-4' }],
    ['circle', { cx: 12, cy: 8, r: 1, fill: 'currentColor', stroke: 'none' }],
  ],
  lock: [
    ['rect', { x: 3, y: 11, width: 18, height: 11, rx: 2 }],
    ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }],
  ],
  mail: [
    ['rect', { x: 2, y: 4, width: 20, height: 16, rx: 2 }],
    ['path', { d: 'm22 6-10 7L2 6' }],
  ],
  clock: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { d: 'M12 7v5l3 2' }],
  ],
};

function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach((key) => node.setAttribute(key, String(attrs[key])));
  return node;
}

/**
 * Build an SVG icon element.
 *
 * @param {string} name - one of the glyph names defined in ICONS
 * @param {string} [className] - extra classes appended to the svg element
 * @returns {SVGSVGElement}
 */
export function icon(name, className = '') {
  const key = typeof name === 'string' ? name : '';
  const known = Object.prototype.hasOwnProperty.call(ICONS, key);
  const shapes = known ? ICONS[key] : DOT_ICON;
  const classes = ['icon', `icon-${known ? key : 'dot'}`, className].filter(Boolean).join(' ');

  const svg = svgEl('svg', {
    class: classes,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  shapes.forEach(([tag, attrs]) => {
    svg.appendChild(svgEl(tag, attrs));
  });

  return svg;
}
