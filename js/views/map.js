/**
 * Outbreak map view — route #/map.
 * Draws an inline SVG world map (equirectangular, viewBox 0 0 360 180,
 * x = lon + 180, y = 90 - lat) with risk-coloured markers for active outbreaks,
 * a legend, risk filter chips and risk-sorted outbreak cards below.
 * Data: OUTBREAKS, getActiveOutbreaks(), sortOutbreaksByRisk(), getVaccine().
 */
import { el, clear, qsa } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { OUTBREAKS } from '../data/outbreaks.js';
import { getVaccine } from '../data/vaccines.js';
import { formatDisplayDate } from '../core/dates.js';
import { getActiveOutbreaks, sortOutbreaksByRisk } from '../core/outbreaks.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const RISK_META = {
  high: { label: 'High risk', tone: 'red', iconName: 'alert' },
  medium: { label: 'Medium risk', tone: 'amber', iconName: 'bell' },
  low: { label: 'Low risk', tone: 'green', iconName: 'shield' },
};

const RISK_KEYS = ['high', 'medium', 'low'];

const STATUS_LABELS = {
  active: 'Active',
  monitoring: 'Monitoring',
  resolved: 'Resolved',
};

/* Very simplified continent silhouettes as [lon, lat] rings for an
   equirectangular projection: x = lon + 180, y = 90 - lat. */
const WORLD_LAND = [
  {
    id: 'north-america',
    points: [
      [-168, 66], [-162, 70], [-140, 70], [-128, 60], [-131, 54], [-124, 48],
      [-124, 40], [-117, 32], [-110, 30], [-105, 22], [-97, 16], [-92, 15],
      [-84, 10], [-78, 8], [-83, 12], [-88, 21], [-97, 22], [-97, 27],
      [-89, 29], [-82, 25], [-80, 32], [-75, 36], [-70, 42], [-66, 45],
      [-60, 47], [-56, 52], [-64, 60], [-78, 62], [-95, 68], [-115, 70],
      [-135, 69], [-155, 71],
    ],
  },
  {
    id: 'greenland',
    points: [
      [-50, 60], [-42, 60], [-20, 70], [-20, 82], [-45, 83], [-62, 78], [-58, 68],
    ],
  },
  {
    id: 'south-america',
    points: [
      [-80, 8], [-72, 12], [-62, 10], [-52, 4], [-44, -2], [-35, -6],
      [-39, -15], [-48, -26], [-58, -38], [-64, -44], [-68, -54], [-74, -52],
      [-73, -42], [-71, -30], [-70, -18], [-77, -12], [-81, -4],
    ],
  },
  {
    id: 'africa',
    points: [
      [-17, 15], [-16, 22], [-10, 32], [-5, 36], [10, 37], [20, 32],
      [32, 31], [35, 24], [43, 12], [51, 11], [41, -2], [40, -14],
      [35, -24], [26, -34], [18, -34], [12, -18], [9, -2], [5, 4],
      [-8, 5], [-13, 9],
    ],
  },
  {
    id: 'madagascar',
    points: [
      [49, -12], [50, -15], [47, -25], [44, -25], [43, -21], [46, -16],
    ],
  },
  {
    id: 'eurasia',
    points: [
      [-9, 37], [-9, 43], [-2, 43.5], [-4, 48], [2, 51], [5, 53], [8, 55],
      [10, 58], [5, 61], [12, 67], [20, 70], [28, 71], [40, 67], [55, 69],
      [70, 72], [90, 75], [105, 77], [130, 73], [160, 70], [178, 66],
      [170, 62], [162, 58], [155, 52], [140, 54], [135, 46], [130, 42],
      [128, 35], [122, 36], [121, 30], [115, 23], [108, 20], [105, 10],
      [100, 13], [100, 4], [98, 8], [97, 16], [92, 21], [88, 22], [80, 15],
      [77, 8], [72, 20], [67, 24], [57, 25], [59, 22], [53, 17], [45, 13],
      [43, 17], [39, 22], [35, 28], [34, 31], [36, 36], [30, 37], [27, 40],
      [24, 38], [20, 40], [15, 40], [12, 44], [8, 44], [3, 43], [0, 39],
      [-2, 37], [-6, 36],
    ],
  },
  {
    id: 'united-kingdom',
    points: [
      [-5, 50], [-5.5, 54], [-3, 58.5], [-1.5, 57], [0, 53], [1.5, 51],
    ],
  },
  {
    id: 'ireland',
    points: [
      [-10, 52], [-10, 55], [-6, 55], [-6, 52],
    ],
  },
  {
    id: 'iceland',
    points: [
      [-24, 64], [-14, 64], [-13, 66], [-22, 66.5],
    ],
  },
  {
    id: 'japan',
    points: [
      [130, 32], [132, 34], [136, 35], [140, 36], [141, 38], [142, 40],
      [145, 44], [141, 45], [140, 41], [138, 37], [135, 34], [131, 33],
    ],
  },
  {
    id: 'philippines',
    points: [
      [120, 18], [122, 17], [124, 13], [126, 9], [124, 6], [122, 7],
      [120, 12],
    ],
  },
  {
    id: 'sumatra',
    points: [
      [95, 5], [98, 3], [102, -2], [105, -6], [103, -5.5], [99, -1], [96, 3],
    ],
  },
  {
    id: 'java',
    points: [
      [105, -6], [110, -7], [114, -8.5], [114, -7.5], [109, -6], [105.5, -5.5],
    ],
  },
  {
    id: 'borneo',
    points: [
      [109, 1], [113, 4], [117, 6], [119, 4], [117, -2], [114, -4], [110, -3],
    ],
  },
  {
    id: 'sulawesi',
    points: [
      [119, 1], [122, 1], [125, 1.5], [124, -2], [122, -5], [121, -3], [120, -1],
    ],
  },
  {
    id: 'new-guinea',
    points: [
      [131, -1], [136, -2], [141, -3], [147, -6], [150, -10], [146, -8],
      [140, -8], [136, -5], [132, -4],
    ],
  },
  {
    id: 'australia',
    points: [
      [114, -22], [121, -18], [130, -12], [136, -12], [142, -11], [146, -18],
      [153, -26], [151, -34], [146, -38], [138, -36], [132, -32], [122, -34],
      [115, -34], [113, -26],
    ],
  },
  {
    id: 'new-zealand',
    points: [
      [172, -35], [176, -37], [178, -38], [175, -42], [168, -46], [166, -45],
      [171, -41],
    ],
  },
  {
    id: 'cuba',
    points: [
      [-84, 22], [-80, 23], [-75, 20], [-77, 20], [-82, 22],
    ],
  },
  {
    id: 'antarctica',
    points: [
      [-180, -78], [-160, -78], [-130, -74], [-100, -73], [-70, -70],
      [-60, -64], [-45, -68], [-25, -70], [0, -69], [30, -68], [60, -66],
      [95, -66], [130, -66], [165, -72], [180, -78],
    ],
  },
];

