/**
 * Destination view — route #/travel/:destinationId (accepts params.destinationId
 * or params.id). Breaks the trip down into needed vaccines (missing / expired /
 * expires soon), already covered vaccines, household coverage, notes and an
 * outbreak callout when the destination country has active outbreaks.
 * Data: getDestination(), OUTBREAKS, getTravelPlan(), getActiveOutbreaks().
 */
import { el } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { getDestination } from '../data/destinations.js';
import { OUTBREAKS } from '../data/outbreaks.js';
import { todayISO, formatDisplayDate } from '../core/dates.js';
import { getTravelPlan } from '../core/travel.js';
import { getActiveOutbreaks } from '../core/outbreaks.js';
import { memberInitials } from '../core/records.js';

const REGION_FALLBACK = 'Travel destination';

const NEED_META = {
  missing: { label: 'Missing', tone: 'gray', iconName: 'plus' },
  expired: { label: 'Expired', tone: 'red', iconName: 'alert' },
  soon: { label: 'Expires soon', tone: 'amber', iconName: 'clock' },
};

const NEED_PRIORITY = { expired: 0, missing: 1, soon: 2 };

const RISK_META = {
  high: { label: 'High risk', tone: 'red' },
  medium: { label: 'Medium risk', tone: 'amber' },
  low: { label: 'Low risk', tone: 'green' },
};

