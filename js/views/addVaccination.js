/**
 * Add / edit vaccination screen.
 * Routes: #/member/:id/add and #/member/:id/edit/:recordId
 */

import { el } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import {
  topBar,
  avatar,
  iconButton,
  field,
  emptyState,
} from '../ui/components.js';
import { VACCINES } from '../data/vaccines.js';
import { todayISO } from '../core/dates.js';

const CATEGORY_GROUPS = [
  { id: 'routine', label: 'Routine vaccinations' },
  { id: 'travel', label: 'Travel vaccinations' },
  { id: 'seasonal', label: 'Seasonal vaccinations' },
];

function buildVaccineOptions() {
  const list = Array.isArray(VACCINES) ? VACCINES.filter((item) => item && item.id) : [];
  const groups = [];
  const known = new Set(CATEGORY_GROUPS.map((group) => group.id));

  CATEGORY_GROUPS.forEach(({ id, label }) => {
    const options = list
      .filter((vaccine) => vaccine.category === id)
      .map((vaccine) => ({ value: vaccine.id, label: vaccine.name || vaccine.id }));
    if (options.length > 0) groups.push({ group: label, options });
  });

  const others = list
    .filter((vaccine) => !known.has(vaccine.category))
    .map((vaccine) => ({ value: vaccine.id, label: vaccine.name || vaccine.id }));
  if (others.length > 0) groups.push({ group: 'Other', options: others });

  return groups;
}

function renderMissingScreen(title, heading, message, linkHref, linkLabel, backHref, backLabel) {
  return el('section', { class: 'view view--form' }, [
    topBar({
      title,
      left: iconButton('chevronLeft', backLabel, { href: backHref }),
    }),
    el('div', { class: 'page-body' }, [
      emptyState({
        iconName: 'alert',
        title: heading,
        message,
        action: el('a', { class: 'btn btn-primary', href: linkHref, text: linkLabel }),
      }),
    ]),
  ]);
}

export function renderAddVaccination(ctx) {
  const { user, params } = ctx;
  const members = Array.isArray(user && user.members) ? user.members : [];
  const memberId = params && params.id;
  const member = members.find((item) => item.id === memberId) || ctx.activeMember || null;
  const recordId = params && params.recordId ? params.recordId : null;
  const isEdit = Boolean(recordId);

  if (!member) {
    return renderMissingScreen(
      isEdit ? 'Edit Vaccination' : 'Add Vaccination',
      'Family member not found',
      'This family member may have been removed from your household.',
      '#/family',
      'Back to My Records',
      '#/family',
      'Back to My Records'
    );
  }

  const safeMemberId = encodeURIComponent(member.id);
  const memberHref = `#/member/${safeMemberId}`;
  const records = Array.isArray(member.records) ? member.records : [];
  const existing = isEdit ? records.find((record) => record.id === recordId) || null : null;

  if (isEdit && !existing) {
    return renderMissingScreen(
      'Edit Vaccination',
      'Vaccination not found',
      'This vaccination record may already have been deleted.',
      memberHref,
      'Back to vaccinations',
      memberHref,
      `Back to ${member.name}'s vaccinations`
    );
  }

  const today = todayISO();

  /* ---------- Top bar ---------- */

  const bar = topBar({
    title: isEdit ? 'Edit Vaccination' : 'Add Vaccination',
    left: iconButton('chevronLeft', `Back to ${member.name}'s vaccinations`, { href: memberHref }),
  });

  /* ---------- Intro ---------- */

  const intro = el('div', { class: 'card card-tight form-intro' }, [
    avatar(member.name, member.color, { size: 'md' }),
    el('div', { class: 'form-intro-main' }, [
      el('p', {
        class: 'form-intro-title',
        text: isEdit ? `Editing a vaccination for ${member.name}` : `New vaccination for ${member.name}`,
      }),
      el('p', {
        class: 'form-intro-sub',
        text: isEdit
          ? 'Update the details below or remove this vaccination from the record.'
          : 'Pick the vaccine and the date it was given. We will work out when it expires.',
      }),
    ]),
  ]);

  /* ---------- Fields ---------- */

  const vaccineField = field({
    id: 'vaccination-vaccine',
    name: 'vaccineId',
    label: 'Vaccine',
    control: 'select',
    placeholder: 'Select a vaccine',
    options: buildVaccineOptions(),
    value: existing ? existing.vaccineId : '',
    required: true,
  });

  const dateField = field({
    id: 'vaccination-date',
    name: 'administeredOn',
    label: 'Date administered',
    type: 'date',
    value: existing ? existing.administeredOn : '',
    max: today,
    iconName: 'calendar',
    hint: 'Use the date written on the vaccination record. Future dates are not allowed.',
    required: true,
  });

  const notesField = field({
    id: 'vaccination-notes',
    name: 'notes',
    label: 'Notes (optional)',
    control: 'textarea',
    rows: 3,
    value: existing && existing.notes ? existing.notes : '',
    placeholder: 'e.g. Booster at City Clinic, lot #A12',
    maxlength: 300,
    hint: 'Anything worth remembering later, such as where you received it. Up to 300 characters.',
  });

  const vaccineSelect = vaccineField.control;
  const dateInput = dateField.control;
  const notesInput = notesField.control;

  const submitLabel = isEdit ? 'Save Changes' : 'Save Vaccination';
  const submitBtn = el('button', {
    type: 'submit',
    class: 'btn btn-primary btn-block btn-lg',
    id: 'vaccination-submit',
    text: submitLabel,
  });

  const cancelLink = el('a', {
    class: 'btn btn-secondary btn-block',
    href: memberHref,
    text: 'Cancel',
  });

  const form = el('form', {
    class: 'form card form-card',
    id: 'vaccination-form',
    novalidate: true,
  }, [
    vaccineField,
    dateField,
    notesField,
    el('div', { class: 'form-actions' }, [submitBtn, cancelLink]),
  ]);

  return el('section', { class: 'view view--form' }, [
    bar,
    el('div', { class: 'page-body' }, [intro, form]),
  ]);
}
