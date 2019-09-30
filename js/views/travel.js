/**
 * Travel view — route #/travel.
 * Shows the active family member, a live destination search and one result
 * card per destination with the number of vaccines still needed for that trip.
 * Data: DESTINATIONS, searchDestinations(), getTravelPlan(), todayISO().
 */
import { el, clear } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { DESTINATIONS } from '../data/destinations.js';
import { todayISO } from '../core/dates.js';
import { searchDestinations, getTravelPlan } from '../core/travel.js';
import { memberInitials } from '../core/records.js';

const REGION_FALLBACK = 'Travel destination';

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

function buildSummary(member, destination, today) {
  if (!member) {
    const required = (destination.required || []).length;
    const recommended = (destination.recommended || []).length;
    return {
      personal: false,
      neededCount: required + recommended,
      requiredNeeded: required,
      recommendedNeeded: recommended,
      coveredCount: 0,
    };
  }
  const plan = getTravelPlan(member, destination, today);
  const requiredNeeded = plan?.required?.length || 0;
  const recommendedNeeded = plan?.recommended?.length || 0;
  const coveredCount = plan?.covered?.length || 0;
  const neededCount =
    typeof plan?.neededCount === 'number' ? plan.neededCount : requiredNeeded + recommendedNeeded;
  return { personal: true, neededCount, requiredNeeded, recommendedNeeded, coveredCount };
}

function cardStatus(summary) {
  const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
  if (!summary.personal) {
    return {
      tone: 'neutral',
      badge: {
        label: `${plural(summary.neededCount, 'vaccine')} listed`,
        tone: 'gray',
        iconName: 'globe',
      },
      detail: 'Choose an active family member to personalise this trip.',
    };
  }
  if (summary.neededCount === 0) {
    return {
      tone: 'complete',
      badge: { label: 'All covered', tone: 'green', iconName: 'check' },
      detail: `0 vaccines needed · ${summary.coveredCount} covered`,
    };
  }
  const required = summary.requiredNeeded > 0;
  return {
    tone: required ? 'required' : 'recommended',
    badge: {
      label: `${plural(summary.neededCount, 'vaccine')} needed`,
      tone: required ? 'red' : 'amber',
      iconName: required ? 'alert' : 'clock',
    },
    detail: `Required ${summary.requiredNeeded} · Recommended ${summary.recommendedNeeded} · Covered ${summary.coveredCount}`,
  };
}

function destinationCard(destination, member, today) {
  const summary = buildSummary(member, destination, today);
  const status = cardStatus(summary);
  const region = destination.region || REGION_FALLBACK;
  return el('li', { class: 'tv-item' }, [
    el('a', {
      class: `tv-card tv-card--${status.tone}`,
      href: `#/travel/${encodeURIComponent(destination.id)}`,
      'aria-label': `${destination.name}, ${region}: ${status.badge.label}. ${status.detail}`,
    }, [
      el('span', { class: 'tv-card__badge', 'aria-hidden': 'true', text: countryCode(destination.name) }),
      el('div', { class: 'tv-card__main' }, [
        el('h2', { class: 'tv-card__name', text: destination.name }),
        el('p', { class: 'tv-card__region' }, [icon('globe'), el('span', { text: region })]),
        el('div', { class: 'tv-card__status' }, [
          el('span', { class: `ic-badge ic-badge--${status.badge.tone}` }, [
            icon(status.badge.iconName),
            el('span', { text: status.badge.label }),
          ]),
        ]),
        el('p', { class: 'tv-card__detail', text: status.detail }),
      ]),
      el('span', { class: 'tv-card__chevron', 'aria-hidden': 'true' }, [icon('chevronRight')]),
    ]),
  ]);
}

function topbar(ctx) {
  return el('header', { class: 'ic-topbar' }, [
    el('span', { class: 'ic-topbar__lead', 'aria-hidden': 'true' }, [icon('plane')]),
    el('div', { class: 'ic-topbar__text' }, [
      el('h1', { class: 'ic-topbar__title', text: 'Travel' }),
      el('p', { class: 'ic-topbar__sub', text: 'Destination vaccine planner' }),
    ]),
    el('button', {
      class: 'ic-topbar__btn',
      type: 'button',
      'aria-label': 'Open outbreak map',
      onClick: () => ctx.navigate?.('#/map'),
    }, [icon('map')]),
  ]);
}

