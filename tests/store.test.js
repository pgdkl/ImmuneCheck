import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import { DEMO_EMAIL, DEMO_PASSWORD, verifyPassword } from '../js/core/auth.js';
import { isValidISODate, todayISO } from '../js/core/dates.js';
import { addRecord, getMemberSummary } from '../js/core/records.js';
import { STORAGE_KEY, createSeedState, createStore } from '../js/core/store.js';
import { getVaccine } from '../js/data/vaccines.js';

const BASE = '2019-04-11';

function createMemoryStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    return {
        getItem(key) {
            return data.has(key) ? data.get(key) : null;
        },
        setItem(key, value) {
            data.set(key, String(value));
        },
        removeItem(key) {
            data.delete(key);
        },
        size() {
            return data.size;
        }
    };
}

test('STORAGE_KEY matches the documented localStorage key', () => {
    assert.equal(STORAGE_KEY, 'immunecheck.state.v1');
});

test('createSeedState builds the documented demo user and session', async () => {
    await assertValidSeedState(createSeedState(BASE));
});

test('seed state has three demo members with the expected records and statuses', () => {
    const state = createSeedState(BASE);
    const [user] = state.users;
    assert.deepEqual(user.members.map((member) => [member.id, member.name, member.relationship]), [
        ['m1', 'Xiaodong Yan', 'Self'],
        ['m2', 'Prasanga Dhakal', 'Friend'],
        ['m3', 'Jeremy Hetzel', 'Friend']
    ]);
    assert.deepEqual(user.members.map((member) => member.records.length), [6, 3, 3]);
    assert.equal(user.members[0].color, '#ff5a57', 'Xiaodong should use the red member color');
    assert.ok(!Number.isNaN(new Date(user.members[0].createdAt).getTime()));

    const recordIds = user.members.flatMap((member) => member.records.map((record) => record.id));
    assert.equal(new Set(recordIds).size, recordIds.length, 'seed record ids must be unique');
    for (const member of user.members) {
        for (const record of member.records) {
            assert.ok(getVaccine(record.vaccineId), `${record.vaccineId} should exist in the catalog`);
            assert.ok(isValidISODate(record.administeredOn), `${record.id} administeredOn`);
            assert.ok(record.administeredOn <= BASE, `${record.id} should not be in the future`);
            assert.equal(typeof record.notes, 'string');
            assert.ok(!Number.isNaN(new Date(record.createdAt).getTime()));
        }
    }

    const xiaodong = getMemberSummary(user.members[0], BASE);
    assert.deepEqual(summaryCounts(xiaodong), { total: 6, expired: 1, soon: 1, ok: 4, unknown: 0, worst: 'expired' });
    assert.deepEqual(statusByVaccine(xiaodong), {
        tetanus: 'expired',
        typhoid: 'soon',
        hepatitisA: 'ok',
        hepatitisB: 'ok',
        polio: 'ok',
        varicella: 'ok'
    });
    assert.equal(xiaodong.lastUpdated, BASE);

    const prasanga = getMemberSummary(user.members[1], BASE);
    assert.deepEqual(summaryCounts(prasanga), { total: 3, expired: 0, soon: 0, ok: 3, unknown: 0, worst: 'ok' });
    assert.deepEqual(statusByVaccine(prasanga), { tetanus: 'ok', mmr: 'ok', hepatitisB: 'ok' });
    const prasangaTetanus = prasanga.records.find((entry) => entry.record.vaccineId === 'tetanus');
    assert.ok(prasangaTetanus.status.daysLeft >= 350 && prasangaTetanus.status.daysLeft <= 380, 'tetanus should expire in about a year');

    const jeremy = getMemberSummary(user.members[2], BASE);
    assert.deepEqual(summaryCounts(jeremy), { total: 3, expired: 1, soon: 0, ok: 2, unknown: 0, worst: 'expired' });
    assert.deepEqual(statusByVaccine(jeremy), { tetanus: 'expired', influenza: 'ok', hepatitisA: 'ok' });
});

