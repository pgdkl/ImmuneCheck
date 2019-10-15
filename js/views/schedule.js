/**
 * Routine schedule view — route #/schedule.
 * Lists ROUTINE_SCHEDULE milestones as cards (age, vaccine names resolved via
 * getVaccine(), notes), with a call to action to log a dose and a disclaimer.
 */
import { el } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { ROUTINE_SCHEDULE } from '../data/schedules.js';
import { getVaccine } from '../data/vaccines.js';

function resolveActiveMember(ctx) {
  if (ctx.activeMember) return ctx.activeMember;
  const members = Array.isArray(ctx.user?.members) ? ctx.user.members : [];
  const activeId = ctx.state?.activeMemberId;
  return members.find((member) => member.id === activeId) || null;
}

function topbar(ctx) {
  return el('header', { class: 'ic-topbar' }, [
    el('button', {
      class: 'ic-topbar__btn',
      type: 'button',
      'aria-label': 'Back to profile',
      onClick: () => ctx.navigate?.('#/profile'),
    }, [icon('chevronLeft')]),
    el('div', { class: 'ic-topbar__text' }, [
      el('h1', { class: 'ic-topbar__title', text: 'Routine Schedule' }),
      el('p', { class: 'ic-topbar__sub', text: 'Immunization milestones by age' }),
    ]),
    el('span', { class: 'ic-topbar__spacer', 'aria-hidden': 'true' }),
  ]);
}

function scheduleCard(item, index) {
  const ids = Array.isArray(item.vaccines) ? item.vaccines : [];
  const vaccines = ids.map((id) => {
    const vaccine = getVaccine(id);
    return {
      id,
      name: vaccine?.name || String(id),
      description: vaccine?.description || '',
      notes: vaccine?.notes || '',
    };
  });
  const age = item.age || 'Age not specified';
  const ageId = `sch-age-${index}`;

  const card = el('article', { class: 'sch-card', 'aria-labelledby': ageId }, [
    el('div', { class: 'sch-card__head' }, [
      el('h3', { class: 'sch-card__age', id: ageId }, [icon('clock'), el('span', { text: age })]),
      el('span', {
        class: 'sch-card__count',
        text: `${vaccines.length} ${vaccines.length === 1 ? 'vaccine' : 'vaccines'}`,
      }),
    ]),
  ]);

  if (vaccines.length) {
    card.append(
      el('ul', { class: 'sch-card__vaccines', 'aria-label': `Vaccines recommended at ${age}` }, vaccines.map((vaccine) => {
        const tip = [vaccine.description, vaccine.notes].filter(Boolean).join(' ');
        return el('li', { class: 'sch-vaccine', title: tip || vaccine.name }, [
          el('span', { text: vaccine.name }),
        ]);
      })),
    );
  } else {
    card.append(
      el('p', { class: 'sch-card__notes' }, [
        icon('info'),
        el('span', { text: 'No specific vaccines are listed for this milestone.' }),
      ]),
    );
  }

  if (item.notes) {
    card.append(
      el('p', { class: 'sch-card__notes' }, [icon('info'), el('span', { text: item.notes })]),
    );
  }

  return el('li', { class: 'sch-item' }, [card]);
}

function shortAge(age) {
  const text = String(age || '').trim();
  if (!text) return 'Age';
  const paren = text.indexOf(' (');
  return paren > 0 ? text.slice(0, paren) : text;
}

function ctaCard(activeMember) {
  const actions = [];
  if (activeMember) {
    actions.push(
      el('a', {
        class: 'ic-btn ic-btn--primary ic-btn--sm',
        href: `#/member/${encodeURIComponent(activeMember.id)}/add`,
        'aria-label': `Add a vaccination for ${activeMember.name}`,
      }, [icon('plus'), el('span', { text: `Add dose for ${activeMember.name}` })]),
    );
  }
  actions.push(
    el('a', { class: 'ic-btn ic-btn--ghost ic-btn--sm', href: '#/family' }, [
      icon('user'),
      el('span', { text: 'My Records' }),
    ]),
  );

  return el('section', { class: 'sch-cta', 'aria-labelledby': 'sch-cta-title' }, [
    el('h2', { class: 'sch-cta__title', id: 'sch-cta-title', text: 'Received a vaccine recently?' }),
    el('p', {
      class: 'sch-cta__text',
      text: activeMember
        ? `Keep ${activeMember.name}'s records current by logging the dose and the date it was given.`
        : 'Keep your family’s records current by logging the dose and the date it was given.',
    }),
    el('div', { class: 'sch-cta__actions' }, actions),
  ]);
}

export function renderSchedule(ctx = {}) {
  const items = Array.isArray(ROUTINE_SCHEDULE) ? ROUTINE_SCHEDULE : [];
  const activeMember = resolveActiveMember(ctx);

  const view = el('div', { class: 'ic-view sch-view' }, [topbar(ctx)]);

  view.append(
    el('section', { class: 'ic-card sch-intro', 'aria-labelledby': 'sch-intro-title' }, [
      el('span', { class: 'sch-intro__icon', 'aria-hidden': 'true' }, [icon('calendar')]),
      el('div', {}, [
        el('h2', { class: 'sch-intro__title', id: 'sch-intro-title', text: 'Routine immunization schedule' }),
        el('p', {
          class: 'sch-intro__text',
          text: `A simplified guide to the vaccines recommended at each age, from infancy through adulthood${items.length ? ` (${items.length} milestones)` : ''}.`,
        }),
      ]),
    ]),
  );

  if (items.length) {
    const cards = [];
    const reduceMotion = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function jumpTo(index) {
      const card = cards[index];
      if (!card) return;
      card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      card.tabIndex = -1;
      card.focus({ preventScroll: true });
    }

    const list = el('ol', { class: 'sch-list', 'aria-label': 'Routine immunization schedule by age' });
    items.forEach((item, index) => {
      const row = scheduleCard(item, index);
      cards[index] = row.querySelector('.sch-card');
      list.append(row);
    });

    if (items.length > 1) {
      view.append(
        el('ul', { class: 'sch-jump', 'aria-label': 'Jump to an age milestone' },
          items.map((item, index) => el('li', { class: 'sch-jump__item' }, [
            el('button', {
              class: 'sch-jump__chip',
              type: 'button',
              'aria-label': `Jump to ${item.age || `milestone ${index + 1}`}`,
              onClick: () => jumpTo(index),
            }, [el('span', { text: shortAge(item.age) })]),
          ]))),
      );
    }

    view.append(list);
  } else {
    view.append(
      el('div', { class: 'ic-empty' }, [
        el('span', { class: 'ic-empty__icon', 'aria-hidden': 'true' }, [icon('calendar')]),
        el('h2', { class: 'ic-empty__title', text: 'Schedule not available' }),
        el('p', {
          class: 'ic-empty__text',
          text: 'The routine immunization schedule could not be loaded right now. Please try again later.',
        }),
      ]),
    );
  }

  view.append(ctaCard(activeMember));

  view.append(
    el('p', { class: 'ic-disclaimer' }, [
      icon('info'),
      el('p', {}, [
        el('strong', { text: 'Not medical advice. ' }),
        el('span', {
          text: 'This schedule is a simplified demo for the ImmuneCheck prototype. Recommended vaccines and timing vary by country, age, pregnancy, health conditions and previous doses. Always confirm your immunization plan with a doctor, pharmacist or public health clinic.',
        }),
      ]),
    ]),
  );

  return view;
}