const INLAND_WATER = [
  {
    id: 'hudson-bay',
    points: [
      [-95, 52], [-82, 52], [-78, 60], [-85, 64], [-95, 60],
    ],
  },
  {
    id: 'caspian-sea',
    points: [
      [47, 37], [53, 38], [54, 44], [51, 47], [48, 45], [47, 41],
    ],
  },
];

function svgEl(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    node.setAttribute(key, String(value));
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'object' && child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

function project(lat, lon) {
  return { x: lon + 180, y: 90 - lat };
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function polygonPath(points) {
  return `${points
    .map(([lon, lat], index) => {
      const point = project(lat, lon);
      return `${index === 0 ? 'M' : 'L'}${round1(point.x)} ${round1(point.y)}`;
    })
    .join(' ')} Z`;
}

function buildBaseMap() {
  const graticule = svgEl('g', { class: 'mp-graticule', 'aria-hidden': 'true' });
  for (let lon = -150; lon <= 150; lon += 30) {
    const x = round1(lon + 180);
    graticule.append(svgEl('line', { class: 'mp-meridian', x1: x, y1: 0, x2: x, y2: 180 }));
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = round1(90 - lat);
    graticule.append(
      svgEl('line', { class: lat === 0 ? 'mp-equator' : 'mp-latitude', x1: 0, y1: y, x2: 360, y2: y }),
    );
  }
  const land = svgEl(
    'g',
    { class: 'mp-land', 'aria-hidden': 'true' },
    WORLD_LAND.map((shape) => svgEl('path', { d: polygonPath(shape.points) })),
  );
  const water = svgEl(
    'g',
    { class: 'mp-water', 'aria-hidden': 'true' },
    INLAND_WATER.map((shape) => svgEl('path', { d: polygonPath(shape.points) })),
  );
  return [graticule, land, water];
}

function formatCases(value) {
  const count = Number(value);
  if (!Number.isFinite(count)) return '—';
  return count.toLocaleString('en-US');
}

function spreadMarkers(points, minDistance = 9.5) {
  const placed = points.map((point) => ({ ...point }));
  for (let pass = 0; pass < 20; pass += 1) {
    let moved = false;
    for (let i = 0; i < placed.length; i += 1) {
      for (let j = i + 1; j < placed.length; j += 1) {
        let dx = placed[j].x - placed[i].x;
        let dy = placed[j].y - placed[i].y;
        let dist = Math.hypot(dx, dy);
        if (dist >= minDistance) continue;
        if (dist < 0.001) {
          dx = 0.6;
          dy = 0.8;
          dist = 1;
        }
        const push = (minDistance - dist) / 2;
        const ux = dx / dist;
        const uy = dy / dist;
        placed[i].x -= ux * push;
        placed[i].y -= uy * push;
        placed[j].x += ux * push;
        placed[j].y += uy * push;
        moved = true;
      }
    }
    for (const point of placed) {
      point.x = Math.min(350, Math.max(10, point.x));
      point.y = Math.min(168, Math.max(12, point.y));
    }
    if (!moved) break;
  }
  return placed;
}

function markerNode(point, onActivate) {
  const known = Boolean(RISK_META[point.riskLevel]);
  const risk = RISK_META[point.riskLevel] || { label: 'Risk unknown' };
  const title = `${point.disease} — ${point.country} · ${risk.label} · ${formatCases(point.cases)} cases`;
  const group = svgEl(
    'g',
    {
      class: `mp-marker mp-marker--${known ? point.riskLevel : 'unknown'}`,
      transform: `translate(${round1(point.x)} ${round1(point.y)})`,
      tabindex: 0,
      role: 'button',
      'aria-label': `${title}. Show outbreak details`,
    },
    [
      svgEl('title', {}, title),
      svgEl('circle', { class: 'mp-marker__hit', r: 10 }),
      svgEl('circle', { class: 'mp-marker__pulse', r: 8 }),
      svgEl('circle', { class: 'mp-marker__dot', r: 4.6 }),
    ],
  );
  group.addEventListener('click', () => onActivate(point.id));
  group.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onActivate(point.id);
    }
  });
  return group;
}

