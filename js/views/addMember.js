/**
 * Add family member screen (#/add-member).
 * Creates a household member through ctx.actions.addMember and opens their
 * vaccination record on success.
 */

import { el, qs, clear } from '../ui/dom.js';
import {
  topBar,
  avatar,
  iconButton,
  field,
  notice,
  setFormErrors,
  clearFormErrors,
} from '../ui/components.js';
import { RELATIONSHIPS, MEMBER_COLORS } from '../core/records.js';
import { validateMemberInput } from '../core/validation.js';

const FALLBACK_COLORS = ['#5eb5df', '#f6a04d', '#8e7dff', '#3fbf8f', '#ef6f9b', '#4d8fd6'];

function nextMemberColor(members) {
  const palette = Array.isArray(MEMBER_COLORS) && MEMBER_COLORS.length > 0
    ? MEMBER_COLORS
    : FALLBACK_COLORS;
  const list = Array.isArray(members) ? members : [];
  const used = new Set(list.map((member) => String((member && member.color) || '').toLowerCase()));
  const free = palette.find((color) => !used.has(String(color).toLowerCase()));
  if (free) return free;
  return palette[list.length % palette.length];
}

export function renderAddMember(ctx) {
  const { user, actions } = ctx;
  let busy = false;
  const members = Array.isArray(user && user.members) ? user.members : [];
  const previewColor = nextMemberColor(members);

  /* ---------- Top bar ---------- */

  const bar = topBar({
    title: 'Add Family Member',
    left: iconButton('chevronLeft', 'Back to My Records', { href: '#/family' }),
  });

  /* ---------- Lead ---------- */

  const lead = el('div', { class: 'page-lead' }, [
    el('h2', { class: 'page-lead-title', text: 'Who are you adding?' }),
    el('p', {
      class: 'page-lead-text',
      text: 'Add a partner, child, parent or friend whose vaccinations you help keep track of.',
    }),
  ]);

  /* ---------- Fields ---------- */

  const relationshipChoices = (Array.isArray(RELATIONSHIPS) ? RELATIONSHIPS : [])
    .filter(Boolean)
    .map((relationship) => ({ value: String(relationship), label: String(relationship) }));

  const nameField = field({
    id: 'member-name',
    name: 'name',
    label: 'Full name',
    type: 'text',
    placeholder: 'e.g. Jamie Lee',
    autocomplete: 'off',
    iconName: 'user',
    maxlength: 60,
    required: true,
  });

  const relationshipField = field({
    id: 'member-relationship',
    name: 'relationship',
    label: 'Relationship',
    control: 'select',
    placeholder: 'Select relationship',
    options: relationshipChoices,
    hint: 'This helps you tell family members apart.',
    required: true,
  });

  const nameInput = nameField.control;
  const relationshipSelect = relationshipField.control;

  /* ---------- Live avatar preview ---------- */

  const previewAvatarSlot = el('span', { class: 'member-preview-avatar' });
  const previewName = el('p', { class: 'member-preview-name', text: 'New family member' });
  const previewSub = el('p', {
    class: 'member-preview-sub',
    text: 'Their initials will appear on the My Records screen.',
  });

  const preview = el('div', { class: 'member-preview' }, [
    previewAvatarSlot,
    el('div', { class: 'member-preview-main' }, [previewName, previewSub]),
  ]);

  function updatePreview() {
    const rawName = nameInput.value.trim();
    const relationship = relationshipSelect.value;
    clear(previewAvatarSlot);
    previewAvatarSlot.appendChild(avatar(rawName || '?', previewColor, { size: 'lg' }));
    previewName.textContent = rawName || 'New family member';
    previewSub.textContent = relationship
      ? `Relationship: ${relationship}`
      : 'Their initials will appear on the My Records screen.';
  }

  nameInput.addEventListener('input', updatePreview);
  relationshipSelect.addEventListener('change', updatePreview);
  updatePreview();

  /* ---------- Form ---------- */

  const formAlert = el('div', { class: 'form-alert', 'aria-live': 'assertive' });

  function setFormAlert(message) {
    clear(formAlert);
    if (message) formAlert.appendChild(notice(message, 'error'));
  }

  const submitLabel = 'Save Family Member';
  const submitBtn = el('button', {
    type: 'submit',
    class: 'btn btn-primary btn-block btn-lg',
    id: 'member-submit',
    text: submitLabel,
  });

  const cancelLink = el('a', {
    class: 'btn btn-secondary btn-block',
    href: '#/family',
    text: 'Cancel',
  });

  function showErrors(errors = {}) {
    const remaining = setFormErrors(form, errors || {});
    const unmatched = Object.values(remaining).filter(Boolean);
    if (unmatched.length > 0) {
      setFormAlert(unmatched[0]);
    } else if (!qs('.field--invalid', form)) {
      setFormAlert('We could not add this family member. Please try again.');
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
      name: nameInput.value.trim(),
      relationship: relationshipSelect.value,
    };

    const check = validateMemberInput(payload);
    if (!check.valid) {
      showErrors(check.errors || {});
      return;
    }

    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving…';

    try {
      const result = await actions.addMember(payload);
      if (result && result.ok && result.member) {
        actions.toast(`${result.member.name} was added to your family.`, 'success');
        ctx.navigate(`/member/${encodeURIComponent(result.member.id)}`);
        return;
      }
      showErrors((result && result.errors) || (result && result.error ? { form: result.error } : {}));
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
    id: 'member-form',
    novalidate: true,
    onSubmit: handleSubmit,
  }, [
    formAlert,
    preview,
    nameField,
    relationshipField,
    el('div', { class: 'form-actions' }, [submitBtn, cancelLink]),
  ]);

  return el('section', { class: 'view view--form' }, [
    bar,
    el('div', { class: 'page-body' }, [
      lead,
      form,
      el('p', {
        class: 'page-footnote',
        text: 'After saving you can add vaccinations for this person straight away.',
      }),
    ]),
  ]);
}
