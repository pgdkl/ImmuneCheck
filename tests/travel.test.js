import test from 'node:test';
import assert from 'node:assert/strict';

import { DESTINATIONS, getDestination } from '../js/data/destinations.js';
import { getVaccine } from '../js/data/vaccines.js';
import { addRecord, createMember } from '../js/core/records.js';
import {
    getTravelPlan,
    getTripSummary,
    normalizeSearch,
    searchDestinations
} from '../js/core/travel.js';

const NOW = '2019-04-11';

const FIXTURE = [
    { id: 'brazil', name: 'Brazil', region: 'South America' },
    { id: 'south-africa', name: 'South Africa', region: 'Africa' },
    { id: 'argentina', name: 'Argentina', region: 'South America' },
    { id: 'spain', name: 'Spain', region: 'Europe' },
    { id: 'india', name: 'India', region: 'Asia' },
    { id: 'indonesia', name: 'Indonesia', region: 'Asia' },
    { id: 'united-kingdom', name: 'United Kingdom', region: 'Europe' },
    { id: 'central-african-republic', name: 'Central African Republic', region: 'Africa' }
];

function ids(results) {
    return results.map((item) => item.id);
}

test('normalizeSearch trims and lowercases input', () => {
    assert.equal(normalizeSearch('  Brazil  '), 'brazil');
    assert.equal(normalizeSearch('SOUTH America'), 'south america');
    assert.equal(normalizeSearch('  MiXeD   Case '), 'mixed   case');
    assert.equal(normalizeSearch(''), '');
    assert.equal(normalizeSearch('   '), '');
    assert.equal(normalizeSearch(null), '');
    assert.equal(normalizeSearch(undefined), '');
    assert.equal(normalizeSearch(42), '42');
});

test('an empty query returns every destination sorted by name', () => {
    const results = searchDestinations(FIXTURE, '');
    assert.deepEqual(ids(results), [
        'argentina', 'brazil', 'central-african-republic', 'india',
        'indonesia', 'south-africa', 'spain', 'united-kingdom'
    ]);
    const blank = searchDestinations(FIXTURE, '   ');
    assert.deepEqual(ids(blank), ids(results));
    const missingQuery = searchDestinations(FIXTURE);
    assert.deepEqual(ids(missingQuery), ids(results));
});

test('searchDestinations ranks name prefix matches before name substrings and regions', () => {
    // Prefix: South Africa. Region: Argentina and Brazil (South America).
    assert.deepEqual(ids(searchDestinations(FIXTURE, 'south')), ['south-africa', 'argentina', 'brazil']);
    // Prefix: India, Indonesia. Substring: Argentina, Spain, United Kingdom.
    assert.deepEqual(ids(searchDestinations(FIXTURE, 'in')), [
        'india', 'indonesia', 'argentina', 'spain', 'united-kingdom'
    ]);
    // Region only: Argentina and Brazil, sorted by name.
    assert.deepEqual(ids(searchDestinations(FIXTURE, 'america')), ['argentina', 'brazil']);
    // Substring: Central African Republic, South Africa.
    assert.deepEqual(ids(searchDestinations(FIXTURE, 'africa')), [
        'central-african-republic', 'south-africa'
    ]);
});

test('searchDestinations ignores case and surrounding whitespace', () => {
    assert.deepEqual(ids(searchDestinations(FIXTURE, '  SOUTH  ')), ['south-africa', 'argentina', 'brazil']);
    assert.deepEqual(ids(searchDestinations(FIXTURE, 'bRaZiL')), ['brazil']);
    assert.deepEqual(ids(searchDestinations(FIXTURE, '  InDoNeSiA ')), ['indonesia']);
});

test('searchDestinations returns an empty array when nothing matches', () => {
    assert.deepEqual(searchDestinations(FIXTURE, 'atlantis'), []);
    assert.deepEqual(searchDestinations(FIXTURE, 'zzz'), []);
    assert.deepEqual(searchDestinations([], 'brazil'), []);
    assert.deepEqual(searchDestinations(null, 'brazil'), []);
});