function badge(label, tone, iconName) {
  return el('span', { class: `ic-badge ic-badge--${tone}` }, [
    icon(iconName),
    el('span', { text: label }),
  ]);
}

function statBlock(label, value) {
  return el('div', { class: 'mp-card__stat' }, [
    el('dt', { text: label }),
    el('dd', { text: value }),
  ]);
}

function outbreakCard(outbreak) {
  const knownRisk = Boolean(RISK_META[outbreak.riskLevel]);
  const risk = RISK_META[outbreak.riskLevel] || { label: 'Risk unknown', tone: 'gray', iconName: 'info' };
  const knownStatus = Boolean(STATUS_LABELS[outbreak.status]);
  const statusText = knownStatus ? STATUS_LABELS[outbreak.status] : String(outbreak.status || 'Unknown');
  const vaccine = outbreak.vaccineId ? getVaccine(outbreak.vaccineId) : null;
  const place = [outbreak.country, outbreak.region].filter(Boolean).join(' · ');
  const reported = formatDisplayDate(outbreak.reportedAt) || '—';
  const updated = formatDisplayDate(outbreak.updatedAt) || '—';

  const card = el('article', {
    class: `mp-card mp-card--${knownRisk ? outbreak.riskLevel : 'unknown'}`,
    dataset: { outbreakId: String(outbreak.id) },
    'aria-label': `${outbreak.disease || 'Outbreak'} in ${outbreak.country || 'unknown location'}`,
  }, [
    el('div', { class: 'mp-card__top' }, [
      el('div', { class: 'mp-card__heading' }, [
        el('h3', { class: 'mp-card__disease', text: outbreak.disease || 'Disease outbreak' }),
        el('p', { class: 'mp-card__place' }, [
          icon('globe'),
          el('span', { text: place || 'Location not specified' }),
        ]),
      ]),
      badge(risk.label, risk.tone, risk.iconName),
    ]),
    el('dl', { class: 'mp-card__stats' }, [
      statBlock('Cases', formatCases(outbreak.cases)),
      el('div', { class: 'mp-card__stat' }, [
        el('dt', { text: 'Status' }),
        el('dd', {}, [
          el('span', {
            class: `mp-status mp-status--${knownStatus ? outbreak.status : 'unknown'}`,
            text: statusText,
          }),
        ]),
      ]),
      statBlock('Reported', reported),
      statBlock('Updated', updated),
    ]),
  ]);

  if (outbreak.summary) {
    card.append(el('p', { class: 'mp-card__summary', text: outbreak.summary }));
  }

  const foot = el('div', { class: 'mp-card__foot' });
  if (vaccine) {
    foot.append(
      el('span', { class: 'mp-card__vaccine' }, [
        icon('shield'),
        el('span', { text: `Vaccine: ${vaccine.name}` }),
      ]),
    );
  }
  foot.append(
    el('a', {
      class: 'ic-link',
      href: '#/travel',
      'aria-label': `Check travel vaccination guidance for ${outbreak.country || 'this destination'}`,
    }, [el('span', { text: 'Travel guidance' }), icon('chevronRight')]),
    el('p', {
      class: 'mp-card__source',
      text: `Source: ${outbreak.source || 'Demo surveillance feed'} · Last updated ${updated}`,
    }),
  );
  card.append(foot);
  card.tabIndex = -1;
  return card;
}

