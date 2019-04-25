/**
 * Login screen (#/login).
 * Guest-only route: offers email/password sign-in, a link to sign up,
 * a demo account shortcut and an expandable "Learn More" panel.
 */

import { el, qs, clear } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import {
  field,
  notice,
  setFormErrors,
  clearFormErrors,
} from '../ui/components.js';
import { validateLogin } from '../core/validation.js';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../core/auth.js';

export function renderLogin(ctx) {
  const { actions } = ctx;
  let busy = false;

  /* ---------- Hero ---------- */

  const hero = el('div', { class: 'auth-hero' }, [
    el('div', { class: 'auth-logo-badge' }, [
      el('img', {
        class: 'auth-logo',
        src: 'Logos/IC.svg',
        alt: '',
        width: '68',
        height: '46',
      }),
    ]),
    el('p', { class: 'auth-eyebrow', text: 'Vaccination records · Travel health' }),
    el('h1', { class: 'auth-brand', text: 'ImmuneCheck' }),
    el('p', {
      class: 'auth-tagline',
      text: "Know what's up to date, what's expiring, and what you need before you travel.",
    }),
  ]);

  /* ---------- Form ---------- */

  const formAlert = el('div', { class: 'form-alert', 'aria-live': 'assertive' });

  function setFormAlert(message) {
    clear(formAlert);
    if (message) formAlert.appendChild(notice(message, 'error'));
  }

  const emailField = field({
    id: 'login-email',
    name: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'you@example.com',
    autocomplete: 'email',
    iconName: 'mail',
    required: true,
  });

  const passwordField = field({
    id: 'login-password',
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'Your password',
    autocomplete: 'current-password',
    iconName: 'lock',
    required: true,
  });

  const emailInput = emailField.control;
  const passwordInput = passwordField.control;

  const submitLabel = 'Sign In';
  const submitBtn = el('button', {
    type: 'submit',
    class: 'btn btn-primary btn-block btn-lg',
    id: 'login-submit',
    text: submitLabel,
  });

  const form = el('form', {
    class: 'form auth-form',
    id: 'login-form',
    novalidate: true,
    onSubmit: handleSubmit,
  }, [formAlert, emailField, passwordField, submitBtn]);

  const signUpBtn = el('button', {
    type: 'button',
    class: 'btn btn-secondary btn-block',
    id: 'login-signup',
    text: 'Sign Up',
    onClick: () => ctx.navigate('/signup'),
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    clearFormErrors(form);
    setFormAlert('');

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const check = validateLogin({ email, password });

    if (!check.valid) {
      const remaining = setFormErrors(form, check.errors);
      const leftover = Object.values(remaining).filter(Boolean);
      if (leftover.length > 0) setFormAlert(leftover[0]);
      const firstInvalid = qs('.field--invalid .input', form);
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in…';

    try {
      const result = await actions.login(email, password);
      if (result && result.ok) {
        // The app persists the session and navigates to #/family.
        return;
      }
      setFormAlert((result && result.error) || 'We could not sign you in. Please check your details and try again.');
      passwordInput.focus();
      passwordInput.select();
    } catch (error) {
      setFormAlert('Something went wrong while signing in. Please try again.');
    } finally {
      busy = false;
      submitBtn.disabled = false;
      submitBtn.textContent = submitLabel;
    }
  }

  /* ---------- Forgot password ---------- */

  const forgotNote = el('p', {
    class: 'auth-note',
    id: 'login-forgot-note',
    role: 'status',
    hidden: true,
    text: "Password reset isn't available in this demo prototype. Use the demo account below, or create a new account with Sign Up.",
  });

  const forgotBtn = el('button', {
    type: 'button',
    class: 'auth-forgot',
    id: 'login-forgot',
    'aria-expanded': 'false',
    'aria-controls': 'login-forgot-note',
    text: 'Forgot Password?',
    onClick: () => {
      const willShow = forgotNote.hidden;
      forgotNote.hidden = !willShow;
      forgotBtn.setAttribute('aria-expanded', String(willShow));
    },
  });

  /* ---------- Card ---------- */

  const card = el('div', { class: 'auth-card card' }, [
    el('h2', { class: 'auth-title', text: 'Sign in' }),
    el('p', {
      class: 'auth-subtitle',
      text: "Welcome back. Sign in to view your family's vaccination records.",
    }),
    form,
    el('div', { class: 'auth-alt' }, [signUpBtn, forgotBtn, forgotNote]),
  ]);

  /* ---------- Demo account ---------- */

  const demoBtn = el('button', {
    type: 'button',
    class: 'btn btn-secondary btn-block',
    id: 'login-demo',
    onClick: useDemoAccount,
  }, [icon('user'), el('span', { text: 'Use demo account' })]);

  function useDemoAccount() {
    if (busy) return;
    clearFormErrors(form);
    setFormAlert('');
    emailInput.value = DEMO_EMAIL;
    passwordInput.value = DEMO_PASSWORD;
    if (typeof form.requestSubmit === 'function') {
      form.requestSubmit();
    } else {
      submitBtn.click();
    }
  }

  const demoPanel = el('div', { class: 'card auth-panel demo-card' }, [
    el('h2', { class: 'panel-heading' }, [
      icon('info'),
      el('span', { text: 'Demo account' }),
    ]),
    el('p', {
      class: 'demo-text',
      text: 'Exploring the prototype? Sign in with the shared demo family and browse its sample records.',
    }),
    el('dl', { class: 'demo-creds' }, [
      el('dt', { text: 'Email' }),
      el('dd', {}, [el('code', { text: DEMO_EMAIL })]),
      el('dt', { text: 'Password' }),
      el('dd', {}, [el('code', { text: DEMO_PASSWORD })]),
    ]),
    demoBtn,
  ]);

  /* ---------- Learn more ---------- */

  const learnPanel = el('div', {
    class: 'learn-panel',
    id: 'login-learn-panel',
    hidden: true,
  }, [
    el('p', {
      text: "ImmuneCheck keeps your family's vaccination records in one place, flags expired and soon-to-expire vaccines, and shows what you may need before travelling.",
    }),
    el('ul', { class: 'learn-list' }, [
      el('li', {}, [icon('check'), el('span', { text: 'Colour-coded records sorted by urgency' })]),
      el('li', {}, [icon('check'), el('span', { text: 'Travel vaccine checks for each family member' })]),
      el('li', {}, [icon('check'), el('span', { text: 'Outbreak alerts for your home country' })]),
    ]),
    el('p', {
      class: 'learn-footnote',
      text: 'This is a student prototype: vaccine data is simplified and nothing here is medical advice. Records are stored only in this browser.',
    }),
  ]);

  const learnToggle = el('button', {
    type: 'button',
    class: 'learn-toggle',
    id: 'login-learn-toggle',
    'aria-expanded': 'false',
    'aria-controls': 'login-learn-panel',
    onClick: () => {
      const willShow = learnPanel.hidden;
      learnPanel.hidden = !willShow;
      learnToggle.setAttribute('aria-expanded', String(willShow));
    },
  }, [el('span', { text: 'Learn More' }), icon('chevronDown')]);

  const learnCard = el('div', { class: 'card auth-panel learn-card' }, [learnToggle, learnPanel]);

  const root = el('section', { class: 'view view--auth auth-view auth-view--login' }, [
    hero,
    card,
    el('div', { class: 'auth-extra' }, [demoPanel, learnCard]),
    el('p', {
      class: 'auth-disclaimer',
      text: 'Demo prototype for educational use. Your records stay in this browser. Not medical advice.',
    }),
  ]);

  return root;
}