test('searchDestinations works with the full destination catalog', () => {
    const byName = [...DESTINATIONS].sort((a, b) => a.name.localeCompare(b.name));
    const all = searchDestinations(DESTINATIONS, '');
    assert.notEqual(all, DESTINATIONS, 'should return a new array');
    assert.deepEqual(all.map((item) => item.id), byName.map((item) => item.id));
    assert.equal(all[0].name, 'Australia');
    assert.equal(all[all.length - 1].name, 'Vietnam');
    assert.deepEqual(ids(searchDestinations(DESTINATIONS, 'united')), ['unitedKingdom', 'unitedStates']);
    assert.deepEqual(ids(searchDestinations(DESTINATIONS, 'bra')), ['brazil']);
    assert.deepEqual(ids(searchDestinations(DESTINATIONS, 'kenya')), ['kenya']);
    assert.deepEqual(ids(searchDestinations(undefined, 'japan')), ['japan']);
    assert.deepEqual(searchDestinations(DESTINATIONS, 'canada'), []);
    const asia = searchDestinations(DESTINATIONS, 'asia');
    assert.ok(asia.length >= 6);
    assert.ok(asia.every((destination) => destination.region === 'Asia'));
    assert.deepEqual(asia.map((item) => item.name), asia.map((item) => item.name).slice().sort((a, b) => a.localeCompare(b)));
});

function memberWith(entries, name = 'Traveller') {
    let member = createMember({ name, relationship: 'Self', color: '#ff5a57' });
    for (const [vaccineId, administeredOn] of entries) {
        member = addRecord(member, { vaccineId, administeredOn });
    }
    return member;
}

test('getTravelPlan lists every required and recommended vaccine as missing for a new member', () => {
    const member = createMember({ name: 'New Traveller', relationship: 'Self' });
    const brazil = getDestination('brazil');
    const plan = getTravelPlan(member, brazil, NOW);
    assert.equal(plan.destination, brazil);
    assert.deepEqual(plan.required.map((need) => need.vaccine.id), ['yellowFever']);
    assert.deepEqual(plan.recommended.map((need) => need.vaccine.id), ['hepatitisA', 'typhoid']);
    assert.equal(plan.covered.length, 0);
    assert.equal(plan.neededCount, 3);
    for (const need of [...plan.required, ...plan.recommended]) {
        assert.equal(need.state, 'missing');
        assert.equal(need.status, null);
        assert.deepEqual(need.vaccine, getVaccine(need.vaccine.id));
    }
    const summary = getTripSummary(member, brazil, NOW);
    assert.deepEqual(summary, {
        requiredNeeded: 1,
        recommendedNeeded: 2,
        covered: 0,
        totalNeeded: 3,
        isComplete: false
    });
});

test('getTravelPlan moves up-to-date vaccinations into covered', () => {
    const member = memberWith([
        ['yellowFever', '2017-01-01'],
        ['hepatitisA', '2018-01-01'],
        ['typhoid', '2018-06-01']
    ]);
    const plan = getTravelPlan(member, getDestination('brazil'), NOW);
    assert.deepEqual(plan.required, []);
    assert.deepEqual(plan.recommended, []);
    assert.equal(plan.neededCount, 0);
    assert.deepEqual(plan.covered.map((entry) => entry.vaccine.id), ['yellowFever', 'hepatitisA', 'typhoid']);
    for (const entry of plan.covered) {
        assert.equal(entry.status.code, 'ok');
        assert.equal(entry.status.tone, 'green');
    }
    const summary = getTripSummary(member, getDestination('brazil'), NOW);
    assert.deepEqual(summary, {
        requiredNeeded: 0,
        recommendedNeeded: 0,
        covered: 3,
        totalNeeded: 0,
        isComplete: true
    });
});

test('getTravelPlan reports soon and expired states with their status attached', () => {
    // Typhoid lasts 36 months: 2016-06-11 + 36 months = 2019-06-11, 61 days after NOW.
    const member = memberWith([
        ['typhoid', '2016-06-11'],
        ['hepatitisA', '2015-01-01']
    ]);
    const plan = getTravelPlan(member, getDestination('brazil'), NOW);
    assert.equal(plan.required.length, 1);
    assert.equal(plan.required[0].vaccine.id, 'yellowFever');
    assert.equal(plan.required[0].state, 'missing');

    // hepatitis A is covered, so only typhoid remains in recommended.
    assert.deepEqual(plan.recommended.map((need) => [need.vaccine.id, need.state]), [['typhoid', 'soon']]);
    assert.equal(plan.recommended[0].vaccine.id, 'typhoid');
    assert.equal(plan.recommended[0].state, 'soon');
    assert.equal(plan.recommended[0].status.code, 'soon');
    assert.equal(plan.recommended[0].status.daysLeft, 61);
    assert.equal(plan.recommended[0].status.expiresOn, '2019-06-11');
    assert.deepEqual(plan.covered.map((entry) => entry.vaccine.id), ['hepatitisA']);
    assert.equal(plan.neededCount, 2);

    const tetanusDestination = {
        id: 'tetanus-only',
        name: 'Tetanus Only',
        region: 'Test',
        required: ['tetanus'],
        recommended: [],
        notes: ''
    };
    const expiredMember = memberWith([['tetanus', '2008-04-11']]);
    const expiredPlan = getTravelPlan(expiredMember, tetanusDestination, NOW);
    assert.equal(expiredPlan.required.length, 1);
    assert.equal(expiredPlan.required[0].state, 'expired');
    assert.equal(expiredPlan.required[0].status.code, 'expired');
    assert.equal(expiredPlan.required[0].status.daysLeft, -365);
    assert.equal(expiredPlan.covered.length, 0);
    assert.equal(expiredPlan.neededCount, 1);
    assert.equal(getTripSummary(expiredMember, tetanusDestination, NOW).isComplete, false);
});