test('seed state statuses hold for any anchor date', () => {
    const anchors = ['2019-01-31', '2019-03-31', '2019-10-01', '2019-12-31', '2020-02-29', '2020-05-31', '2020-12-31', '2021-08-31'];
    for (const anchor of anchors) {
        const state = createSeedState(anchor);
        const [user] = state.users;
        const [xiaodong, prasanga, jeremy] = user.members.map((member) => getMemberSummary(member, anchor));
        assert.deepEqual(summaryCounts(xiaodong), { total: 6, expired: 1, soon: 1, ok: 4, unknown: 0, worst: 'expired' }, anchor);
        assert.equal(statusByVaccine(xiaodong).tetanus, 'expired', anchor);
        assert.equal(statusByVaccine(xiaodong).typhoid, 'soon', anchor);
        assert.deepEqual(summaryCounts(prasanga), { total: 3, expired: 0, soon: 0, ok: 3, unknown: 0, worst: 'ok' }, anchor);
        assert.deepEqual(summaryCounts(jeremy), { total: 3, expired: 1, soon: 0, ok: 2, unknown: 0, worst: 'expired' }, anchor);
        assert.equal(statusByVaccine(jeremy).influenza, 'ok', anchor);
        assert.equal(xiaodong.lastUpdated, anchor);
        assert.equal(prasanga.lastUpdated, anchor);
        assert.equal(jeremy.lastUpdated, anchor);
    }
});

test('createSeedState defaults to today and falls back for invalid anchor dates', async () => {
    const today = createSeedState();
    await assertValidSeedState(today);
    const todayString = todayISO();
    assert.equal(getMemberSummary(today.users[0].members[0], todayString).lastUpdated, todayString);

    const fallback = createSeedState('not-a-date');
    await assertValidSeedState(fallback);
    assert.equal(fallback.users[0].createdAt.slice(0, 10), todayISO());
    assert.ok(isValidISODate(fallback.users[0].members[0].records[0].administeredOn));

    const first = createSeedState(BASE);
    const second = createSeedState(BASE);
    assert.notEqual(first, second);
    assert.notEqual(first.users[0].members[0].records, second.users[0].members[0].records);
    first.users[0].name = 'Changed';
    assert.equal(second.users[0].name, 'Xiaodong Yan', 'seed states should be independent copies');
});

async function assertValidSeedState(state) {
    assert.equal(state.version, 1);
    assert.equal(state.users.length, 1);
    assert.deepEqual(state.session, { userId: 'u1' });
    assert.equal(state.activeMemberId, 'm1');
    assert.ok(isValidISODate(state.users[0].createdAt.slice(0, 10)));

    const [user] = state.users;
    assert.equal(user.id, 'u1');
    assert.equal(user.name, 'Xiaodong Yan');
    assert.equal(user.email, DEMO_EMAIL);
    assert.equal(user.homeCountry, 'Canada');
    assert.deepEqual(user.settings, { expiryAlerts: true, outbreakAlerts: true });
    assert.match(user.passwordHash, /^[0-9a-f]{64}$/);
    assert.ok(user.passwordSalt.length > 0);
    assert.equal(
        user.passwordHash,
        createHash('sha256').update(`${user.passwordSalt}:${DEMO_PASSWORD}`).digest('hex')
    );
    assert.equal(await verifyPassword(DEMO_PASSWORD, user.passwordSalt, user.passwordHash), true);
    assert.equal(await verifyPassword('wrong-password', user.passwordSalt, user.passwordHash), false);
}

function summaryCounts(summary) {
    const { total, expired, soon, ok, unknown, worst } = summary;
    return { total, expired, soon, ok, unknown, worst };
}

function statusByVaccine(summary) {
    const result = {};
    for (const entry of summary.records) {
        result[entry.record.vaccineId] = entry.status.code;
    }
    return result;
}

