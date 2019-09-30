/**
 * Alerts view — route #/alerts.
 * Combines household outbreak alerts (home country + active outbreaks) with
 * vaccination expiry reminders from getAllAlerts(), filtered by the account's
 * expiryAlerts and outbreakAlerts notification settings.
 * Data: getAllAlerts(), OUTBREAKS, getVaccine(), todayISO().
 */
import { el } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { OUTBREAKS } from '../data/outbreaks.js';
import { getVaccine } from '../data/vaccines.js';
import { todayISO, formatDisplayDate } from '../core/dates.js';
import { getAllAlerts } from '../core/outbreaks.js';
import { memberInitials } from '../core/records.js';

const OUTBREAK_STATUS_LABELS = {
  active: 'Active',
  monitoring: 'Monitoring',
  resolved: 'Resolved',
};

const WARNING_META = {
  missing: { label: 'No dose recorded', tone: 'gray', iconName: 'plus' },
  expired: { label: 'Expired', tone: 'red', iconName: 'alert' },
  soon: { label: 'Expires soon', tone: 'amber', iconName: 'clock' },
  ok: { label: 'Up to date', tone: 'green', iconName: 'check' },
  unknown: { label: 'Check records', tone: 'gray', iconName: 'info' },
};

function humanize(value) {
  const text = String(value || '').replace(/[-_]+/g, ' ').trim();
  if (!text) return 'Review records';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function badge(label, tone, iconName) {
  return el('span', { class: `ic-badge ic-badge--${tone}` }, [
    icon(iconName),
    el('span', { text: label }),
  ]);
}

function avatar(name, color) {
  const node = el('span', { class: 'al-avatar', 'aria-hidden': 'true', text: memberInitials(name) });
  if (color) node.style.background = color;
  return node;
}

function topbar(ctx, urgentCount) {
  const lead = el('span', { class: 'ic-topbar__lead', 'aria-hidden': 'true' }, [icon('bell')]);
  if (urgentCount > 0) lead.append(el('span', { class: 'ic-topbar__dot' }));
  return el('header', { class: 'ic-topbar' }, [
    lead,
    el('div', { class: 'ic-topbar__text' }, [
      el('h1', { class: 'ic-topbar__title', text: 'Alerts' }),
      el('p', { class: 'ic-topbar__sub', text: 'Outbreaks & vaccine reminders' }),
    ]),
    el('button', {
      class: 'ic-topbar__btn',
      type: 'button',
      'aria-label': 'Open profile and notification settings',
      onClick: () => ctx.navigate?.('#/profile'),
    }, [icon('user')]),
  ]);
}

function clearSummaryText(outbreakEnabled, expiryEnabled, homeCountry) {
  if (outbreakEnabled && expiryEnabled) {
    return `No active outbreaks are reported for ${homeCountry}, and no vaccinations in your household are expired or expiring within 90 days.`;
  }
  if (outbreakEnabled) {
    return `No active outbreaks are reported for ${homeCountry} right now.`;
  }
  return 'No vaccinations in your household are expired or expiring within 90 days.';
}

function summarySubtitle(outbreakEnabled, expiryEnabled, homeCountry) {
  if (outbreakEnabled && expiryEnabled) {
    return `Based on active outbreaks near ${homeCountry} and vaccinations that are expired or expiring within 90 days.`;
  }
  if (outbreakEnabled) return `Based on active outbreaks near ${homeCountry}.`;
  return 'Based on vaccinations that are expired or expiring within 90 days.';
}

function summaryCard(shown, urgent, watch, outbreakEnabled, expiryEnabled, homeCountry) {
  if (shown.length === 0) {
    return el('section', { class: 'al-summary al-summary--clear', 'aria-label': 'Alert summary' }, [
      el('div', { class: 'al-summary__main' }, [
        el('span', { class: 'al-summary__icon', 'aria-hidden': 'true' }, [icon('shield')]),
        el('div', { class: 'al-summary__body' }, [
          el('h2', { class: 'al-summary__title', text: "You're all caught up" }),
          el('p', {
            class: 'al-summary__sub',
            text: clearSummaryText(outbreakEnabled, expiryEnabled, homeCountry),
          }),
        ]),
      ]),
      el('div', { class: 'al-summary__links' }, [
        el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/map' }, [
          icon('map'),
          el('span', { text: 'Outbreak map' }),
        ]),
        el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/family' }, [
          icon('user'),
          el('span', { text: 'Family records' }),
        ]),
      ]),
    ]);
  }

  const tallies = [];
  if (urgent > 0) {
    tallies.push(
      el('li', { class: 'al-tally al-tally--high' }, [
        icon('alert'),
        el('span', { class: 'al-tally__count', text: String(urgent) }),
        el('span', { text: 'high priority' }),
      ]),
    );
  }
  if (watch > 0) {
    tallies.push(
      el('li', { class: 'al-tally al-tally--medium' }, [
        icon('clock'),
        el('span', { class: 'al-tally__count', text: String(watch) }),
        el('span', { text: 'to watch' }),
      ]),
    );
  }
  const level = urgent > 0 ? 'high' : 'medium';
  return el('section', { class: `al-summary al-summary--${level}`, 'aria-label': 'Alert summary' }, [
    el('div', { class: 'al-summary__main' }, [
      el('span', { class: 'al-summary__icon', 'aria-hidden': 'true' }, [icon(urgent > 0 ? 'alert' : 'bell')]),
      el('div', { class: 'al-summary__body' }, [
        el('h2', {
          class: 'al-summary__title',
          text: `${shown.length} ${shown.length === 1 ? 'alert' : 'alerts'} for your household`,
        }),
        el('p', {
          class: 'al-summary__sub',
          text: summarySubtitle(outbreakEnabled, expiryEnabled, homeCountry),
        }),
      ]),
    ]),
    el('ul', { class: 'al-summary__tallies', 'aria-label': 'Alerts by priority' }, tallies),
  ]);
}

