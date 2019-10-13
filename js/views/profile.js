/**
 * Profile view — route #/profile.
 * Account form (name, HOME_COUNTRIES home country), notification toggles for
 * expiryAlerts/outbreakAlerts, household summary, routine schedule link,
 * JSON export/import of ctx.state, demo reset, logout, about and disclaimer.
 * Actions: updateProfile(), importData(), resetDemo(), logout(), toast().
 */
import { el } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { HOME_COUNTRIES } from '../data/destinations.js';
import { ROUTINE_SCHEDULE } from '../data/schedules.js';
import { STORAGE_KEY } from '../core/store.js';
import { todayISO, formatDisplayDate } from '../core/dates.js';
import { getMemberSummary, memberInitials } from '../core/records.js';

const WORST_META = {
  expired: { label: 'Expired dose', tone: 'red', iconName: 'alert' },
  soon: { label: 'Expiring soon', tone: 'amber', iconName: 'clock' },
  ok: { label: 'Up to date', tone: 'green', iconName: 'check' },
  unknown: { label: 'Needs review', tone: 'gray', iconName: 'info' },
  empty: { label: 'No records yet', tone: 'gray', iconName: 'info' },
};

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function errorText(result, fallback) {
  if (!result) return fallback;
  if (typeof result.error === 'string' && result.error) return result.error;
  if (result.errors && typeof result.errors === 'object') {
    const messages = Object.values(result.errors).filter((value) => typeof value === 'string' && value);
    if (messages.length) return messages.join(' ');
  }
  return fallback;
}

function topbar(ctx) {
  return el('header', { class: 'ic-topbar' }, [
    el('span', { class: 'ic-topbar__lead', 'aria-hidden': 'true' }, [icon('user')]),
    el('div', { class: 'ic-topbar__text' }, [
      el('h1', { class: 'ic-topbar__title', text: 'Profile' }),
      el('p', { class: 'ic-topbar__sub', text: 'Account, household & data' }),
    ]),
    el('button', {
      class: 'ic-topbar__btn',
      type: 'button',
      'aria-label': 'Open routine immunization schedule',
      onClick: () => ctx.navigate?.('#/schedule'),
    }, [icon('calendar')]),
  ]);
}

function identityCard(user) {
  const metas = [];
  metas.push(
    el('p', { class: 'pf-identity__meta' }, [
      icon('mail'),
      el('span', { text: user.email || 'No email on file' }),
    ]),
  );
  metas.push(
    el('p', { class: 'pf-identity__meta' }, [
      icon('globe'),
      el('span', { text: user.homeCountry || 'Canada' }),
    ]),
  );
  const joined = user.createdAt ? formatDisplayDate(String(user.createdAt).slice(0, 10)) : '';
  if (joined) {
    metas.push(
      el('p', { class: 'pf-identity__meta' }, [
        icon('calendar'),
        el('span', { text: `Member since ${joined}` }),
      ]),
    );
  }
  return el('section', { class: 'pf-identity', 'aria-label': 'Account overview' }, [
    el('span', {
      class: 'pf-identity__avatar',
      'aria-hidden': 'true',
      text: memberInitials(user.name || 'User'),
    }),
    el('div', { class: 'pf-identity__body' }, [
      el('h2', { class: 'pf-identity__name', text: user.name || 'Your profile' }),
      ...metas,
    ]),
  ]);
}

function toggleRow({ id, title, description, checked, onChange }) {
  const input = el('input', {
    class: 'pf-switch__input',
    id,
    type: 'checkbox',
    role: 'switch',
    'aria-labelledby': `${id}-title`,
    'aria-describedby': `${id}-desc`,
    onChange,
  });
  input.checked = Boolean(checked);
  return el('div', { class: 'pf-toggle-row' }, [
    el('div', { class: 'pf-toggle-row__text' }, [
      el('label', { class: 'pf-toggle-row__title', for: id, id: `${id}-title`, text: title }),
      el('p', { class: 'pf-toggle-row__desc', id: `${id}-desc`, text: description }),
    ]),
    el('label', { class: 'pf-switch', for: id }, [
      input,
      el('span', { class: 'pf-switch__track', 'aria-hidden': 'true' }, [
        el('span', { class: 'pf-switch__thumb' }),
      ]),
    ]),
  ]);
}