test('store load returns an anchored seed state when storage is empty', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const state = store.load();
    assert.deepEqual(state, createSeedState(BASE));
    assert.equal(storage.size(), 0, 'load should not write to storage by itself');
});

test('store save persists state and load restores it', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const state = store.load();
    const updated = totalRecords(state);
    assert.equal(updated, 12);

    const withExtra = {
        ...state,
        users: state.users.map((user) => ({
            ...user,
            members: user.members.map((member) => (
                member.id === 'm2'
                    ? addRecord(member, { vaccineId: 'typhoid', administeredOn: '2018-06-01', notes: 'Trip prep' })
                    : member
            ))
        }))
    };
    const saved = store.save(withExtra);
    assert.equal(saved, true);
    assert.equal(storage.getItem(STORAGE_KEY), JSON.stringify(withExtra));
    const reloaded = store.load();
    assert.deepEqual(reloaded, withExtra);
    assert.equal(reloaded.users[0].members[1].records.length, 4);
});

test('store load falls back to a fresh seed for corrupt or incompatible data', () => {
    const invalidPayloads = [
        '{not json',
        '',
        '   ',
        'null',
        '[]',
        '{}',
        JSON.stringify({ version: 2, users: [], session: null }),
        JSON.stringify({ version: '1', users: [], session: null }),
        JSON.stringify({ version: 1, users: 'nope', session: null }),
        JSON.stringify({ version: 1, users: [] }),
        JSON.stringify({ version: 1, users: [], session: 'nope' })
    ];
    for (const payload of invalidPayloads) {
        const storage = createMemoryStorage({ [STORAGE_KEY]: payload });
        const store = createStore(storage, { nowISO: BASE });
        assert.deepEqual(store.load(), createSeedState(BASE), `payload ${payload}`);
    }
});

test('store load returns valid stored state even when it differs from the seed', () => {
    const custom = { ...createSeedState(BASE), session: null, activeMemberId: 'm3' };
    const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(custom) });
    const store = createStore(storage, { nowISO: '2020-01-01' });
    assert.deepEqual(store.load(), custom);
});

test('store reset creates and saves a fresh seed state', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const empty = { version: 1, users: [], session: null };
    store.save(empty);

    const reset = store.reset('2020-05-01');
    assert.deepEqual(reset, createSeedState('2020-05-01'));
    assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY)), createSeedState('2020-05-01'));
    assert.deepEqual(store.load(), createSeedState('2020-05-01'));

    // Without an argument, reset uses the configured reference date.
    const configured = store.reset();
    assert.deepEqual(configured, createSeedState(BASE));
    assert.deepEqual(store.load(), createSeedState(BASE));

    // An invalid argument also falls back to the configured date.
    const invalid = store.reset('not-a-date');
    assert.deepEqual(invalid, createSeedState(BASE));
});

test('store works without localStorage and survives failing storage', () => {
    const stateless = createStore(undefined, { nowISO: BASE });
    assert.deepEqual(stateless.load(), createSeedState(BASE));
    assert.equal(stateless.save(createSeedState(BASE)), false);
    assert.deepEqual(stateless.reset(), createSeedState(BASE));
    assert.equal(typeof stateless.exportData(createSeedState(BASE)), 'string');

    const throwingStorage = {
        getItem() {
            throw new Error('storage blocked');
        },
        setItem() {
            throw new Error('quota exceeded');
        }
    };
    const guarded = createStore(throwingStorage, { nowISO: BASE });
    assert.deepEqual(guarded.load(), createSeedState(BASE));
    assert.equal(guarded.save(createSeedState(BASE)), false);
    assert.deepEqual(guarded.reset('2020-05-01'), createSeedState('2020-05-01'));

    const noOptions = createStore(createMemoryStorage());
    const state = noOptions.load();
    assert.equal(state.users[0].createdAt.slice(0, 10), todayISO());
});