function warningRow(warning, membersById) {
  const meta = WARNING_META[warning.statusCode] || {
    label: humanize(warning.statusCode),
    tone: 'gray',
    iconName: 'info',
  };
  const member = membersById.get(warning.memberId);
  const name = warning.memberName || member?.name || 'Family member';
  const href = `#/member/${encodeURIComponent(warning.memberId || '')}`;
  return el('li', { class: 'al-warning' }, [
    el('a', {
      class: 'al-warning__member',
      href,
      'aria-label': `Open ${name}'s vaccination records`,
      title: `View ${name}'s records`,
    }, [
      avatar(name, member?.color),
      el('span', { class: 'al-warning__name', text: name }),
    ]),
    badge(meta.label, meta.tone, meta.iconName),
  ]);
}

function outbreakAlertCard(alert, membersById) {
  const high = alert.severity === 'high';
  const warnings = Array.isArray(alert.memberWarnings) ? alert.memberWarnings : [];
  const vaccine = alert.vaccineId ? getVaccine(alert.vaccineId) : null;
  const statusLabel = OUTBREAK_STATUS_LABELS[alert.status];
  const meta = [alert.country, statusLabel].filter(Boolean).join(' · ');
  const children = [
    el('div', { class: 'al-card__head' }, [
      el('span', { class: 'al-card__icon', 'aria-hidden': 'true' }, [icon(high ? 'alert' : 'bell')]),
      el('div', { class: 'al-card__titles' }, [
        el('h3', {
          class: 'al-card__title',
          text: alert.title || `Outbreak in ${alert.country || 'your area'}`,
        }),
        el('p', { class: 'al-card__meta', text: meta || 'Outbreak alert' }),
      ]),
      badge(high ? 'High priority' : 'Watch', high ? 'red' : 'amber', high ? 'alert' : 'clock'),
    ]),
  ];
  if (alert.message) children.push(el('p', { class: 'al-card__msg', text: alert.message }));
  if (vaccine) {
    children.push(
      el('p', { class: 'al-card__vaccine' }, [
        icon('shield'),
        el('span', { text: `Preventable by vaccination: ${vaccine.name}` }),
      ]),
    );
  }
  if (warnings.length) {
    children.push(
      el('div', { class: 'al-warnings' }, [
        el('p', {
          class: 'al-warnings__title',
          text: `Family members who may need protection (${warnings.length})`,
        }),
        el('ul', { class: 'al-warnings__list' }, warnings.map((warning) => warningRow(warning, membersById))),
      ]),
    );
  }
  children.push(
    el('div', { class: 'al-card__actions' }, [
      el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/map' }, [
        icon('map'),
        el('span', { text: 'View on map' }),
      ]),
      el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/travel' }, [
        icon('plane'),
        el('span', { text: 'Travel guidance' }),
      ]),
    ]),
  );
  return el('article', {
    class: `al-card al-card--${high ? 'high' : 'medium'}`,
    dataset: { alertId: String(alert.id || '') },
  }, children);
}