function topbar(ctx) {
  return el('header', { class: 'ic-topbar' }, [
    el('span', { class: 'ic-topbar__lead', 'aria-hidden': 'true' }, [icon('globe')]),
    el('div', { class: 'ic-topbar__text' }, [
      el('h1', { class: 'ic-topbar__title', text: 'Outbreak Map' }),
      el('p', { class: 'ic-topbar__sub', text: 'Demo surveillance feed' }),
    ]),
    el('button', {
      class: 'ic-topbar__btn',
      type: 'button',
      'aria-label': 'Open alerts',
      onClick: () => ctx.navigate?.('#/alerts'),
    }, [icon('bell')]),
  ]);
}

function demoBanner() {
  return el('div', { class: 'mp-demo', role: 'note', 'aria-label': 'Demo surveillance feed' }, [
    el('span', { class: 'mp-demo__icon', 'aria-hidden': 'true' }, [icon('info')]),
    el('div', {}, [
      el('strong', { text: 'Demo surveillance feed' }),
      el('p', {
        text: 'Outbreak locations, case counts and dates are illustrative sample data for this prototype — not live public-health surveillance.',
      }),
    ]),
  ]);
}

function disclaimer() {
  return el('p', { class: 'ic-disclaimer' }, [
    icon('shield'),
    el('p', {}, [
      el('strong', { text: 'Demo data only. ' }),
      el('span', {
        text: 'The outbreak feed is illustrative and not medical advice. Check official public-health sources and a travel clinic before making decisions.',
      }),
    ]),
  ]);
}