test('exportData produces pretty JSON that round-trips through importData', () => {
    const store = createStore(createMemoryStorage(), { nowISO: BASE });
    const state = createSeedState(BASE);
    const json = store.exportData(state);
    assert.equal(typeof json, 'string');
    assert.ok(json.includes('\n'));
    assert.ok(json.includes('  "version": 1'));
    assert.deepEqual(JSON.parse(json), state);

    const imported = store.importData(json);
    assert.equal(imported.ok, true);
    assert.deepEqual(imported.state, state);
    assert.equal(Object.keys(imported).sort().join(','), 'ok,state');
});

test('importData rejects invalid JSON and invalid state shapes', () => {
    const store = createStore(createMemoryStorage(), { nowISO: BASE });
    const cases = [
        '',
        '   ',
        'not json at all',
        'null',
        '[]',
        '{}',
        JSON.stringify({ version: 2, users: [], session: null }),
        JSON.stringify({ version: 1, users: 'nope', session: null }),
        JSON.stringify({ version: 1, users: [{ name: 'No id' }], session: null }),
        JSON.stringify({ version: 1, users: [], session: 'bad' })
    ];
    for (const payload of cases) {
        const result = store.importData(payload);
        assert.equal(result.ok, false, `expected failure for ${payload}`);
        assert.equal(typeof result.error, 'string');
        assert.ok(result.error.length > 0);
        assert.equal('state' in result, false);
    }
    assert.equal(store.importData(null).ok, false);
    assert.equal(store.importData(undefined).ok, false);
    assert.equal(store.importData({ version: 1, users: [], session: null }).ok, false);
    assert.equal(store.load().version, 1, 'rejected imports leave the store loadable');
});

test('importData returns the parsed state without touching storage', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const candidate = { ...createSeedState(BASE), activeMemberId: 'm2', session: null };
    const result = store.importData(JSON.stringify(candidate));
    assert.equal(result.ok, true);
    assert.deepEqual(result.state, candidate);
    assert.equal(storage.size(), 0, 'importData should leave persistence to the caller');

    store.save(result.state);
    assert.deepEqual(store.load(), candidate);
});

test('getCurrentUser and getMemberById resolve state entities safely', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const state = store.load();

    const user = store.getCurrentUser(state);
    assert.equal(user.id, 'u1');
    assert.equal(user.email, DEMO_EMAIL);
    assert.equal(store.getCurrentUser({ ...state, session: null }), null);
    assert.equal(store.getCurrentUser({ ...state, session: { userId: 'missing' } }), null);
    assert.equal(store.getCurrentUser({ ...state, users: null }), null);
    assert.equal(store.getCurrentUser(null), null);
    assert.equal(store.getCurrentUser(undefined), null);

    const active = store.getMemberById(user, state.activeMemberId);
    assert.equal(active.name, 'Xiaodong Yan');
    assert.equal(store.getMemberById(user, 'm2').name, 'Prasanga Dhakal');
    assert.equal(store.getMemberById(user, 'm3').name, 'Jeremy Hetzel');
    assert.equal(store.getMemberById(user, 'm404'), null);
    assert.equal(store.getMemberById(user, ''), null);
    assert.equal(store.getMemberById(null, 'm1'), null);
    assert.equal(store.getMemberById({ name: 'No members' }, 'm1'), null);
});

test('store load exposes a valid demo session ready for authentication', async () => {
    const storage = createMemoryStorage();
    const store = createStore(storage, { nowISO: BASE });
    const state = store.load();
    const user = store.getCurrentUser(state);
    assert.ok(user);
    assert.equal(await verifyPassword(DEMO_PASSWORD, user.passwordSalt, user.passwordHash), true);
    assert.equal(store.getMemberById(user, state.activeMemberId).records.length, 6);
});

function totalRecords(state) {
    return state.users[0].members.reduce((sum, member) => sum + member.records.length, 0);
}