function expiryDetail(status) {
  if (!status || !status.expiresOn) return '';
  const date = formatDisplayDate(status.expiresOn);
  if (!date) return '';
  const days = typeof status.daysLeft === 'number' ? status.daysLeft : null;
  if (status.code === 'expired' || (days !== null && days < 0)) {
    const ago = days !== null
      ? ` (${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ago)`
      : '';
    return `Expired on ${date}${ago}.`;
  }
  if (days === 0) return `Expires today (${date}).`;
  const left = days !== null ? ` (in ${days} ${days === 1 ? 'day' : 'days'})` : '';
  return `Expires on ${date}${left}.`;
}

function expiryAlertCard(alert, membersById) {
  const high = alert.severity === 'high';
  const status = alert.status || {};
  const vaccine = alert.vaccineId ? getVaccine(alert.vaccineId) : null;
  const member = membersById.get(alert.memberId);
  const name = alert.memberName || member?.name || 'Family member';
  const meta = [name, vaccine?.name].filter(Boolean).join(' · ');
  const memberHref = `#/member/${encodeURIComponent(alert.memberId || '')}`;
  const detail = expiryDetail(status);
  const children = [
    el('div', { class: 'al-card__head' }, [
      el('span', { class: 'al-card__icon', 'aria-hidden': 'true' }, [icon(high ? 'alert' : 'clock')]),
      el('div', { class: 'al-card__titles' }, [
        el('h3', {
          class: 'al-card__title',
          text: alert.title || `${vaccine?.name || 'Vaccination'} reminder`,
        }),
        el('p', { class: 'al-card__meta', text: meta || 'Vaccination reminder' }),
      ]),
      badge(
        high ? status.label || 'Expired' : status.label || 'Expires soon',
        high ? 'red' : 'amber',
        high ? 'alert' : 'clock',
      ),
    ]),
  ];
  if (alert.message) children.push(el('p', { class: 'al-card__msg', text: alert.message }));
  if (detail) {
    children.push(el('p', { class: 'al-expiry' }, [icon('calendar'), el('span', { text: detail })]));
  }
  children.push(
    el('div', { class: 'al-card__actions' }, [
      el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: memberHref }, [
        icon('user'),
        el('span', { text: 'View records' }),
      ]),
      el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: `${memberHref}/add` }, [
        icon('plus'),
        el('span', { text: 'Record a dose' }),
      ]),
    ]),
  );
  return el('article', {
    class: `al-card al-card--${high ? 'high' : 'medium'}`,
    dataset: { alertId: String(alert.id || '') },
  }, children);
}

function sectionHead(id, iconName, title, count) {
  const head = el('div', { class: 'ic-sec__head' }, [
    el('h2', { class: 'ic-sec__title', id }, [icon(iconName), el('span', { text: title })]),
  ]);
  if (count !== null) {
    head.append(el('span', { class: 'ic-sec__count', text: String(count) }));
  }
  return head;
}

function emptyNote({ tone = 'neutral', iconName, title, text, actions = [] }) {
  const bodyKids = [
    el('p', { class: 'al-empty-note__title', text: title }),
    el('p', { class: 'al-empty-note__text', text }),
  ];
  if (actions.length) {
    bodyKids.push(el('div', { class: 'al-empty-note__actions' }, actions));
  }
  return el('div', {
    class: `al-empty-note${tone === 'positive' ? ' al-empty-note--positive' : ''}`,
  }, [
    el('span', { class: 'al-empty-note__icon', 'aria-hidden': 'true' }, [icon(iconName)]),
    el('div', { class: 'al-empty-note__body' }, bodyKids),
  ]);
}

function buildOutbreakSection({ enabled, alerts, homeCountry, membersById }) {
  const section = el('section', { class: 'ic-sec al-section', 'aria-labelledby': 'al-outbreaks-title' }, [
    sectionHead('al-outbreaks-title', 'globe', 'Outbreaks near you', enabled ? alerts.length : null),
  ]);
  if (!enabled) {
    section.append(
      emptyNote({
        iconName: 'bell',
        title: 'Outbreak alerts are turned off',
        text: `Turn them on to see active outbreaks reported for ${homeCountry}.`,
        actions: [
          el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/profile' }, [
            icon('bell'),
            el('span', { text: 'Turn on outbreak alerts' }),
          ]),
        ],
      }),
    );
    return section;
  }
  if (!alerts.length) {
    section.append(
      emptyNote({
        tone: 'positive',
        iconName: 'shield',
        title: `No active outbreaks reported for ${homeCountry}`,
        text: 'Outbreaks elsewhere are still visible on the global outbreak map.',
        actions: [
          el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/map' }, [
            icon('map'),
            el('span', { text: 'View global map' }),
          ]),
        ],
      }),
    );
    return section;
  }
  section.append(
    el('ul', { class: 'al-list' }, alerts.map((alert) => el('li', { class: 'al-item' }, [
      outbreakAlertCard(alert, membersById),
    ]))),
  );
  return section;
}

