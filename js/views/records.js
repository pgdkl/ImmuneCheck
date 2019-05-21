/**
 * Member vaccination records screen (#/member/:id).
 * Rows are sorted by urgency (expired, expiring soon, up to date) and use
 * coloured left bars plus an alert icon for expired vaccinations.
 */

import { el } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import {
  topBar,
  avatar,
  iconButton,
  emptyState,
  sectionHeader,
  statChip,
} from '../ui/components.js';
import { getMemberSummary } from '../core/records.js';
import { todayISO, formatDisplayDate } from '../core/dates.js';
import { NEAR_EXPIRY_DAYS } from '../core/status.js';

const VALID_TONES = ['red', 'amber', 'green', 'gray'];

function describeStatus(status, record) {
  const code = status && status.code ? status.code : 'unknown';
  const expiresOn = status && status.expiresOn ? status.expiresOn : null;
  const daysLeft = status && typeof status.daysLeft === 'number' ? status.daysLeft : null;

  if (code === 'expired') {
    return expiresOn ? `Expired on ${formatDisplayDate(expiresOn)}` : 'Expired';
  }
  if (code === 'soon') {
    if (!expiresOn) return 'Expires soon';
    if (daysLeft === 0) return `Expires today · ${formatDisplayDate(expiresOn)}`;
    if (daysLeft === 1) return `Expires tomorrow · ${formatDisplayDate(expiresOn)}`;
    return `Expires ${formatDisplayDate(expiresOn)} · ${daysLeft} days left`;
  }
  if (code === 'ok') {
    if (expiresOn) return `Up to date until ${formatDisplayDate(expiresOn)}`;
    if (record && record.administeredOn) {
      return `Up to date · given ${formatDisplayDate(record.administeredOn)}`;
    }
    return 'Up to date';
  }
  return 'Check vaccine and date';
}

export function renderRecords(ctx) {
  const { user, params } = ctx;
  const members = Array.isArray(user && user.members) ? user.members : [];
  const memberId = params && params.id;
  const member = members.find((item) => item.id === memberId) || ctx.activeMember || null;

  if (!member) {
    return el('section', { class: 'view view--records' }, [
      topBar({
        title: 'Vaccinations',
        left: iconButton('chevronLeft', 'Back to My Records', { href: '#/family' }),
      }),
      el('div', { class: 'page-body' }, [
        emptyState({
          iconName: 'user',
          title: 'Family member not found',
          message: 'This family member may have been removed from your household.',
          action: el('a', { class: 'btn btn-primary', href: '#/family', text: 'Back to My Records' }),
        }),
      ]),
    ]);
  }

  const nowISO = todayISO();
  const safeId = encodeURIComponent(member.id);
  const addHref = `#/member/${safeId}/add`;
  const summary = getMemberSummary(member, nowISO, NEAR_EXPIRY_DAYS);
  const entries = Array.isArray(summary.records) ? summary.records : [];

  /* ---------- Top bar ---------- */

  const bar = topBar({
    center: el('div', { class: 'topbar-identity' }, [
      avatar(member.name, member.color, { size: 'sm' }),
      el('h1', { class: 'topbar-title', text: `${member.name}'s Vaccinations` }),
    ]),
    left: iconButton('chevronLeft', 'Back to My Records', { href: '#/family' }),
    right: iconButton('plus', `Add vaccination for ${member.name}`, { href: addHref }),
  });

  /* ---------- Summary counts ---------- */

  const statItems = [
    statChip('Total', summary.total || 0),
    statChip('Expired', summary.expired || 0, 'red'),
    statChip('Expiring soon', summary.soon || 0, 'amber'),
    statChip('Up to date', summary.ok || 0, 'green'),
  ];
  if ((summary.unknown || 0) > 0) {
    statItems.push(statChip('Unknown', summary.unknown, 'gray'));
  }
  const summaryGrid = el('div', {
    class: 'stat-grid records-summary',
    role: 'group',
    'aria-label': 'Vaccination record summary',
  }, statItems);

  /* ---------- Records list ---------- */

  const displayName = String(member.name || 'this member').trim() || 'this member';
  const firstName = displayName.split(/\s+/)[0];

  const section = sectionHeader('Vaccinations', {
    subtitle: `Ordered by urgency: expired first, then anything expiring within ${NEAR_EXPIRY_DAYS} days.`,
  });

  const list = el('ul', { class: 'record-list', role: 'list', 'aria-label': `${displayName}'s vaccinations` },
    entries.map(({ record, vaccine, status }) => {
      const safeStatus = status || {
        code: 'unknown',
        label: 'Unknown',
        tone: 'gray',
        daysLeft: null,
        expiresOn: null,
      };
      const tone = VALID_TONES.includes(safeStatus.tone) ? safeStatus.tone : 'gray';
      const vaccineName = vaccine && vaccine.name ? vaccine.name : 'Unknown vaccine';
      const detail = describeStatus(safeStatus, record);
      const isExpired = safeStatus.code === 'expired';
      const editHref = `#/member/${safeId}/edit/${encodeURIComponent(record.id)}`;

      const endSlot = isExpired
        ? el('span', { class: 'record-end' }, [
          el('span', { class: 'record-alert', 'aria-hidden': 'true' }, [icon('alert')]),
        ])
        : el('span', { class: 'record-end' }, [
          el('span', { class: 'record-chevron', 'aria-hidden': 'true' }, [icon('chevronRight')]),
        ]);

      const row = el('a', {
        class: `record-row record-row--${tone}`,
        href: editHref,
        'aria-label': `${vaccineName}. ${safeStatus.label || 'Unknown'}. ${detail}. Edit vaccination record.`,
      }, [
        el('span', { class: 'record-bar', 'aria-hidden': 'true' }),
        el('span', { class: 'record-main' }, [
          el('span', { class: 'record-name', text: vaccineName }),
          el('span', { class: 'record-meta', text: detail }),
        ]),
        endSlot,
      ]);

      return el('li', {}, [row]);
    })
  );

  const recordsActions = el('div', { class: 'records-actions' }, [
    el('a', { class: 'btn btn-secondary btn-block', href: addHref }, [
      icon('plus'),
      el('span', { text: `Add vaccination for ${firstName}` }),
    ]),
    el('p', {
      class: 'records-hint',
      text: 'Tap a vaccination to update its date or remove it from the record.',
    }),
  ]);

  const emptyBlock = emptyState({
    iconName: 'shield',
    title: 'No vaccinations recorded yet',
    message: `Add ${firstName}'s first vaccination to start tracking expiry dates and travel requirements.`,
    action: el('a', { class: 'btn btn-primary', href: addHref }, [
      icon('plus'),
      el('span', { text: 'Add vaccination' }),
    ]),
  });

  const body = el('div', { class: 'page-body' }, entries.length > 0
    ? [summaryGrid, section, list, recordsActions]
    : [
      emptyBlock,
      el('p', {
        class: 'records-hint',
        text: 'Vaccination records are stored privately on this device.',
      }),
    ]);

  return el('section', { class: 'view view--records' }, [bar, body]);
}
