import test from 'node:test';
import assert from 'node:assert/strict';

import {
    DEMO_EMAIL,
    DEMO_PASSWORD,
    authenticateUser,
    createUser,
    publicUser
} from '../js/core/auth.js';
import { addMonths } from '../js/core/dates.js';
import {
    countAlertsBySeverity,
    getAllAlerts,
    getActiveOutbreaks,
    getOutbreakAlerts
} from '../js/core/outbreaks.js';
import {
    addRecord,
    createMember,
    getMemberSummary
} from '../js/core/records.js';
import { STORAGE_KEY, createSeedState, createStore } from '../js/core/store.js';
import { getTravelPlan, getTripSummary } from '../js/core/travel.js';
import {
    validateMemberInput,
    validateSignup,
    validateVaccinationInput
} from '../js/core/validation.js';
import { DESTINATIONS, HOME_COUNTRIES, getDestination } from '../js/data/destinations.js';
import { OUTBREAKS } from '../js/data/outbreaks.js';

const BASE = '2019-04-11';

function createMemoryStorage() {
    const data = new Map();
    return {
        getItem(key) {
            return data.has(key) ? data.get(key) : null;
        },
        setItem(key, value) {
            data.set(key, String(value));
        }
    };
}

test('demo login flow reaches the seeded family and alert data', async () => {
    const store = createStore(createMemoryStorage(), { nowISO: BASE });
    const state = store.load();
    assert.equal(state.version, 1);

    const user = await authenticateUser(state.users, DEMO_EMAIL, DEMO_PASSWORD);
    assert.ok(user);
    assert.equal(user.name, 'Xiaodong Yan');
    assert.equal(store.getCurrentUser(state).id, user.id);
    const safe = publicUser(user);
    assert.equal('passwordHash' in safe, false);
    assert.equal('passwordSalt' in safe, false);
    assert.equal(await authenticateUser(state.users, DEMO_EMAIL, 'wrong-password'), null);

    const activeMember = store.getMemberById(user, state.activeMemberId);
    assert.equal(activeMember.name, 'Xiaodong Yan');
    const summary = getMemberSummary(activeMember, BASE);
    assert.equal(summary.expired, 1);
    assert.equal(summary.soon, 1);
    assert.equal(summary.ok, 4);
    assert.equal(summary.records[0].record.vaccineId, 'tetanus');
    assert.equal(summary.records[0].status.code, 'expired');

    const alerts = getAllAlerts({
        homeCountry: user.homeCountry,
        members: user.members,
        nowISO: BASE
    });
    assert.equal(alerts.outbreakAlerts.length, 1);
    assert.equal(alerts.outbreakAlerts[0].id, 'outbreak-canada-measles');
    assert.deepEqual(alerts.outbreakAlerts[0].memberWarnings, [
        { memberId: 'm1', memberName: 'Xiaodong Yan', statusCode: 'missing' },
        { memberId: 'm3', memberName: 'Jeremy Hetzel', statusCode: 'missing' }
    ]);
    assert.deepEqual(alerts.expiryAlerts.map((alert) => [alert.memberName, alert.vaccineId]), [
        ['Jeremy Hetzel', 'tetanus'],
        ['Xiaodong Yan', 'tetanus'],
        ['Xiaodong Yan', 'typhoid']
    ]);
    assert.deepEqual(alerts.expiryAlerts.map((alert) => alert.severity), ['high', 'high', 'medium']);
    assert.equal(alerts.total, 4);
    assert.deepEqual(countAlertsBySeverity([...alerts.outbreakAlerts, ...alerts.expiryAlerts]), {
        high: 2,
        medium: 2,
        low: 0
    });
});

test('travel flow highlights missing and near-expiry vaccines then completes after updates', () => {
    const state = createSeedState(BASE);
    const [user] = state.users;
    const xiaodong = state.users[0].members[0];
    const brazil = getDestination('brazil');

    const plan = getTravelPlan(xiaodong, brazil, BASE);
    assert.deepEqual(plan.required.map((need) => [need.vaccine.id, need.state]), [['yellowFever', 'missing']]);
    assert.deepEqual(plan.recommended.map((need) => [need.vaccine.id, need.state]), [['typhoid', 'soon']]);
    assert.deepEqual(plan.covered.map((entry) => [entry.vaccine.id, entry.status.code]), [['hepatitisA', 'ok']]);
    assert.equal(plan.covered[0].status.expiresOn, '2036-04-11');
    assert.equal(plan.neededCount, 2);

    const summary = getTripSummary(xiaodong, brazil, BASE);
    assert.deepEqual(summary, {
        requiredNeeded: 1,
        recommendedNeeded: 1,
        covered: 1,
        totalNeeded: 2,
        isComplete: false
    });

    let updated = addRecord(xiaodong, { vaccineId: 'yellowFever', administeredOn: '2019-02-01', notes: 'Travel clinic' });
    updated = addRecord(updated, { vaccineId: 'typhoid', administeredOn: '2019-03-01', notes: 'Booster before trip' });
    const completePlan = getTravelPlan(updated, brazil, BASE);
    assert.equal(completePlan.neededCount, 0);
    assert.deepEqual(completePlan.covered.map((entry) => entry.vaccine.id), ['yellowFever', 'hepatitisA', 'typhoid']);
    assert.equal(getTripSummary(updated, brazil, BASE).isComplete, true);

    // Other members are unaffected by edits to Xiaodong's records.
    assert.equal(user.members[0].records.length, 6);
    // Jeremy already has hepatitis A, so he still needs yellow fever and typhoid.
    assert.equal(getTravelPlan(user.members[2], brazil, BASE).neededCount, 2);
    // Prasanga has none of the Brazil vaccines yet.
    assert.equal(getTravelPlan(user.members[1], brazil, BASE).neededCount, 3);
});