function memberCard(member) {
  if (!member) {
    return el('section', { class: 'ic-card tv-member', 'aria-label': 'Active family member' }, [
      el('span', { class: 'tv-avatar', 'aria-hidden': 'true' }, [icon('user')]),
      el('div', { class: 'tv-member__body' }, [
        el('p', { class: 'tv-member__eyebrow', text: 'Planning for' }),
        el('p', { class: 'tv-member__name', text: 'No active member' }),
        el('p', { class: 'tv-member__rel', text: 'Choose a family member to personalise results.' }),
      ]),
      el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm tv-member__action', href: '#/family' }, [
        el('span', { text: 'My Records' }),
      ]),
    ]);
  }
  const avatar = el('span', {
    class: 'tv-avatar',
    'aria-hidden': 'true',
    text: memberInitials(member.name),
  });
  if (member.color) avatar.style.background = member.color;
  return el('section', { class: 'ic-card tv-member', 'aria-label': 'Active family member' }, [
    avatar,
    el('div', { class: 'tv-member__body' }, [
      el('p', { class: 'tv-member__eyebrow', text: 'Planning for' }),
      el('p', { class: 'tv-member__name', text: member.name }),
      el('p', { class: 'tv-member__rel', text: member.relationship || 'Family member' }),
    ]),
    el('a', {
      class: 'ic-btn ic-btn--ghost ic-btn--sm tv-member__action',
      href: `#/member/${encodeURIComponent(member.id)}`,
      'aria-label': `Open ${member.name}'s vaccination records`,
    }, [el('span', { text: 'Records' })]),
  ]);
}

function hintText(member) {
  if (!member) {
    return 'Pick an active member from My Records to check which vaccines you still need before travelling.';
  }
  return `Results below are personalised for ${member.name}. Vaccines that are already up to date are filtered out.`;
}

function emptyState(rawQuery, onClear) {
  const shown = rawQuery.trim().slice(0, 40);
  const message = shown
    ? `Nothing matched “${shown}”. Try a country name like “Brazil” or a region like “Africa”.`
    : 'No destinations are available right now. Please try again later.';
  const children = [
    el('span', { class: 'ic-empty__icon', 'aria-hidden': 'true' }, [icon('search')]),
    el('h2', { class: 'ic-empty__title', text: 'No destinations found' }),
    el('p', { class: 'ic-empty__text', text: message }),
  ];
  if (shown) {
    children.push(
      el('button', { class: 'ic-btn ic-btn--ghost ic-btn--sm', type: 'button', onClick: onClear }, [
        icon('close'),
        el('span', { text: 'Clear search' }),
      ]),
    );
  }
  return el('div', { class: 'ic-empty tv-empty' }, children);
}

function footnote() {
  return el('p', { class: 'tv-footnote' }, [
    icon('shield'),
    el('span', {
      text: 'Demo guidance only — not medical advice. Requirements are simplified for this prototype, so confirm them with a travel clinic before you go.',
    }),
  ]);
}

export function renderTravel(ctx = {}) {
  const activeMember = resolveActiveMember(ctx);
  const today = todayISO();
  const totalCount = DESTINATIONS.length;
  let query = '';

  const countEl = el('span', {
    class: 'tv-meta__count',
    role: 'status',
    'aria-live': 'polite',
  });
  const listHost = el('div', { class: 'tv-results' });

  const input = el('input', {
    class: 'tv-search__input',
    id: 'tv-search-input',
    type: 'search',
    name: 'destination-search',
    placeholder: 'Search countries or regions',
    autocomplete: 'off',
    'aria-describedby': 'tv-search-hint',
    onInput: (event) => {
      query = event.target.value;
      update();
    },
  });

  const clearBtn = el('button', {
    class: 'tv-search__clear',
    type: 'button',
    'aria-label': 'Clear search',
    onClick: () => {
      query = '';
      input.value = '';
      update();
      input.focus();
    },
  }, [icon('close')]);
  clearBtn.hidden = true;

  const searchBar = el('div', { class: 'tv-search', role: 'search' }, [
    el('label', { class: 'ic-sr', for: 'tv-search-input', text: 'Search destinations by country or region' }),
    el('span', { class: 'tv-search__icon', 'aria-hidden': 'true' }, [icon('search')]),
    input,
    clearBtn,
  ]);

  function update() {
    clearBtn.hidden = query.length === 0;
    const results = searchDestinations(DESTINATIONS, query);
    const trimmed = query.trim();
    if (!trimmed) {
      countEl.textContent = `${totalCount} destinations`;
    } else {
      countEl.textContent = `${results.length} ${results.length === 1 ? 'match' : 'matches'} for “${trimmed.slice(0, 32)}”`;
    }
    clear(listHost);
    if (results.length) {
      const list = el('ul', { class: 'tv-list', 'aria-label': 'Destinations' });
      for (const destination of results) {
        list.append(destinationCard(destination, activeMember, today));
      }
      listHost.append(list);
    } else {
      listHost.append(
        emptyState(query, () => {
          query = '';
          input.value = '';
          update();
          input.focus();
        }),
      );
    }
  }

  const summaryRow = el('p', { class: 'tv-meta' }, [
    countEl,
    el('span', { class: 'tv-meta__sort', text: 'Best match first' }),
  ]);

  const view = el('div', { class: 'ic-view tv-view' }, [
    topbar(ctx),
    memberCard(activeMember),
    el('p', { class: 'tv-hint', id: 'tv-search-hint' }, [
      icon('info'),
      el('span', { text: hintText(activeMember) }),
    ]),
    searchBar,
    summaryRow,
    listHost,
    footnote(),
  ]);

  update();
  return view;
}