export function renderMap(ctx = {}) {
  const allActive = sortOutbreaksByRisk(getActiveOutbreaks(OUTBREAKS));
  const counts = { all: allActive.length, high: 0, medium: 0, low: 0 };
  for (const outbreak of allActive) {
    if (counts[outbreak.riskLevel] !== undefined) counts[outbreak.riskLevel] += 1;
  }

  let activeFilter = 'all';

  const markersLayer = svgEl('g', { class: 'mp-markers' });
  const svg = svgEl('svg', {
    class: 'mp-svg',
    viewBox: '0 0 360 180',
    preserveAspectRatio: 'xMidYMid meet',
    role: 'group',
    'aria-label': 'Interactive world map of active outbreaks',
  }, [
    svgEl('rect', { class: 'mp-ocean', x: 0, y: 0, width: 360, height: 180 }),
    ...buildBaseMap(),
    markersLayer,
  ]);

  const cardsHost = el('div', { class: 'mp-cards' });
  const summaryCount = el('span', { class: 'mp-summary__count', role: 'status', 'aria-live': 'polite' });
  const filterButtons = new Map();
  const filterDefs = [
    { key: 'all', label: 'All' },
    { key: 'high', label: 'High risk' },
    { key: 'medium', label: 'Medium risk' },
    { key: 'low', label: 'Low risk' },
  ];

  const filterBar = el(
    'div',
    { class: 'mp-filters', role: 'group', 'aria-label': 'Filter outbreaks by risk level' },
    filterDefs.map((def) => {
      const button = el('button', {
        class: 'mp-chip',
        type: 'button',
        'aria-pressed': def.key === 'all' ? 'true' : 'false',
        dataset: { riskFilter: def.key },
        onClick: () => setFilter(def.key),
      }, [
        el('span', { text: def.label }),
        el('span', { class: 'mp-chip__count', text: String(counts[def.key] ?? 0) }),
      ]);
      filterButtons.set(def.key, button);
      return button;
    }),
  );

  function filteredOutbreaks() {
    return activeFilter === 'all'
      ? allActive
      : allActive.filter((outbreak) => outbreak.riskLevel === activeFilter);
  }

  function focusCard(outbreakId) {
    const target = qsa('[data-outbreak-id]', cardsHost).find(
      (node) => node.dataset.outbreakId === String(outbreakId),
    );
    if (!target) return;
    const reduceMotion = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    target.classList.add('is-flash');
    target.focus({ preventScroll: true });
    window.setTimeout(() => target.classList.remove('is-flash'), 1600);
  }

  function renderMarkers(list) {
    clear(markersLayer);
    const points = list
      .filter((outbreak) => Number.isFinite(Number(outbreak.lat)) && Number.isFinite(Number(outbreak.lon)))
      .map((outbreak) => ({
        ...project(Number(outbreak.lat), Number(outbreak.lon)),
        id: outbreak.id,
        disease: outbreak.disease || 'Outbreak',
        country: outbreak.country || 'Unknown location',
        riskLevel: outbreak.riskLevel,
        cases: outbreak.cases,
      }));
    for (const point of spreadMarkers(points)) {
      markersLayer.append(markerNode(point, focusCard));
    }
  }

  function renderCards(list) {
    clear(cardsHost);
    if (!list.length) {
      const noneActive = allActive.length === 0;
      const emptyKids = [
        el('span', { class: 'ic-empty__icon', 'aria-hidden': 'true' }, [icon('shield')]),
        el('h3', {
          class: 'ic-empty__title',
          text: noneActive ? 'No active outbreaks right now' : 'No outbreaks match this filter',
        }),
        el('p', {
          class: 'ic-empty__text',
          text: noneActive
            ? 'There are no active or monitored outbreaks in the demo feed. Check back later.'
            : 'Try another risk level or show all active outbreaks.',
        }),
      ];
      if (!noneActive) {
        emptyKids.push(
          el('button', {
            class: 'ic-btn ic-btn--ghost ic-btn--sm',
            type: 'button',
            onClick: () => setFilter('all'),
          }, [el('span', { text: 'Show all outbreaks' })]),
        );
      }
      cardsHost.append(el('div', { class: 'ic-empty' }, emptyKids));
      return;
    }
    const listNode = el('ul', { class: 'mp-list', 'aria-label': 'Active outbreaks sorted by risk' });
    for (const outbreak of list) {
      listNode.append(el('li', { class: 'mp-item' }, [outbreakCard(outbreak)]));
    }
    cardsHost.append(listNode);
  }

  function setFilter(key) {
    activeFilter = key;
    for (const [filterKey, button] of filterButtons) {
      button.setAttribute('aria-pressed', filterKey === activeFilter ? 'true' : 'false');
    }
    const list = filteredOutbreaks();
    renderMarkers(list);
    renderCards(list);
    const noun = allActive.length === 1 ? 'outbreak' : 'outbreaks';
    const filterLabel = activeFilter === 'all' ? '' : RISK_META[activeFilter]?.label || activeFilter;
    const prefix = filterLabel ? `${filterLabel} · ` : '';
    summaryCount.textContent = `${prefix}Showing ${list.length} of ${allActive.length} active ${noun}`;
    svg.setAttribute(
      'aria-label',
      `Interactive world map showing ${list.length} of ${allActive.length} active ${noun}${filterLabel ? ` filtered to ${filterLabel}` : ''}. Outbreak details are listed below the map.`,
    );
  }

  const mapCard = el('section', { class: 'mp-mapcard', 'aria-labelledby': 'mp-map-title' }, [
    el('div', { class: 'mp-mapcard__head' }, [
      el('h2', { class: 'mp-mapcard__title', id: 'mp-map-title' }, [
        icon('map'),
        el('span', { text: 'Active outbreaks worldwide' }),
      ]),
      el('span', { class: 'mp-mapcard__count', text: `${allActive.length} active` }),
    ]),
    el('div', { class: 'mp-mapwrap' }, [svg]),
    el('ul', { class: 'mp-legend', 'aria-label': 'Map legend' }, [
      ...RISK_KEYS.map((key) => el('li', { class: `mp-legend__item mp-legend__item--${key}` }, [
        el('span', { class: 'mp-legend__dot', 'aria-hidden': 'true' }),
        el('span', {}, [
          el('span', { text: `${RISK_META[key].label} ` }),
          el('span', { class: 'mp-legend__count', text: `(${counts[key]})` }),
        ]),
      ])),
      el('li', { class: 'mp-legend__hint' }, [
        icon('info'),
        el('span', { text: 'Tap a marker to jump to its card' }),
      ]),
    ]),
  ]);

  const view = el('div', { class: 'ic-view mp-view' }, [
    topbar(ctx),
    demoBanner(),
    mapCard,
    filterBar,
    el('p', { class: 'mp-summary' }, [
      summaryCount,
      el('span', { class: 'mp-summary__hint', text: 'Highest risk first' }),
    ]),
    cardsHost,
    disclaimer(),
  ]);

  setFilter('all');
  return view;
}