const OUTBREAK_STATUS_LABELS = {
  active: 'Active',
  monitoring: 'Monitoring',
  resolved: 'Resolved',
};

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function resolveDestinationId(ctx) {
  const params = ctx.params || {};
  const direct = params.destinationId ?? params.id ?? ctx.query?.get?.('id');
  if (direct) return safeDecode(String(direct));
  const hash = typeof location !== 'undefined' && typeof location.hash === 'string' ? location.hash : '';
  const match = hash.match(/^#\/travel\/([^/?#]+)/);
  return match ? safeDecode(match[1]) : '';
}

function resolveActiveMember(ctx) {
  if (ctx.activeMember) return ctx.activeMember;
  const members = Array.isArray(ctx.user?.members) ? ctx.user.members : [];
  const activeId = ctx.state?.activeMemberId;
  return members.find((member) => member.id === activeId) || null;
}

function countryCode(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '??';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function badge(label, tone, iconName) {
  return el('span', { class: `ic-badge ic-badge--${tone}` }, [
    icon(iconName),
    el('span', { text: label }),
  ]);
}

function topbar(ctx, title, subtitle) {
  return el('header', { class: 'ic-topbar' }, [
    el('button', {
      class: 'ic-topbar__btn',
      type: 'button',
      'aria-label': 'Back to destinations',
      onClick: () => ctx.navigate?.('#/travel'),
    }, [icon('chevronLeft')]),
    el('div', { class: 'ic-topbar__text' }, [
      el('h1', { class: 'ic-topbar__title', text: title }),
      el('p', { class: 'ic-topbar__sub', text: subtitle }),
    ]),
    el('button', {
      class: 'ic-topbar__btn',
      type: 'button',
      'aria-label': 'Open outbreak map',
      onClick: () => ctx.navigate?.('#/map'),
    }, [icon('map')]),
  ]);
}

function statTile(value, label, tone) {
  return el('div', { class: `dest-stat dest-stat--${tone}` }, [
    el('span', { class: 'dest-stat__value', text: String(value) }),
    el('span', { class: 'dest-stat__label', text: label }),
  ]);
}

function heroCard(destination, activeMember, stats) {
  const region = destination.region || REGION_FALLBACK;
  const tiles = stats.personal
    ? [
        statTile(stats.requiredNeeded, 'Required needed', stats.requiredNeeded > 0 ? 'red' : 'green'),
        statTile(stats.recommendedNeeded, 'Recommended', stats.recommendedNeeded > 0 ? 'amber' : 'green'),
        statTile(stats.coveredCount, 'Already covered', 'green'),
      ]
    : [
        statTile((destination.required || []).length, 'Required', 'red'),
        statTile((destination.recommended || []).length, 'Recommended', 'amber'),
        statTile(0, 'Covered', 'blue'),
      ];

  let forRow;
  if (activeMember) {
    const avatar = el('span', {
      class: 'dest-avatar',
      'aria-hidden': 'true',
      text: memberInitials(activeMember.name),
    });
    if (activeMember.color) avatar.style.background = activeMember.color;
    forRow = el('p', { class: 'dest-hero__for' }, [
      avatar,
      el('span', {}, [el('span', { text: 'Prepared for ' }), el('strong', { text: activeMember.name })]),
    ]);
  } else {
    forRow = el('p', { class: 'dest-hero__for' }, [
      el('span', { text: 'No active family member selected — counts show the full destination list.' }),
    ]);
  }

  return el('section', { class: 'dest-hero', 'aria-label': `${destination.name} trip summary` }, [
    el('div', { class: 'dest-hero__top' }, [
      el('span', { class: 'dest-hero__flag', 'aria-hidden': 'true', text: countryCode(destination.name) }),
      el('div', { class: 'dest-hero__names' }, [
        el('h2', { class: 'dest-hero__name', text: destination.name }),
        el('p', { class: 'dest-hero__region' }, [icon('globe'), el('span', { text: region })]),
      ]),
    ]),
    forRow,
    el('div', { class: 'dest-stats' }, tiles),
  ]);
}

function statusLine(need, member) {
  if (need.state === 'missing' || !need.status) {
    return `No dose recorded in ${member.name}'s records.`;
  }
  const status = need.status;
  const expiresOn = status.expiresOn ? formatDisplayDate(status.expiresOn) : '';
  const days = typeof status.daysLeft === 'number' ? status.daysLeft : null;
  if (need.state === 'expired') {
    const ago = days !== null ? ` (${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ago)` : '';
    return expiresOn ? `Last dose expired on ${expiresOn}${ago}.` : 'The last recorded dose has expired.';
  }
  if (days === 0) return expiresOn ? `Expires today (${expiresOn}).` : 'Expires today.';
  const left = days !== null ? ` (in ${plural(days, 'day')})` : '';
  return expiresOn ? `Current dose expires on ${expiresOn}${left}.` : 'The current dose expires soon.';
}

function needCard(need, member) {
  const meta = NEED_META[need.state] || NEED_META.missing;
  const vaccine = need.vaccine || {};
  const name = vaccine.name || 'Vaccine';
  const children = [
    el('div', { class: 'dest-need__head' }, [
      el('h4', { class: 'dest-need__title', text: name }),
      badge(meta.label, meta.tone, meta.iconName),
    ]),
  ];
  if (vaccine.description) {
    children.push(el('p', { class: 'dest-need__desc', text: vaccine.description }));
  }
  children.push(
    el('p', { class: 'dest-need__status' }, [
      icon(need.state === 'missing' ? 'info' : 'calendar'),
      el('span', { text: statusLine(need, member) }),
    ]),
  );
  if (vaccine.notes) {
    children.push(
      el('p', { class: 'dest-need__notes' }, [icon('info'), el('span', { text: vaccine.notes })]),
    );
  }
  children.push(
    el('a', {
      class: 'ic-link dest-need__action',
      href: `#/member/${encodeURIComponent(member.id)}/add`,
      'aria-label': `Add ${name} to ${member.name}'s records`,
    }, [icon('plus'), el('span', { text: `Add to ${member.name}'s records` })]),
  );
  return el('article', { class: `dest-need dest-need--${need.state}` }, children);
}

function sortNeedsByUrgency(needs) {
  return [...needs].sort(
    (a, b) => (NEED_PRIORITY[a.state] ?? 3) - (NEED_PRIORITY[b.state] ?? 3),
  );
}

function needGroup(kind, title, hint, needs, member) {
  return el('div', { class: `dest-group dest-group--${kind}` }, [
    el('h3', { class: 'dest-group__label' }, [
      el('span', { class: 'dest-group__dot', 'aria-hidden': 'true' }),
      el('span', { text: title }),
      el('span', { class: 'dest-group__hint', text: hint }),
    ]),
    ...sortNeedsByUrgency(needs).map((need) => needCard(need, member)),
  ]);
}

function coveredItem(entry) {
  const vaccine = entry.vaccine || {};
  const status = entry.status || {};
  let meta = 'Up to date';
  if (status.expiresOn) {
    const date = formatDisplayDate(status.expiresOn);
    if (date) meta = `Valid until ${date}`;
  } else {
    meta = 'No expiry date on record';
  }
  return el('li', { class: 'dest-covered__item' }, [
    el('span', { class: 'dest-covered__check', 'aria-hidden': 'true' }, [icon('check')]),
    el('div', { class: 'dest-covered__body' }, [
      el('p', { class: 'dest-covered__name', text: vaccine.name || 'Vaccine' }),
      el('p', { class: 'dest-covered__meta', text: meta }),
    ]),
    badge(status.label || 'Up to date', 'green', 'check'),
  ]);
}

function householdChips(members, activeMember, destination, today) {
  return el(
    'ul',
    { class: 'dest-chips', 'aria-label': 'Household coverage for this destination' },
    members.map((member) => {
      const plan = getTravelPlan(member, destination, today);
      const needed = typeof plan?.neededCount === 'number' ? plan.neededCount : 0;
      const requiredNeeded = plan?.required?.length || 0;
      const isActive = Boolean(activeMember && activeMember.id === member.id);
      const avatar = el('span', {
        class: 'dest-avatar',
        'aria-hidden': 'true',
        text: memberInitials(member.name),
      });
      if (member.color) avatar.style.background = member.color;
      const attrs = { class: `dest-chip${isActive ? ' is-active' : ''}` };
      if (isActive) attrs['aria-current'] = 'true';
      const statusBadge =
        needed === 0
          ? badge('Covered', 'green', 'check')
          : badge(
              `${needed} needed`,
              requiredNeeded > 0 ? 'red' : 'amber',
              requiredNeeded > 0 ? 'alert' : 'clock',
            );
      const relationship = member.relationship || 'Family member';
      return el('li', attrs, [
        avatar,
        el('div', { class: 'dest-chip__body' }, [
          el('p', { class: 'dest-chip__name', text: member.name }),
          el('p', {
            class: 'dest-chip__rel',
            text: isActive ? `${relationship} · Active member` : relationship,
          }),
        ]),
        el('span', { class: 'dest-chip__status' }, [statusBadge]),
      ]);
    }),
  );
}

function outbreakCallout(destination, outbreaks, ctx) {
  return el('section', { class: 'dest-outbreak', 'aria-label': 'Active outbreak notice' }, [
    el('div', { class: 'dest-outbreak__head' }, [
      el('span', { class: 'dest-outbreak__icon', 'aria-hidden': 'true' }, [icon('alert')]),
      el('div', {}, [
        el('h3', {
          class: 'dest-outbreak__title',
          text: `${outbreaks.length} active health ${outbreaks.length === 1 ? 'alert' : 'alerts'} in ${destination.name}`,
        }),
        el('p', {
          class: 'dest-outbreak__sub',
          text: 'Health authorities are tracking an outbreak here. Check the map for details and make sure your vaccinations are up to date.',
        }),
      ]),
    ]),
    el('ul', { class: 'dest-outbreak__list' }, outbreaks.map((outbreak) => {
      const risk = RISK_META[outbreak.riskLevel] || { label: 'Risk unknown', tone: 'gray' };
      const status = OUTBREAK_STATUS_LABELS[outbreak.status];
      const riskText = status ? `${risk.label} · ${status}` : risk.label;
      return el('li', { class: 'dest-outbreak__item' }, [
        el('span', { class: 'dest-outbreak__item-name' }, [
          icon('alert'),
          el('span', { text: outbreak.disease || 'Outbreak' }),
        ]),
        badge(riskText, risk.tone, 'alert'),
      ]);
    })),
    el('div', { class: 'dest-outbreak__actions' }, [
      el('button', {
        class: 'ic-btn ic-btn--dark ic-btn--sm',
        type: 'button',
        onClick: () => ctx.navigate?.('#/map'),
      }, [icon('map'), el('span', { text: 'View on outbreak map' })]),
    ]),
  ]);
}

function renderNotFound(ctx, destinationId) {
  const shown = destinationId ? destinationId.slice(0, 40) : '';
  const message = shown
    ? `We couldn't find “${shown}” in the destination list. It may have been moved or mistyped.`
    : 'No destination was selected. Browse the destination list to pick where you are travelling.';
  return el('div', { class: 'ic-view dest-view' }, [
    topbar(ctx, 'Travel plan', 'Destination not found'),
    el('div', { class: 'ic-empty' }, [
      el('span', { class: 'ic-empty__icon', 'aria-hidden': 'true' }, [icon('globe')]),
      el('h2', { class: 'ic-empty__title', text: 'Destination not found' }),
      el('p', { class: 'ic-empty__text', text: message }),
      el('a', { class: 'ic-btn ic-btn--primary ic-btn--sm', href: '#/travel' }, [
        icon('search'),
        el('span', { text: 'Browse destinations' }),
      ]),
    ]),
  ]);
}

export function renderDestination(ctx = {}) {
  const destinationId = resolveDestinationId(ctx);
  const destination = destinationId ? getDestination(destinationId) : undefined;
  if (!destination) return renderNotFound(ctx, destinationId);

  const user = ctx.user || {};
  const members = Array.isArray(user.members) ? user.members : [];
  const activeMember = resolveActiveMember(ctx);
  const today = todayISO();
  const region = destination.region || REGION_FALLBACK;

  const view = el('div', { class: 'ic-view dest-view' }, [
    topbar(ctx, 'Travel plan', 'Destination vaccine checklist'),
  ]);

  const countryKey = String(destination.name || '').trim().toLowerCase();
  const countryOutbreaks = getActiveOutbreaks(OUTBREAKS).filter(
    (outbreak) => String(outbreak.country || '').trim().toLowerCase() === countryKey,
  );
  const listedCount =
    (Array.isArray(destination.required) ? destination.required.length : 0) +
    (Array.isArray(destination.recommended) ? destination.recommended.length : 0);

  const plan = activeMember ? getTravelPlan(activeMember, destination, today) : null;
  const required = plan?.required || [];
  const recommended = plan?.recommended || [];
  const covered = plan?.covered || [];
  const requiredNeeded = required.length;
  const recommendedNeeded = recommended.length;
  const neededCount =
    typeof plan?.neededCount === 'number' ? plan.neededCount : requiredNeeded + recommendedNeeded;

  view.append(
    heroCard(destination, activeMember, {
      personal: Boolean(activeMember),
      requiredNeeded,
      recommendedNeeded,
      coveredCount: covered.length,
      neededCount,
    }),
  );

  if (!activeMember) {
    view.append(
      el('div', { class: 'ic-empty' }, [
        el('span', { class: 'ic-empty__icon', 'aria-hidden': 'true' }, [icon('user')]),
        el('h2', { class: 'ic-empty__title', text: 'Choose a family member first' }),
        el('p', {
          class: 'ic-empty__text',
          text: `Pick an active family member to see which vaccinations are needed for ${destination.name}.`,
        }),
        el('a', { class: 'ic-btn ic-btn--primary ic-btn--sm', href: '#/family' }, [
          icon('user'),
          el('span', { text: 'Go to My Records' }),
        ]),
      ]),
    );
  } else {
    const needsSection = el('section', {
      class: 'ic-sec',
      'aria-labelledby': 'dest-needs-title',
    }, [
      el('div', { class: 'ic-sec__head' }, [
        el('h2', { class: 'ic-sec__title', id: 'dest-needs-title' }, [
          icon('shield'),
          el('span', { text: 'Vaccines you need' }),
        ]),
        el('span', { class: 'ic-sec__count', text: String(neededCount) }),
      ]),
    ]);

    if (neededCount === 0) {
      needsSection.append(
        el('div', { class: 'ic-empty ic-empty--positive' }, [
          el('span', { class: 'ic-empty__icon', 'aria-hidden': 'true' }, [icon('check')]),
          el('h3', { class: 'ic-empty__title', text: `You're all set for ${destination.name}!` }),
          el('p', {
            class: 'ic-empty__text',
            text: `${activeMember.name} is already up to date for every required and recommended vaccination for this trip.`,
          }),
          el('div', { class: 'ic-empty__actions' }, [
            el('a', {
              class: 'ic-btn ic-btn--ghost ic-btn--sm',
              href: `#/member/${encodeURIComponent(activeMember.id)}`,
            }, [icon('user'), el('span', { text: `${activeMember.name}'s records` })]),
          ]),
        ]),
      );
    } else {
      const groups = el('div', { class: 'dest-groups' });
      if (required.length) {
        groups.append(needGroup('required', 'Required', 'Needed before entry', required, activeMember));
      }
      if (recommended.length) {
        groups.append(
          needGroup('recommended', 'Recommended', 'Suggested for most travellers', recommended, activeMember),
        );
      }
      needsSection.append(groups);
    }
    view.append(needsSection);

    const coveredSection = el('section', {
      class: 'ic-sec',
      'aria-labelledby': 'dest-covered-title',
    }, [
      el('div', { class: 'ic-sec__head' }, [
        el('h2', { class: 'ic-sec__title', id: 'dest-covered-title' }, [
          icon('check'),
          el('span', { text: 'Already covered' }),
        ]),
        el('span', { class: 'ic-sec__count', text: String(covered.length) }),
      ]),
    ]);
    if (covered.length) {
      coveredSection.append(el('ul', { class: 'dest-covered' }, covered.map(coveredItem)));
    } else {
      coveredSection.append(
        el('p', {
          class: 'dest-covered__empty',
          text: listedCount === 0
            ? `No destination-specific vaccinations are listed for ${destination.name}. Keeping routine immunizations up to date is still recommended.`
            : `None of the vaccinations for ${destination.name} are up to date in ${activeMember.name}'s records yet.`,
        }),
      );
    }
    view.append(coveredSection);
  }

  if (members.length > 1) {
    view.append(
      el('section', { class: 'ic-sec', 'aria-labelledby': 'dest-household-title' }, [
        el('div', { class: 'ic-sec__head' }, [
          el('h2', { class: 'ic-sec__title', id: 'dest-household-title' }, [
            icon('user'),
            el('span', { text: 'Household check' }),
          ]),
        ]),
        householdChips(members, activeMember, destination, today),
      ]),
    );
  }

  if (destination.notes) {
    view.append(
      el('section', { class: 'ic-card dest-notes', 'aria-label': 'Destination notes' }, [
        el('span', { class: 'dest-notes__icon', 'aria-hidden': 'true' }, [icon('info')]),
        el('div', {}, [
          el('h3', { class: 'dest-notes__title', text: 'Destination notes' }),
          el('p', { class: 'dest-notes__text', text: destination.notes }),
        ]),
      ]),
    );
  }

  if (countryOutbreaks.length) {
    view.append(outbreakCallout(destination, countryOutbreaks, ctx));
  }

  view.append(
    el('div', { class: 'dest-actions' }, [
      el('a', { class: 'ic-btn ic-btn--ghost', href: '#/travel' }, [
        icon('chevronLeft'),
        el('span', { text: 'All destinations' }),
      ]),
      el('button', {
        class: 'ic-btn ic-btn--ghost',
        type: 'button',
        onClick: () => ctx.navigate?.('#/map'),
      }, [icon('map'), el('span', { text: 'Outbreak map' })]),
    ]),
  );

  view.append(
    el('p', { class: 'ic-disclaimer' }, [
      icon('shield'),
      el('p', {}, [
        el('strong', { text: 'Not medical advice. ' }),
        el('span', {
          text: 'This checklist is a simplified demo based on destination guidance and the demo outbreak feed. Confirm vaccination requirements with a travel health clinic or doctor before you travel.',
        }),
      ]),
    ]),
  );

  return view;
}