test('getTravelPlan uses the latest record for each vaccine', () => {
    const oldTetanus = memberWith([['tetanus', '2000-01-01']]);
    const refreshed = addRecord(oldTetanus, { vaccineId: 'tetanus', administeredOn: '2015-04-11' });
    const destination = { id: 't', name: 'T', region: 'Test', required: ['tetanus'], recommended: [], notes: '' };

    const oldPlan = getTravelPlan(oldTetanus, destination, NOW);
    assert.equal(oldPlan.required[0].state, 'expired');

    const newPlan = getTravelPlan(refreshed, destination, NOW);
    assert.equal(newPlan.required.length, 0);
    assert.equal(newPlan.covered.length, 1);
    assert.equal(newPlan.covered[0].status.code, 'ok');
    assert.equal(newPlan.covered[0].status.expiresOn, '2025-04-11');
    assert.equal(newPlan.neededCount, 0);
});

test('getTravelPlan respects a custom near-expiry window', () => {
    const member = memberWith([['typhoid', '2016-08-11']]);
    const destination = { id: 't', name: 'T', region: 'Test', required: ['typhoid'], recommended: [], notes: '' };
    // Expires 2019-08-11: 122 days after NOW, outside the default 90-day window.
    const defaultPlan = getTravelPlan(member, destination, NOW);
    assert.equal(defaultPlan.required.length, 0);
    assert.equal(defaultPlan.covered.length, 1);
    assert.equal(defaultPlan.covered[0].status.daysLeft, 122);

    const widePlan = getTravelPlan(member, destination, NOW, 150);
    assert.equal(widePlan.covered.length, 0);
    assert.equal(widePlan.required.length, 1);
    assert.equal(widePlan.required[0].state, 'soon');
    assert.equal(widePlan.required[0].status.daysLeft, 122);
    assert.equal(widePlan.neededCount, 1);
});

test('getTravelPlan removes duplicates and skips unknown vaccine ids', () => {
    const member = createMember({ name: 'Traveller', relationship: 'Self' });
    const destination = {
        id: 'custom',
        name: 'Custom',
        region: 'Test',
        required: ['tetanus', 'tetanus', 'notARealVaccine'],
        recommended: ['tetanus', 'polio', 'polio'],
        notes: ''
    };
    const plan = getTravelPlan(member, destination, NOW);
    assert.deepEqual(plan.required.map((need) => need.vaccine.id), ['tetanus']);
    assert.deepEqual(plan.recommended.map((need) => need.vaccine.id), ['polio']);
    assert.equal(plan.neededCount, 2);
});

test('getTravelPlan treats a record with an unreadable date as still needed', () => {
    const member = memberWith([['typhoid', 'not-a-date']]);
    const destination = { id: 't', name: 'T', region: 'Test', required: ['typhoid'], recommended: [], notes: '' };
    const plan = getTravelPlan(member, destination, NOW);
    assert.equal(plan.required.length, 1);
    assert.equal(plan.required[0].state, 'missing');
    assert.equal(plan.required[0].status.code, 'unknown');
    assert.equal(plan.neededCount, 1);
});

test('getTravelPlan handles missing member or destination gracefully', () => {
    const brazil = getDestination('brazil');
    const noMember = getTravelPlan(null, brazil, NOW);
    assert.equal(noMember.neededCount, 3);
    assert.equal(noMember.required[0].state, 'missing');

    const noDestination = getTravelPlan(createMember({ name: 'T', relationship: 'Self' }), null, NOW);
    assert.deepEqual(noDestination, {
        destination: null,
        required: [],
        recommended: [],
        covered: [],
        neededCount: 0
    });
    assert.equal(getTripSummary(null, null, NOW).isComplete, true);
});

test('a destination without entry requirements needs nothing', () => {
    const member = memberWith([]);
    const plan = getTravelPlan(member, getDestination('unitedKingdom'), NOW);
    assert.equal(plan.neededCount, 0);
    assert.deepEqual(plan.required, []);
    assert.deepEqual(plan.recommended, []);
    assert.deepEqual(plan.covered, []);
    assert.equal(getTripSummary(member, getDestination('unitedKingdom'), NOW).isComplete, true);
});