function buildExpirySection({ enabled, alerts, membersById }) {
  const section = el('section', { class: 'ic-sec al-section', 'aria-labelledby': 'al-reminders-title' }, [
    sectionHead('al-reminders-title', 'calendar', 'Vaccination reminders', enabled ? alerts.length : null),
  ]);
  if (!enabled) {
    section.append(
      emptyNote({
        iconName: 'calendar',
        title: 'Vaccination reminders are turned off',
        text: 'Turn them on to get a heads-up when a dose is expired or expires within 90 days.',
        actions: [
          el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/profile' }, [
            icon('bell'),
            el('span', { text: 'Turn on vaccination reminders' }),
          ]),
        ],
      }),
    );
    return section;
  }
  if (!alerts.length) {
    section.append(
      emptyNote({
        tone: 'positive',
        iconName: 'check',
        title: 'No expiring vaccinations',
        text: 'Every recorded dose in your household is up to date or has no expiry date.',
        actions: [
          el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/family' }, [
            icon('user'),
            el('span', { text: 'Review family records' }),
          ]),
        ],
      }),
    );
    return section;
  }
  section.append(
    el('ul', { class: 'al-list' }, alerts.map((alert) => el('li', { class: 'al-item' }, [
      expiryAlertCard(alert, membersById),
    ]))),
  );
  return section;
}

function footerNote() {
  return el('div', { class: 'al-footer' }, [
    el('p', {
      class: 'al-footer__text',
      text: 'Alerts use your home country and every family member in your household.',
    }),
    el('a', { class: 'ic-link', href: '#/profile' }, [
      icon('bell'),
      el('span', { text: 'Notification settings' }),
    ]),
  ]);
}

export function renderAlerts(ctx = {}) {
  const user = ctx.user || {};
  const members = Array.isArray(user.members) ? user.members : [];
  const settings = user.settings || {};
  const expiryEnabled = settings.expiryAlerts !== false;
  const outbreakEnabled = settings.outbreakAlerts !== false;
  const homeCountry = user.homeCountry || 'Canada';

  const all = getAllAlerts({
    outbreaks: OUTBREAKS,
    homeCountry,
    members,
    nowISO: todayISO(),
  });
  const outbreakAlerts = outbreakEnabled && Array.isArray(all?.outbreakAlerts) ? all.outbreakAlerts : [];
  const expiryAlerts = expiryEnabled && Array.isArray(all?.expiryAlerts) ? all.expiryAlerts : [];
  const shown = [...outbreakAlerts, ...expiryAlerts];
  const urgent = shown.filter((alert) => alert.severity === 'high').length;
  const watch = shown.length - urgent;
  const membersById = new Map(members.map((member) => [member.id, member]));

  const view = el('div', { class: 'ic-view al-view' }, [topbar(ctx, urgent)]);

  if (!expiryEnabled && !outbreakEnabled) {
    view.append(
      el('div', { class: 'ic-empty al-off' }, [
        el('span', { class: 'ic-empty__icon', 'aria-hidden': 'true' }, [icon('bell')]),
        el('h2', { class: 'ic-empty__title', text: 'Alerts are turned off' }),
        el('p', {
          class: 'ic-empty__text',
          text: 'Both outbreak alerts and vaccination reminders are switched off for this profile. Turn them on to see alerts here.',
        }),
        el('div', { class: 'ic-empty__actions' }, [
          el('a', { class: 'ic-btn ic-btn--primary ic-btn--sm', href: '#/profile' }, [
            icon('bell'),
            el('span', { text: 'Manage notifications' }),
          ]),
        ]),
      ]),
    );
    return view;
  }

  view.append(summaryCard(shown, urgent, watch, outbreakEnabled, expiryEnabled, homeCountry));
  view.append(
    buildOutbreakSection({ enabled: outbreakEnabled, alerts: outbreakAlerts, homeCountry, membersById }),
  );
  view.append(buildExpirySection({ enabled: expiryEnabled, alerts: expiryAlerts, membersById }));
  view.append(footerNote());
  return view;
}