function statTile(value, label, tone) {
  return el('div', { class: `pf-stat pf-stat--${tone}` }, [
    el('span', { class: 'pf-stat__value', text: String(value) }),
    el('span', { class: 'pf-stat__label', text: label }),
  ]);
}

function householdSection(user, today) {
  const members = Array.isArray(user.members) ? user.members : [];
  const totals = { records: 0, expired: 0, soon: 0, ok: 0, unknown: 0 };
  const rows = members.map((member) => {
    const summary = getMemberSummary(member, today) || {};
    totals.records += summary.total || 0;
    totals.expired += summary.expired || 0;
    totals.soon += summary.soon || 0;
    totals.ok += summary.ok || 0;
    totals.unknown += summary.unknown || 0;
    return { member, summary };
  });
  const attention = totals.expired + totals.soon;

  const children = [
    el('div', { class: 'ic-sec__head' }, [
      el('h2', { class: 'ic-sec__title', id: 'pf-household-title' }, [
        icon('user'),
        el('span', { text: 'Household' }),
      ]),
      el('a', { class: 'ic-sec__link', href: '#/family' }, [
        el('span', { text: 'Manage' }),
        icon('chevronRight'),
      ]),
    ]),
    el('div', { class: 'pf-stats' }, [
      statTile(members.length, 'Members', 'blue'),
      statTile(totals.records, 'Records', 'blue'),
      statTile(attention, 'Needs attention', attention > 0 ? 'red' : 'green'),
      statTile(totals.ok, 'Up to date', 'green'),
    ]),
  ];

  if (rows.length) {
    children.push(
      el('ul', { class: 'pf-members', 'aria-label': 'Household members' }, rows.map(({ member, summary }) => {
        const meta = WORST_META[summary.worst] || WORST_META.empty;
        const avatar = el('span', {
          class: 'pf-avatar',
          'aria-hidden': 'true',
          text: memberInitials(member.name),
        });
        if (member.color) avatar.style.background = member.color;
        const relationship = member.relationship || 'Family member';
        return el('li', {}, [
          el('a', {
            class: 'pf-member-link',
            href: `#/member/${encodeURIComponent(member.id)}`,
            'aria-label': `${member.name}, ${relationship}: ${meta.label}. Open vaccination records`,
          }, [
            avatar,
            el('div', { class: 'pf-member-link__body' }, [
              el('p', { class: 'pf-member-link__name', text: member.name }),
              el('p', {
                class: 'pf-member-link__rel',
                text: `${relationship} · ${plural(summary.total || 0, 'record')}`,
              }),
            ]),
            el('span', { class: `ic-badge ic-badge--${meta.tone}` }, [
              icon(meta.iconName),
              el('span', { text: meta.label }),
            ]),
            el('span', { class: 'pf-member-link__chevron', 'aria-hidden': 'true' }, [icon('chevronRight')]),
          ]),
        ]);
      })),
    );
  } else {
    children.push(
      el('p', { class: 'pf-members-empty' }, [
        el('span', { text: 'No family members yet. Add someone in ' }),
        el('a', { class: 'ic-link', href: '#/family' }, [el('span', { text: 'My Records' })]),
        el('span', { text: ' to start tracking their vaccinations.' }),
      ]),
    );
  }

  return el('section', { class: 'ic-sec', 'aria-labelledby': 'pf-household-title' }, children);
}

