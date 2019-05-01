/**
 * Sign-up screen (#/signup).
 * Collects name, email, password and home country, validates inline and
 * creates an account through ctx.actions.signup.
 */

import { el } from '../ui/dom.js';
import { field, iconButton } from '../ui/components.js';
import { HOME_COUNTRIES } from '../data/destinations.js';

export function renderSignup(ctx) {
  /* ---------- Hero ---------- */

  const hero = el('div', { class: 'auth-hero auth-hero--compact' }, [
    iconButton('chevronLeft', 'Back to sign in', { href: '#/login', className: 'auth-back' }),
    el('div', { class: 'auth-logo-badge' }, [
      el('img', {
        class: 'auth-logo',
        src: 'Logos/IC.svg',
        alt: '',
        width: '44',
        height: '30',
      }),
    ]),
    el('h1', { class: 'auth-brand', text: 'Create your account' }),
    el('p', {
      class: 'auth-tagline',
      text: 'Start tracking vaccinations for you and your family in under a minute.',
    }),
  ]);

  /* ---------- Fields ---------- */

  const formAlert = el('div', { class: 'form-alert', 'aria-live': 'assertive' });

  const nameField = field({
    id: 'signup-name',
    name: 'name',
    label: 'Full name',
    type: 'text',
    placeholder: 'e.g. Jamie Lee',
    autocomplete: 'name',
    iconName: 'user',
    maxlength: 60,
    required: true,
  });

  const emailField = field({
    id: 'signup-email',
    name: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'you@example.com',
    autocomplete: 'email',
    iconName: 'mail',
    required: true,
  });

  const passwordField = field({
    id: 'signup-password',
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'Create a password',
    autocomplete: 'new-password',
    iconName: 'lock',
    hint: 'At least 8 characters, including a letter and a number.',
    required: true,
  });

  const confirmField = field({
    id: 'signup-confirm',
    name: 'confirmPassword',
    label: 'Confirm password',
    type: 'password',
    placeholder: 'Re-enter your password',
    autocomplete: 'new-password',
    iconName: 'lock',
    required: true,
  });

  const countryChoices = (Array.isArray(HOME_COUNTRIES) ? HOME_COUNTRIES : [])
    .filter(Boolean)
    .map((country) => ({ value: String(country), label: String(country) }));
  if (!countryChoices.some((choice) => choice.value === 'Canada')) {
    countryChoices.unshift({ value: 'Canada', label: 'Canada' });
  }

  const countryField = field({
    id: 'signup-country',
    name: 'homeCountry',
    label: 'Home country',
    control: 'select',
    options: countryChoices,
    value: 'Canada',
    hint: 'Used to highlight disease outbreaks near you.',
    required: true,
  });

  const nameInput = nameField.control;
  const emailInput = emailField.control;
  const passwordInput = passwordField.control;
  const confirmInput = confirmField.control;
  const countrySelect = countryField.control;

  const submitLabel = 'Create Account';
  const submitBtn = el('button', {
    type: 'submit',
    class: 'btn btn-primary btn-block btn-lg',
    id: 'signup-submit',
    text: submitLabel,
  });

  const form = el('form', {
    class: 'form auth-form',
    id: 'signup-form',
    novalidate: true,
  }, [
    formAlert,
    nameField,
    emailField,
    passwordField,
    confirmField,
    countryField,
    submitBtn,
  ]);

  /* ---------- Card ---------- */

  const card = el('div', { class: 'auth-card card' }, [
    el('h2', { class: 'auth-title', text: 'Sign up' }),
    el('p', {
      class: 'auth-subtitle',
      text: 'Your first family member profile is created automatically from your name.',
    }),
    form,
    el('p', { class: 'auth-switch' }, [
      'Already have an account? ',
      el('a', { class: 'link', href: '#/login', text: 'Sign in' }),
    ]),
  ]);

  return el('section', { class: 'view view--auth auth-view auth-view--signup' }, [
    hero,
    card,
    el('p', {
      class: 'auth-disclaimer',
      text: 'Demo prototype for educational use. Your records stay in this browser. Not medical advice.',
    }),
  ]);
}