test('signup, login, family member and vaccination flow persists through the store', async () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const state = store.load();

    const signupInput = {
        name: 'Mollie Butler',
        email: '  Mollie@Example.com ',
        password: 'hackathon9',
        confirmPassword: 'hackathon9'
    };
    assert.equal(validateSignup(signupInput).valid, true);

    const user = await createUser({
        name: signupInput.name,
        email: signupInput.email,
        password: signupInput.password,
        homeCountry: 'Canada'
    });
    assert.equal(user.email, 'mollie@example.com');

    const nextState = {
        ...state,
        users: [...state.users, user],
        session: { userId: user.id },
        activeMemberId: user.members[0].id
    };
    assert.equal(store.save(nextState), true);
    assert.equal(store.getCurrentUser(store.load()).id, user.id);

    const memberInput = { name: 'Dean Klemola', relationship: 'Friend' };
    assert.equal(validateMemberInput(memberInput).valid, true);
    const member = createMember(memberInput);
    const vaccinationInput = { vaccineId: 'tetanus', administeredOn: '2017-06-15', notes: 'Booster' };
    assert.equal(validateVaccinationInput(vaccinationInput, BASE).valid, true);
    const withRecord = addRecord(member, vaccinationInput);

    const savedUser = store.getCurrentUser(nextState);
    const expandedState = {
        ...nextState,
        users: nextState.users.map((entry) => (
            entry.id === savedUser.id
                ? { ...entry, members: [...entry.members, withRecord] }
                : entry
        ))
    };
    store.save(expandedState);

    const reloaded = store.load();
    const reloadedUser = store.getCurrentUser(reloaded);
    const reloadedMember = store.getMemberById(reloadedUser, withRecord.id);
    assert.ok(reloadedMember);
    assert.equal(reloadedMember.name, 'Dean Klemola');
    assert.equal(reloadedMember.records.length, 1);
    assert.equal(reloadedMember.records[0].vaccineId, 'tetanus');
    const summary = getMemberSummary(reloadedMember, BASE);
    assert.equal(summary.ok, 1);
    assert.equal(summary.total, 1);
    assert.equal(summary.worst, 'ok');

    const found = await authenticateUser(reloaded.users, 'MOLLIE@example.com', 'hackathon9');
    assert.equal(found.id, user.id);
    assert.equal(found.homeCountry, 'Canada');
    assert.ok(storage.getItem(STORAGE_KEY).includes('Dean Klemola'));
});

test('backup export and import restores a modified household', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const state = store.load();
    const user = store.getCurrentUser(state);
    let xiaodong = store.getMemberById(user, state.activeMemberId);
    xiaodong = addRecord(xiaodong, { vaccineId: 'yellowFever', administeredOn: '2019-02-01' });
    const modified = {
        ...state,
        users: [{ ...user, members: user.members.map((member) => (member.id === xiaodong.id ? xiaodong : member)) }]
    };
    const json = store.exportData(modified);

    const restoredStore = createStore(createMemoryStorage(), { nowISO: BASE });
    const result = restoredStore.importData(json);
    assert.equal(result.ok, true);
    assert.deepEqual(result.state, modified);
    assert.equal(result.state.users[0].members[0].records.length, 7);
    assert.equal(restoredStore.importData('{"version":1}').ok, false);
});

test('every destination produces a valid travel plan for every seeded member', () => {
    const state = createSeedState(BASE);
    for (const member of state.users[0].members) {
        for (const destination of DESTINATIONS) {
            const plan = getTravelPlan(member, destination, BASE);
            assert.equal(plan.destination, destination);
            assert.equal(plan.neededCount, plan.required.length + plan.recommended.length);
            assert.equal(plan.neededCount + plan.covered.length, destination.required.length + destination.recommended.length);
            for (const need of [...plan.required, ...plan.recommended]) {
                assert.ok(['missing', 'expired', 'soon'].includes(need.state));
                assert.ok(need.vaccine && need.vaccine.id);
            }
        }
    }
});

test('every home country can be evaluated for outbreak alerts without errors', () => {
    const state = createSeedState(BASE);
    const members = state.users[0].members;
    assert.ok(HOME_COUNTRIES.includes('Canada'));
    assert.ok(HOME_COUNTRIES.includes('Brazil'));

    for (const country of HOME_COUNTRIES) {
        const outbreakAlerts = getOutbreakAlerts({ homeCountry: country, members, nowISO: BASE });
        const expected = getActiveOutbreaks().filter((outbreak) => (
            outbreak.country.toLowerCase() === country.toLowerCase()
        ));
        assert.equal(outbreakAlerts.length, expected.length, country);
        for (const alert of outbreakAlerts) {
            assert.ok(alert.title.includes(alert.country));
            assert.ok(alert.message.includes(String(OUTBREAKS.find((item) => item.id === alert.id.replace('outbreak-', '')).cases)));
            for (const warning of alert.memberWarnings || []) {
                assert.ok(['missing', 'expired', 'soon', 'unknown'].includes(warning.statusCode));
                assert.equal(typeof warning.memberId, 'string');
            }
        }
    }
});

test('travel planning across a full year of dates stays consistent with addMonths', () => {
    const base = '2020-01-31';
    const state = createSeedState(base);
    const xiaodong = state.users[0].members[0];
    const typhoid = xiaodong.records.find((record) => record.vaccineId === 'typhoid');
    assert.equal(typhoid.administeredOn, addMonths(base, -34));
    const plan = getTravelPlan(xiaodong, getDestination('brazil'), base);
    assert.equal(plan.recommended[0].state, 'soon');
    assert.equal(xiaodong.records[0].administeredOn, addMonths(base, -132));
});
