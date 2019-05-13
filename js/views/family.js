/**
 * Family records screen (#/family, "My Records").
 * Lists every family member with their latest update date.
 */

import { el } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { topBar, avatar, emptyState } from '../ui/components.js';
import { getMemberSummary } from '../core/records.js';
import { todayISO, formatDisplayDate } from '../core/dates.js';
import { NEAR_EXPIRY_DAYS } from '../core/status.js';

export function renderFamily(ctx) {
  const { user } = ctx;
  const members = Array.isArray(user && user.members) ? user.members : [];
  const nowISO = todayISO();

  /* ---------- Top bar ---------- */

  const bar = topBar({
    title: 'My Records',
    left: el('span', { class: 'topbar-mark', 'aria-hidden': 'true' }, [icon('shield')]),
    right: el('a', {
      class: 'topbar-avatar',
      href: '#/profile',
      'aria-label': 'Open profile and settings',
      title: 'Profile & settings',
    }, [avatar(user.name, '#1d6f99', { size: 'sm' })]),
  });

  /* ---------- Greeting ---------- */

  const firstName = String(user.name || '').trim().split(/\s+/)[0] || 'there';
  const lead = el('div', { class: 'page-lead' }, [
    el('h2', { class: 'page-lead-title', text: `Hello, ${firstName}` }),
    el('p', {
      class: 'page-lead-text',
      text: 'Tap a family member to see their vaccinations, expiry dates and travel readiness.',
    }),
  ]);

  /* ---------- Member cards ---------- */

  const list = el('ul', { class: 'family-list', role: 'list', 'aria-label': 'Family members' },
    members.map((member) => {
      const summary = getMemberSummary(member, nowISO, NEAR_EXPIRY_DAYS);
      const lastUpdated = summary.lastUpdated ? formatDisplayDate(summary.lastUpdated) : '';
      const metaText = lastUpdated
        ? `Last updated ${lastUpdated}`
        : 'No vaccinations recorded yet';
      const hasExpired = summary.expired > 0;

      const relationship = member.relationship ? `, ${member.relationship}` : '';
      const expiredNote = hasExpired ? ' Has expired vaccinations.' : '';
      const label = `${member.name}${relationship}. ${metaText}.${expiredNote} View vaccinations.`;

      const endSlot = hasExpired
        ? el('span', { class: 'member-alert', 'aria-hidden': 'true' }, [icon('alert')])
        : el('span', { class: 'member-arrow', 'aria-hidden': 'true' }, [icon('chevronRight')]);

      const card = el('a', {
        class: ['member-card', hasExpired ? 'member-card--alert' : ''].filter(Boolean).join(' '),
        href: `#/member/${encodeURIComponent(member.id)}`,
        'aria-label': label,
      }, [
        avatar(member.name, member.color, { size: 'lg' }),
        el('span', { class: 'member-card-main' }, [
          el('span', { class: 'member-name', text: String(member.name || 'Unnamed member') }),
          el('span', { class: 'member-meta', text: metaText }),
        ]),
        endSlot,
      ]);

      return el('li', {}, [card]);
    })
  );

  /* ---------- Add member ---------- */

  const addBtn = el('a', {
    class: 'btn btn-primary btn-block family-add-btn',
    href: '#/add-member',
  }, [icon('plus'), el('span', { text: 'Add New Family Member' })]);

  const body = el('div', { class: 'page-body' }, [
    lead,
    members.length > 0
      ? list
      : emptyState({
        iconName: 'user',
        title: 'No family members yet',
        message: 'Add yourself or someone you care for to start tracking vaccination records.',
        action: el('a', {
          class: 'btn btn-primary',
          href: '#/add-member',
        }, [icon('plus'), el('span', { text: 'Add New Family Member' })]),
      }),
    members.length > 0
      ? el('div', { class: 'family-actions' }, [
        addBtn,
        el('p', {
          class: 'family-hint',
          text: 'Red cards mark family members with an expired vaccination.',
        }),
      ])
      : null,
  ]);

  return el('section', { class: 'view view--family' }, [bar, body]);
}
