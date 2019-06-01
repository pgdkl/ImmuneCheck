/**
 * Add / edit vaccination screen.
 * Routes: #/member/:id/add and #/member/:id/edit/:recordId
 */

import { el, qs, clear } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import {
  topBar,
  avatar,
  iconButton,
  field,
  notice,
  emptyState,
  setFormErrors,
  clearFormErrors,
  confirmDialog,
} from '../ui/components.js';
import { VACCINES, getVaccine } from '../data/vaccines.js';
import { todayISO, formatDisplayDate } from '../core/dates.js';
import { getRecordStatus } from '../core/status.js';
import { validateVaccinationInput } from '../core/validation.js';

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

function formatValidity(months) {
  if (months === null || months === undefined) return 'no expiry tracked';
  if (months % 12 === 0) {
    const years = months / 12;
    return `${years} year${years === 1 ? '' : 's'}`;
  }
  return `${months} month${months === 1 ? '' : 's'}`;
}

function pluralDays(count) {
  return `${count} day${count === 1 ? '' : 's'}`;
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
  const { user, params, actions } = ctx;
  let busy = false;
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

  /* ---------- Live expiry preview ---------- */

  const preview = el('div', {
    class: 'vaccine-preview',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });

  function renderPreview({ tone = 'gray', iconName = 'info', title, text }) {
    const toneClass = tone === 'gray' ? '' : `vaccine-preview--${tone}`;
    preview.className = ['vaccine-preview', toneClass].filter(Boolean).join(' ');
    clear(preview);
    preview.appendChild(el('span', { class: 'vaccine-preview-icon', 'aria-hidden': 'true' }, [icon(iconName)]));
    preview.appendChild(el('div', { class: 'vaccine-preview-body' }, [
      el('span', { class: 'vaccine-preview-title', text: title }),
      el('span', { class: 'vaccine-preview-text', text }),
    ]));
  }

  function updatePreview() {
    const vaccineId = vaccineSelect.value;
    const dateValue = dateInput.value;
    const dateComplete = /^\d{4}-\d{2}-\d{2}$/.test(dateValue);

    if (!vaccineId) {
      renderPreview({
        tone: 'gray',
        iconName: 'info',
        title: 'Expiry preview',
        text: 'Choose a vaccine to see how long it protects you.',
      });
      return;
    }

    const vaccine = getVaccine(vaccineId);
    if (!vaccine) {
      renderPreview({
        tone: 'gray',
        iconName: 'info',
        title: 'Expiry preview',
        text: 'Select a vaccine from the list to see its expiry information.',
      });
      return;
    }

    const validity = vaccine.validityMonths;
    if (validity === null || validity === undefined) {
      renderPreview({
        tone: dateComplete ? 'green' : 'gray',
        iconName: dateComplete ? 'shield' : 'info',
        title: `${vaccine.name} · no expiry tracked`,
        text: dateComplete
          ? 'This vaccine does not need routine boosters, so no expiry date is tracked.'
          : 'Enter the date administered to confirm this vaccination is up to date.',
      });
      return;
    }

    if (!dateValue) {
      renderPreview({
        tone: 'gray',
        iconName: 'clock',
        title: `${vaccine.name} · protects for ${formatValidity(validity)}`,
        text: 'Enter the date administered to preview when this vaccination expires.',
      });
      return;
    }

    if (!dateComplete) {
      renderPreview({
        tone: 'gray',
        iconName: 'info',
        title: 'Expiry preview',
        text: 'Enter a complete date (YYYY-MM-DD) to preview the expiry date.',
      });
      return;
    }

    const status = getRecordStatus({ vaccineId, administeredOn: dateValue }, today);
    if (!status || status.code === 'unknown') {
      renderPreview({
        tone: 'gray',
        iconName: 'info',
        title: 'Expiry preview',
        text: 'That date does not look right. Check the date administered.',
      });
      return;
    }

    const expiresOn = status.expiresOn ? formatDisplayDate(status.expiresOn) : '';
    const daysLeft = typeof status.daysLeft === 'number' ? status.daysLeft : null;

    if (status.code === 'expired') {
      const ago = daysLeft !== null ? ` (${pluralDays(Math.abs(daysLeft))} ago)` : '';
      renderPreview({
        tone: 'red',
        iconName: 'alert',
        title: 'Expired',
        text: expiresOn
          ? `Expired on ${expiresOn}${ago}. Consider a booster and check travel requirements.`
          : 'This vaccination is already expired.',
      });
      return;
    }

    if (status.code === 'soon') {
      let when = '';
      if (daysLeft === 0) when = ' (today)';
      else if (daysLeft === 1) when = ' (tomorrow)';
      else if (daysLeft !== null) when = ` (${pluralDays(daysLeft)} left)`;
      renderPreview({
        tone: 'amber',
        iconName: 'clock',
        title: 'Expires soon',
        text: expiresOn
          ? `Expires on ${expiresOn}${when}. Book a booster if you need it for travel or work.`
          : 'This vaccination expires soon.',
      });
      return;
    }

    renderPreview({
      tone: 'green',
      iconName: 'shield',
      title: 'Up to date',
      text: expiresOn
        ? `Valid until ${expiresOn}${daysLeft !== null ? ` (${pluralDays(daysLeft)})` : ''}.`
        : 'This vaccination is up to date.',
    });
  }

  vaccineSelect.addEventListener('change', updatePreview);
  dateInput.addEventListener('change', updatePreview);
  dateInput.addEventListener('input', updatePreview);
  updatePreview();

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

  /* ---------- Submit handling ---------- */

  const formAlert = el('div', { class: 'form-alert', 'aria-live': 'assertive' });

  function setFormAlert(message) {
    clear(formAlert);
    if (message) formAlert.appendChild(notice(message, 'error'));
  }

  function showErrors(errors = {}) {
    const remaining = setFormErrors(form, errors || {});
    const unmatched = Object.values(remaining).filter(Boolean);
    if (unmatched.length > 0) {
      setFormAlert(unmatched[0]);
    } else if (!qs('.field--invalid', form)) {
      setFormAlert('We could not save this vaccination. Please try again.');
    }
    const firstInvalid = qs('.field--invalid .input', form);
    if (firstInvalid) firstInvalid.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    clearFormErrors(form);
    setFormAlert('');

    const payload = {
      vaccineId: vaccineSelect.value,
      administeredOn: dateInput.value,
      notes: notesInput.value.trim(),
    };

    const check = validateVaccinationInput(
      { vaccineId: payload.vaccineId, administeredOn: payload.administeredOn },
      today
    );
    if (!check.valid) {
      showErrors(check.errors || {});
      return;
    }

    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving…';

    try {
      const result = isEdit
        ? await actions.updateVaccination(member.id, recordId, payload)
        : await actions.addVaccination(member.id, payload);
      if (result && result.ok) {
        actions.toast(isEdit ? 'Vaccination updated.' : 'Vaccination added.', 'success');
        ctx.navigate(memberHref);
        return;
      }
      showErrors((result && result.errors) || {});
    } catch (error) {
      setFormAlert('Something went wrong while saving. Please try again.');
    } finally {
      busy = false;
      submitBtn.disabled = false;
      submitBtn.textContent = submitLabel;
    }
  }

  const form = el('form', {
    class: 'form card form-card',
    id: 'vaccination-form',
    novalidate: true,
    onSubmit: handleSubmit,
  }, [
    formAlert,
    vaccineField,
    dateField,
    preview,
    notesField,
    el('div', { class: 'form-actions' }, [submitBtn, cancelLink]),
  ]);

  /* ---------- Delete (edit mode only) ---------- */

  let dangerZone = null;
  if (isEdit) {
    const existingVaccine = getVaccine(existing.vaccineId);
    const deleteBtn = el('button', {
      type: 'button',
      class: 'btn btn-outline-danger btn-block',
      id: 'vaccination-delete',
    }, [icon('trash'), el('span', { text: 'Delete Vaccination' })]);

    deleteBtn.addEventListener('click', async () => {
      if (busy) return;

      const vaccineName = existingVaccine && existingVaccine.name
        ? existingVaccine.name
        : 'This vaccination';
      const givenOn = existing.administeredOn
        ? ` given on ${formatDisplayDate(existing.administeredOn)}`
        : '';

      const confirmed = await confirmDialog({
        title: 'Delete this vaccination?',
        message: `${vaccineName}${givenOn} will be permanently removed from ${member.name}'s record. This cannot be undone.`,
        confirmLabel: 'Delete',
        cancelLabel: 'Keep it',
        tone: 'danger',
      });
      if (!confirmed) return;

      busy = true;
      deleteBtn.disabled = true;
      setFormAlert('');

      try {
        const result = await actions.removeVaccination(member.id, recordId);
        if (result && result.ok === false) {
          setFormAlert((result && result.error) || 'We could not delete this vaccination. Please try again.');
          deleteBtn.disabled = false;
          return;
        }
        actions.toast('Vaccination removed.', 'success');
        ctx.navigate(memberHref);
      } catch (error) {
        setFormAlert('Something went wrong while deleting. Please try again.');
        deleteBtn.disabled = false;
      } finally {
        busy = false;
      }
    });

    dangerZone = el('div', { class: 'card danger-zone' }, [
      el('h2', { class: 'danger-title' }, [
        icon('alert'),
        el('span', { text: 'Delete this record' }),
      ]),
      el('p', {
        class: 'danger-text',
        text: "Removing a vaccination deletes it permanently from this family member's record. This cannot be undone.",
      }),
      deleteBtn,
    ]);
  }

  return el('section', { class: 'view view--form' }, [
    bar,
    el('div', { class: 'page-body' }, [intro, form, dangerZone]),
  ]);
}
