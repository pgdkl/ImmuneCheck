import test from 'node:test';
import assert from 'node:assert/strict';

import {
    MEMBER_COLORS,
    RELATIONSHIPS,
    addRecord,
    createMember,
    getMemberSummary,
    latestRecordFor,
    memberInitials,
    removeRecord,
    updateRecord
} from '../js/core/records.js';
import { getVaccine } from '../js/data/vaccines.js';

const NOW = '2019-04-11';

function isoDateTime(value) {
    assert.equal(typeof value, 'string');
    const parsed = new Date(value);
    assert.ok(!Number.isNaN(parsed.getTime()), `expected ISO datetime, got ${value}`);
    assert.ok(value.includes('T'), 'timestamps should include a time component');
}

test('member palette offers 5 to 6 unique hex colors starting with red', () => {
    assert.ok(Array.isArray(MEMBER_COLORS));
    assert.ok(MEMBER_COLORS.length >= 5 && MEMBER_COLORS.length <= 6);
    assert.equal(new Set(MEMBER_COLORS).size, MEMBER_COLORS.length);
    for (const color of MEMBER_COLORS) {
        assert.match(color, /^#[0-9a-f]{6}$/i);
    }
    assert.equal(MEMBER_COLORS[0].toLowerCase(), '#ff5a57');
});

test('RELATIONSHIPS lists the six supported relationship labels', () => {
    assert.deepEqual(RELATIONSHIPS, ['Self', 'Partner', 'Child', 'Parent', 'Family', 'Friend']);
});

test('createMember builds a new member with empty records and ISO timestamps', () => {
    const member = createMember({ name: '  Ada Lovelace  ', relationship: 'Child', color: '#5eb5df' });
    assert.equal(typeof member.id, 'string');
    assert.ok(member.id.length > 0);
    assert.equal(member.name, 'Ada Lovelace');
    assert.equal(member.relationship, 'Child');
    assert.equal(member.color, '#5eb5df');
    assert.deepEqual(member.records, []);
    isoDateTime(member.createdAt);
    isoDateTime(member.updatedAt);
    assert.equal(member.createdAt, member.updatedAt);
});

test('createMember generates unique ids and sensible defaults', () => {
    const first = createMember({ name: 'First Person', relationship: 'Friend' });
    const second = createMember({ name: 'First Person', relationship: 'Friend' });
    assert.notEqual(first.id, second.id);
    assert.ok(MEMBER_COLORS.includes(first.color), 'default color should come from the palette');
    assert.equal(first.color, second.color, 'default color should be deterministic for the same name');

    const fallback = createMember({ name: 'No Relationship' });
    assert.equal(fallback.relationship, 'Family');
    assert.ok(MEMBER_COLORS.includes(fallback.color));

    const empty = createMember();
    assert.equal(empty.name, '');
    assert.deepEqual(empty.records, []);
});

test('memberInitials returns one or two uppercase initials', () => {
    assert.equal(memberInitials('Xiaodong Yan'), 'XY');
    assert.equal(memberInitials('Prasanga Dhakal'), 'PD');
    assert.equal(memberInitials('Jeremy Hetzel'), 'JH');
    assert.equal(memberInitials('  mary   jane   watson '), 'MW');
    assert.equal(memberInitials('ada'), 'A');
    assert.equal(memberInitials("sean o'neill"), 'SO');
    assert.equal(memberInitials('élodie durand'), 'ÉD');
    assert.equal(memberInitials(''), '');
    assert.equal(memberInitials('   '), '');
    assert.equal(memberInitials(null), '');
    assert.equal(memberInitials(undefined), '');
});

test('addRecord appends a record without mutating the original member', () => {
    const member = createMember({ name: 'Ada Lovelace', relationship: 'Self', color: '#ff5a57' });
    const updated = addRecord(member, {
        vaccineId: 'tetanus',
        administeredOn: '2016-04-11',
        notes: 'Booster at clinic'
    });
    assert.notEqual(updated, member);
    assert.equal(member.records.length, 0, 'original member must not be mutated');
    assert.equal(updated.records.length, 1);
    const [added] = updated.records;
    assert.equal(typeof added.id, 'string');
    assert.ok(added.id.length > 0);
    assert.equal(added.vaccineId, 'tetanus');
    assert.equal(added.administeredOn, '2016-04-11');
    assert.equal(added.notes, 'Booster at clinic');
    isoDateTime(added.createdAt);
    isoDateTime(added.updatedAt);
    isoDateTime(updated.updatedAt);
    assert.equal(updated.id, member.id);
    assert.equal(updated.name, member.name);
    assert.equal(updated.color, member.color);
    assert.equal(updated.createdAt, member.createdAt);
});

test('addRecord defaults notes to an empty string and handles missing inputs', () => {
    const member = createMember({ name: 'Ada Lovelace', relationship: 'Self' });
    const withOne = addRecord(member, { vaccineId: 'polio', administeredOn: '2004-01-01' });
    assert.equal(withOne.records[0].notes, '');
    const withTwo = addRecord(withOne, { vaccineId: 'mmr', administeredOn: '2004-01-01', notes: null });
    assert.equal(withTwo.records.length, 2);
    assert.equal(withOne.records.length, 1, 'second add must not mutate the first copy');
    assert.notEqual(withTwo.records[0].id, withTwo.records[1].id);
    assert.equal(addRecord(null, { vaccineId: 'mmr', administeredOn: '2004-01-01' }), null);
    const noArray = addRecord({ ...member, records: undefined }, { vaccineId: 'mmr', administeredOn: '2004-01-01' });
    assert.equal(noArray.records.length, 1);
});

test('updateRecord patches a record immutably and leaves unknown ids unchanged', () => {
    const base = addRecord(createMember({ name: 'Ada', relationship: 'Self' }), {
        vaccineId: 'tetanus',
        administeredOn: '2010-01-01',
        notes: 'Old note'
    });
    const target = base.records[0];
    const patched = updateRecord(base, target.id, { administeredOn: '2016-04-11', notes: 'Updated note' });
    assert.notEqual(patched, base);
    assert.equal(base.records[0].administeredOn, '2010-01-01', 'original record must not be mutated');
    assert.equal(base.records[0].notes, 'Old note');
    assert.equal(patched.records.length, 1);
    assert.equal(patched.records[0].id, target.id);
    assert.equal(patched.records[0].vaccineId, 'tetanus', 'unspecified fields stay as they were');
    assert.equal(patched.records[0].administeredOn, '2016-04-11');
    assert.equal(patched.records[0].notes, 'Updated note');
    assert.equal(patched.records[0].createdAt, target.createdAt);
    isoDateTime(patched.records[0].updatedAt);
    isoDateTime(patched.updatedAt);
    assert.equal(patched.id, base.id);
    assert.equal(patched.name, 'Ada');

    const switched = updateRecord(patched, target.id, { vaccineId: 'typhoid', notes: '' });
    assert.equal(switched.records[0].vaccineId, 'typhoid');
    assert.equal(switched.records[0].notes, '');
    assert.equal(switched.records[0].administeredOn, '2016-04-11');

    const missing = updateRecord(base, 'no-such-record', { notes: 'ignored' });
    assert.deepEqual(missing, base);
    assert.equal(missing.records[0].notes, 'Old note');
    assert.equal(updateRecord(null, target.id, {}), null);
});

test('removeRecord deletes a record immutably and ignores unknown ids', () => {
    let member = createMember({ name: 'Ada', relationship: 'Self' });
    member = addRecord(member, { vaccineId: 'tetanus', administeredOn: '2016-04-11' });
    member = addRecord(member, { vaccineId: 'polio', administeredOn: '2004-01-01' });
    const keep = member.records[0];
    const drop = member.records[1];

    const removed = removeRecord(member, drop.id);
    assert.equal(member.records.length, 2, 'original member must not be mutated');
    assert.equal(removed.records.length, 1);
    assert.equal(removed.records[0].id, keep.id);
    assert.notEqual(removed, member);

    const untouched = removeRecord(removed, 'missing-id');
    assert.deepEqual(untouched, removed);
    assert.equal(untouched.records.length, 1);
    assert.equal(removeRecord(null, drop.id), null);
});

test('latestRecordFor picks the most recent record for a vaccine', () => {
    let member = createMember({ name: 'Ada', relationship: 'Self' });
    member = addRecord(member, { vaccineId: 'tetanus', administeredOn: '2000-01-01' });
    member = addRecord(member, { vaccineId: 'tetanus', administeredOn: '2016-04-11' });
    member = addRecord(member, { vaccineId: 'polio', administeredOn: '2004-01-01' });
    const latest = latestRecordFor(member, 'tetanus');
    assert.equal(latest.administeredOn, '2016-04-11');
    assert.equal(latestRecordFor(member.records, 'tetanus').administeredOn, '2016-04-11');
    assert.equal(latestRecordFor(member, 'polio').administeredOn, '2004-01-01');
    assert.equal(latestRecordFor(member, 'typhoid'), null);
    assert.equal(latestRecordFor([], 'tetanus'), null);
    assert.equal(latestRecordFor(null, 'tetanus'), null);
    assert.equal(latestRecordFor(undefined, 'tetanus'), null);
});

test('latestRecordFor breaks administration date ties using the newer update', () => {
    const records = [
        { id: 'a', vaccineId: 'tetanus', administeredOn: '2016-04-11', createdAt: '2019-01-01T00:00:00.000Z', updatedAt: '2019-01-01T00:00:00.000Z' },
        { id: 'b', vaccineId: 'tetanus', administeredOn: '2016-04-11', createdAt: '2019-01-02T00:00:00.000Z', updatedAt: '2019-01-02T00:00:00.000Z' }
    ];
    assert.equal(latestRecordFor(records, 'tetanus').id, 'b');
});

test('getMemberSummary returns sorted records, counts and last updated date', () => {
    let member = createMember({ name: 'Ada Lovelace', relationship: 'Self', color: '#ff5a57' });
    member = addRecord(member, { vaccineId: 'tetanus', administeredOn: '2008-04-11' });
    member = addRecord(member, { vaccineId: 'influenza', administeredOn: '2018-06-11' });
    member = addRecord(member, { vaccineId: 'polio', administeredOn: '2004-01-01' });
    member = addRecord(member, { vaccineId: 'notAVaccine', administeredOn: '2010-01-01' });
    member = {
        ...member,
        updatedAt: '2019-05-20T09:15:00.000Z',
        records: member.records.map((entry, index) => ({
            ...entry,
            createdAt: index === 0 ? '2019-05-20T09:15:00.000Z' : '2018-01-01T00:00:00.000Z',
            updatedAt: index === 0 ? '2019-05-20T09:15:00.000Z' : '2018-01-01T00:00:00.000Z'
        }))
    };

    const summary = getMemberSummary(member, NOW);
    assert.equal(summary.total, 4);
    assert.equal(summary.expired, 1);
    assert.equal(summary.soon, 1);
    assert.equal(summary.ok, 1);
    assert.equal(summary.unknown, 1);
    assert.equal(summary.worst, 'expired');
    assert.equal(summary.lastUpdated, '2019-05-20');
    assert.deepEqual(summary.records.map((entry) => entry.record.vaccineId), ['tetanus', 'influenza', 'polio', 'notAVaccine']);

    const [expiredEntry, soonEntry, okEntry, unknownEntry] = summary.records;
    assert.deepEqual(expiredEntry.vaccine, getVaccine('tetanus'));
    assert.equal(expiredEntry.status.code, 'expired');
    assert.equal(soonEntry.vaccine.id, 'influenza');
    assert.equal(soonEntry.status.code, 'soon');
    assert.equal(okEntry.vaccine.id, 'polio');
    assert.equal(okEntry.status.code, 'ok');
    assert.equal(unknownEntry.vaccine, null);
    assert.equal(unknownEntry.status.code, 'unknown');
});

test('getMemberSummary reports lastUpdated from records and null when empty', () => {
    const empty = createMember({ name: 'New Member', relationship: 'Friend' });
    const emptySummary = getMemberSummary(empty, NOW);
    assert.deepEqual(emptySummary, {
        total: 0,
        expired: 0,
        soon: 0,
        ok: 0,
        unknown: 0,
        worst: 'empty',
        lastUpdated: null,
        records: []
    });

    // Member timestamp is older than the newest record, so the record date wins.
    const older = {
        ...empty,
        updatedAt: '2019-01-01T00:00:00.000Z',
        records: [{
            id: 'r1',
            vaccineId: 'tetanus',
            administeredOn: '2016-04-11',
            notes: '',
            createdAt: '2019-03-01T00:00:00.000Z',
            updatedAt: '2019-04-02T10:00:00.000Z'
        }]
    };
    assert.equal(getMemberSummary(older, NOW).lastUpdated, '2019-04-02');

    // Newer member timestamp wins over the record date.
    const newerMember = { ...older, updatedAt: '2019-06-15T12:00:00.000Z' };
    assert.equal(getMemberSummary(newerMember, NOW).lastUpdated, '2019-06-15');

    // Falls back to createdAt when updatedAt is missing.
    const createdOnly = {
        ...empty,
        updatedAt: '2019-01-01T00:00:00.000Z',
        records: [{
            id: 'r1',
            vaccineId: 'tetanus',
            administeredOn: '2016-04-11',
            notes: '',
            createdAt: '2019-02-07T08:00:00.000Z'
        }]
    };
    assert.equal(getMemberSummary(createdOnly, NOW).lastUpdated, '2019-02-07');
});