function scheduleLink() {
  const count = Array.isArray(ROUTINE_SCHEDULE) ? ROUTINE_SCHEDULE.length : 0;
  const sub = count
    ? `Recommended doses from infancy to adulthood · ${count} age milestones`
    : 'Recommended doses from infancy to adulthood';
  return el('a', { class: 'pf-linkcard', href: '#/schedule' }, [
    el('span', { class: 'pf-linkcard__icon', 'aria-hidden': 'true' }, [icon('calendar')]),
    el('div', { class: 'pf-linkcard__body' }, [
      el('p', { class: 'pf-linkcard__title', text: 'Routine immunization schedule' }),
      el('p', { class: 'pf-linkcard__sub', text: sub }),
    ]),
    el('span', { class: 'pf-linkcard__chevron', 'aria-hidden': 'true' }, [icon('chevronRight')]),
  ]);
}

export function renderProfile(ctx = {}) {
  const state = ctx.state || {};
  const user = ctx.user || {};
  const actions = ctx.actions || {};
  const today = todayISO();
  const savedCountry = user.homeCountry || 'Canada';
  const userSettings = user.settings || {};
  const draft = {
    name: user.name || '',
    homeCountry: savedCountry,
    settings: {
      expiryAlerts: userSettings.expiryAlerts !== false,
      outbreakAlerts: userSettings.outbreakAlerts !== false,
    },
  };

  function toast(message, tone) {
    try {
      actions.toast?.(message, tone);
    } catch {
      /* Toasts are best-effort and must never break a save. */
    }
  }

  /* ---------- Account settings form ---------- */
  const countries = Array.isArray(HOME_COUNTRIES) ? [...HOME_COUNTRIES] : [];
  if (!countries.includes(savedCountry)) countries.unshift(savedCountry);
  const countrySelect = el(
    'select',
    { class: 'pf-select', id: 'pf-country', name: 'homeCountry', 'aria-describedby': 'pf-country-hint' },
    countries.map((country) => el('option', { value: country, text: country })),
  );
  countrySelect.value = savedCountry;

  const nameInput = el('input', {
    class: 'pf-input',
    id: 'pf-name',
    name: 'name',
    type: 'text',
    value: draft.name,
    maxlength: 60,
    autocomplete: 'name',
    placeholder: 'Your name',
    'aria-required': 'true',
  });

  const formError = el('p', { class: 'pf-error', id: 'pf-form-error', role: 'alert' });
  formError.hidden = true;
  const saveLabel = el('span', { text: 'Save changes' });
  const saveBtn = el('button', { class: 'ic-btn ic-btn--primary', type: 'submit' }, [
    icon('check'),
    saveLabel,
  ]);

  async function handleSave(event) {
    if (event && typeof event.preventDefault === 'function') event.preventDefault();
    const name = nameInput.value.trim().replace(/\s+/g, ' ');
    if (!name) {
      formError.textContent = 'Please enter your name before saving.';
      formError.hidden = false;
      nameInput.focus();
      return;
    }
    formError.hidden = true;
    saveBtn.disabled = true;
    saveLabel.textContent = 'Saving…';
    try {
      const result = await actions.updateProfile?.({
        name,
        homeCountry: countrySelect.value,
        settings: { ...draft.settings },
      });
      if (result && result.ok === false) {
        const message = errorText(result, 'We could not save your changes. Please try again.');
        formError.textContent = message;
        formError.hidden = false;
        toast(message, 'error');
      } else {
        draft.name = name;
        draft.homeCountry = countrySelect.value;
        toast('Profile updated', 'success');
      }
    } catch {
      formError.textContent = 'Something went wrong while saving. Please try again.';
      formError.hidden = false;
      toast('Could not save profile', 'error');
    } finally {
      saveBtn.disabled = false;
      saveLabel.textContent = 'Save changes';
    }
  }

  const toggleError = el('p', { class: 'pf-error', id: 'pf-toggle-error', role: 'alert' });
  toggleError.hidden = true;

  async function handleToggle(key, checkbox) {
    const nextSettings = { ...draft.settings, [key]: checkbox.checked };
    toggleError.hidden = true;
    toggleError.textContent = '';
    checkbox.disabled = true;
    try {
      const result = await actions.updateProfile?.({
        name: draft.name || user.name || '',
        homeCountry: draft.homeCountry,
        settings: nextSettings,
      });
      if (result && result.ok === false) {
        checkbox.checked = !checkbox.checked;
        const message = errorText(result, 'Could not save notification settings.');
        toggleError.textContent = message;
        toggleError.hidden = false;
        toast(message, 'error');
      } else {
        draft.settings = nextSettings;
        toast(nextSettings[key] ? 'Notifications turned on' : 'Notifications turned off', 'success');
      }
    } catch {
      checkbox.checked = !checkbox.checked;
      toggleError.textContent = 'Could not save notification settings. Please try again.';
      toggleError.hidden = false;
      toast('Could not save notification settings.', 'error');
    } finally {
      checkbox.disabled = false;
    }
  }

  const form = el('form', { class: 'pf-form__form', onSubmit: handleSave }, [
    el('div', { class: 'pf-field' }, [
      el('label', { class: 'pf-label', for: 'pf-name', text: 'Display name' }),
      nameInput,
    ]),
    el('div', { class: 'pf-field' }, [
      el('label', { class: 'pf-label', for: 'pf-country', text: 'Home country' }),
      countrySelect,
      el('p', {
        class: 'pf-hint',
        id: 'pf-country-hint',
        text: 'Used to match outbreak alerts near you. Choose the country you live in most of the year.',
      }),
    ]),
    formError,
    el('div', { class: 'pf-form__actions' }, [saveBtn]),
  ]);

  const settingsSection = el('section', { class: 'ic-sec', 'aria-labelledby': 'pf-settings-title' }, [
    el('div', { class: 'ic-sec__head' }, [
      el('h2', { class: 'ic-sec__title', id: 'pf-settings-title' }, [
        icon('edit'),
        el('span', { text: 'Account settings' }),
      ]),
    ]),
    el('div', { class: 'ic-card pf-form' }, [
      form,
      el('hr', { class: 'pf-divider' }),
      el('h3', { class: 'pf-subhead', id: 'pf-notify-title', text: 'Notifications' }),
      el('div', { class: 'pf-toggles', role: 'group', 'aria-labelledby': 'pf-notify-title' }, [
        toggleRow({
          id: 'pf-toggle-expiry',
          title: 'Vaccination expiry alerts',
          description: 'Warn me when a dose in the household is expired or expires within 90 days.',
          checked: draft.settings.expiryAlerts,
          onChange: (event) => handleToggle('expiryAlerts', event.target),
        }),
        toggleRow({
          id: 'pf-toggle-outbreak',
          title: 'Outbreak alerts near me',
          description: `Tell me about active outbreaks in ${draft.homeCountry} that could affect my family.`,
          checked: draft.settings.outbreakAlerts,
          onChange: (event) => handleToggle('outbreakAlerts', event.target),
        }),
      ]),
      toggleError,
      el('p', { class: 'pf-hint', text: 'Changes to notifications are saved straight away.' }),
    ]),
  ]);

  /* ---------- Backup and restore ---------- */
  const exportText = JSON.stringify(state, null, 2) ?? '{}';
  const exportArea = el('textarea', {
    class: 'pf-textarea',
    id: 'pf-export',
    'aria-label': 'Exported ImmuneCheck data as JSON',
  });
  exportArea.rows = 6;
  exportArea.readOnly = true;
  exportArea.value = exportText;

  const copyBtn = el('button', {
    class: 'ic-btn ic-btn--ghost ic-btn--sm',
    type: 'button',
    onClick: copyExport,
  }, [icon('edit'), el('span', { text: 'Copy JSON' })]);

  const downloadBtn = el('button', {
    class: 'ic-btn ic-btn--ghost ic-btn--sm',
    type: 'button',
    onClick: downloadExport,
  }, [icon('download'), el('span', { text: 'Download .json' })]);

  function downloadExport() {
    try {
      const blob = new Blob([exportText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'immunecheck-backup.json';
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Backup file downloaded', 'success');
    } catch {
      toast('Could not create a backup file in this browser.', 'error');
    }
  }

  async function copyExport() {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(exportText);
      } else {
        exportArea.focus();
        exportArea.select();
        const copied = typeof document.execCommand === 'function' && document.execCommand('copy');
        if (!copied) throw new Error('copy-unavailable');
      }
      toast('Export JSON copied to clipboard', 'success');
    } catch {
      exportArea.focus();
      exportArea.select();
      toast('Clipboard is unavailable — the JSON is selected, press Ctrl/Cmd+C to copy.', 'info');
    }
  }

  const importArea = el('textarea', {
    class: 'pf-textarea',
    id: 'pf-import',
    'aria-label': 'Paste ImmuneCheck export JSON to import',
    placeholder: 'Paste an ImmuneCheck JSON backup here…',
    onInput: () => {
      if (!importMsg.hidden) setImportMsg('', '');
    },
  });
  importArea.rows = 4;

  const importMsg = el('p', { class: 'pf-msg', role: 'status', 'aria-live': 'polite' });
  importMsg.hidden = true;
  const importLabel = el('span', { text: 'Import backup' });
  const importBtn = el('button', {
    class: 'ic-btn ic-btn--dark ic-btn--sm',
    type: 'button',
    onClick: handleImport,
  }, [icon('upload'), importLabel]);

  function setImportMsg(text, tone) {
    importMsg.hidden = !text;
    importMsg.textContent = text || '';
    importMsg.className = `pf-msg${tone ? ` pf-msg--${tone}` : ''}`;
  }

  async function handleImport() {
    const text = importArea.value.trim();
    if (!text) {
      setImportMsg('Paste an exported JSON backup before importing.', 'error');
      importArea.focus();
      return;
    }
    const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm('Importing a backup replaces all data currently stored in this browser. Continue?')
      : true;
    if (!confirmed) return;
    importBtn.disabled = true;
    importLabel.textContent = 'Importing…';
    setImportMsg('', '');
    try {
      const result = await actions.importData?.(text);
      if (result && result.ok) {
        setImportMsg('Backup imported successfully.', 'success');
        importArea.value = '';
        toast('Backup imported', 'success');
      } else {
        const message = result?.error || 'That backup could not be imported. Check that it is an ImmuneCheck export.';
        setImportMsg(message, 'error');
        toast(message, 'error');
      }
    } catch {
      const message = 'Something went wrong while importing. Please try again.';
      setImportMsg(message, 'error');
      toast(message, 'error');
    } finally {
      importBtn.disabled = false;
      importLabel.textContent = 'Import backup';
    }
  }

  const dataSection = el('section', { class: 'ic-sec', 'aria-labelledby': 'pf-data-title' }, [
    el('div', { class: 'ic-sec__head' }, [
      el('h2', { class: 'ic-sec__title', id: 'pf-data-title' }, [
        icon('download'),
        el('span', { text: 'Backup & restore' }),
      ]),
    ]),
    el('div', { class: 'ic-card pf-data' }, [
      el('div', { class: 'pf-data__block' }, [
        el('h3', { class: 'pf-data__title' }, [icon('download'), el('span', { text: 'Export data' })]),
        el('p', {
          class: 'pf-hint',
          text: 'A full snapshot of this browser’s ImmuneCheck state as JSON. Copy it somewhere safe to keep a backup.',
        }),
        exportArea,
        el('div', { class: 'pf-data__actions' }, [copyBtn, downloadBtn]),
      ]),
      el('div', { class: 'pf-data__block' }, [
        el('h3', { class: 'pf-data__title' }, [icon('upload'), el('span', { text: 'Import data' })]),
        el('p', {
          class: 'pf-hint',
          text: 'Paste a previously exported JSON backup. Importing replaces the current data in this browser.',
        }),
        importArea,
        el('div', { class: 'pf-data__actions' }, [importBtn]),
        importMsg,
      ]),
      el('p', { class: 'pf-storage-note' }, [
        icon('lock'),
        el('span', {
          text: `Everything is stored only in this browser under the localStorage key “${STORAGE_KEY}”. Nothing is uploaded to a server.`,
        }),
      ]),
    ]),
  ]);

  /* ---------- Demo controls and session ---------- */
  const resetBtn = el('button', {
    class: 'ic-btn ic-btn--danger ic-btn--sm',
    type: 'button',
    onClick: handleReset,
  }, [icon('refresh'), el('span', { text: 'Reset demo data' })]);

  async function handleReset() {
    const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
      ? window.confirm('Reset everything back to the demo household? All records and changes in this browser will be replaced.')
      : true;
    if (!confirmed) return;
    resetBtn.disabled = true;
    try {
      await actions.resetDemo?.();
    } catch {
      resetBtn.disabled = false;
      toast('Could not reset the demo data.', 'error');
    }
  }

  const logoutBtn = el('button', {
    class: 'ic-btn ic-btn--ghost ic-btn--sm',
    type: 'button',
    onClick: handleLogout,
  }, [icon('logout'), el('span', { text: 'Log out' })]);

  async function handleLogout() {
    logoutBtn.disabled = true;
    try {
      await actions.logout?.();
    } catch {
      logoutBtn.disabled = false;
      toast('Could not log out. Please try again.', 'error');
    }
  }

  const dangerCard = el('section', { class: 'ic-card pf-danger', 'aria-labelledby': 'pf-danger-title' }, [
    el('h3', { class: 'pf-danger__title', id: 'pf-danger-title' }, [
      icon('refresh'),
      el('span', { text: 'Demo controls & session' }),
    ]),
    el('p', {
      class: 'pf-hint',
      text: 'Resetting restores the sample household and signs you out. Logging out keeps your saved data on this device.',
    }),
    el('div', { class: 'pf-danger__actions' }, [resetBtn, logoutBtn]),
  ]);

  const aboutCard = el('section', { class: 'ic-card pf-about', 'aria-labelledby': 'pf-about-title' }, [
    el('h3', { class: 'pf-about__title', id: 'pf-about-title' }, [
      icon('info'),
      el('span', { text: 'About ImmuneCheck' }),
    ]),
    el('p', {
      class: 'pf-about__text',
      text: 'ImmuneCheck began as a student hackathon project and is now a web prototype. It keeps a household’s vaccination records in one place, flags doses that are expired or nearing expiry, filters travel vaccine requirements for the active family member, and tracks demo outbreaks on a world map with alerts.',
    }),
    el('p', { class: 'pf-about__tag', text: 'Web prototype · Offline-friendly · Demo data only' }),
  ]);

  const disclaimer = el('p', { class: 'ic-disclaimer' }, [
    icon('shield'),
    el('p', {}, [
      el('strong', { text: 'Medical disclaimer. ' }),
      el('span', {
        text: 'ImmuneCheck is a demo prototype for organising vaccination records and does not provide medical advice, diagnosis or treatment. Vaccine schedules, expiry windows and travel requirements are simplified for demonstration. Always talk to a doctor, pharmacist or travel clinic about your immunisations.',
      }),
    ]),
  ]);

  return el('div', { class: 'ic-view pf-view' }, [
    topbar(ctx),
    identityCard(user),
    settingsSection,
    householdSection(user, today),
    scheduleLink(),
    dataSection,
    dangerCard,
    aboutCard,
    disclaimer,
    el('p', { class: 'pf-footer', text: 'ImmuneCheck web prototype · Demo data only' }),
  ]);
}
