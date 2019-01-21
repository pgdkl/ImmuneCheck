import test from 'node:test';
import assert from 'node:assert/strict';

import {
    NEAR_EXPIRY_DAYS,
    expiryDateFor,
    getRecordStatus,
    sortRecordsByUrgency,
    statusPriority,
    summarizeRecords
} from '../js/core/status.js';

const NOW = '2019-04-11';

function record(vaccineId, administeredOn, extra = {}) {
    return { id: `r-${vaccineId}`, vaccineId, administeredOn, notes: '', ...extra };
}

test('NEAR_EXPIRY_DAYS is 90 days', () => {
    assert.equal(NEAR_EXPIRY_DAYS, 90);
});

test('expiryDateFor adds the catalog validity months to the administration date', () => {
    assert.equal(expiryDateFor(record('tetanus', '2019-04-11')), '2029-04-11');
    assert.equal(expiryDateFor(record('influenza', '2019-01-31')), '2020-01-31');
    assert.equal(expiryDateFor(record('typhoid', '2018-06-01')), '2021-06-01');
    assert.equal(expiryDateFor(record('meningococcal', '2020-02-29')), '2025-02-28');
    assert.equal(expiryDateFor(record('hepatitisA', '2019-04-11')), '2039-04-11');
    assert.equal(expiryDateFor(record('shingles', '2020-12-31')), '2025-12-31');
    assert.equal(expiryDateFor(record('cholera', '2020-01-31')), '2022-01-31');
});

test('expiryDateFor returns null for lifetime vaccines, unknown vaccines and bad input', () => {
    assert.equal(expiryDateFor(record('polio', '2004-04-11')), null);
    assert.equal(expiryDateFor(record('mmr', '2004-04-11')), null);
    assert.equal(expiryDateFor(record('yellowFever', '2018-01-01')), null);
    assert.equal(expiryDateFor(record('varicella', '1999-01-01')), null);
    assert.equal(expiryDateFor(record('notAVaccine', '2019-04-11')), null);
    assert.equal(expiryDateFor(record('tetanus', '2019-02-30')), null);
    assert.equal(expiryDateFor(record('tetanus', '')), null);
    assert.equal(expiryDateFor(null), null);
    assert.equal(expiryDateFor(undefined), null);
});

test('records for lifetime vaccines are up to date with no expiry date', () => {
    const status = getRecordStatus(record('polio', '2004-04-11'), NOW);
    assert.deepEqual(status, {
        code: 'ok',
        label: 'Up to date',
        daysLeft: null,
        expiresOn: null,
        tone: 'green'
    });
    const mmr = getRecordStatus(record('mmr', '2004-04-11'), NOW);
    assert.equal(mmr.code, 'ok');
    assert.equal(mmr.daysLeft, null);
    assert.equal(mmr.expiresOn, null);
});

test('expired records report negative days left and the red tone', () => {
    // 2008-04-11 + 120 months = 2018-04-11, one year before NOW.
    const status = getRecordStatus(record('tetanus', '2008-04-11'), NOW);
    assert.deepEqual(status, {
        code: 'expired',
        label: 'Expired',
        daysLeft: -365,
        expiresOn: '2018-04-11',
        tone: 'red'
    });
    const expiredYesterday = getRecordStatus(record('tetanus', '2009-04-10'), NOW);
    assert.equal(expiredYesterday.code, 'expired');
    assert.equal(expiredYesterday.daysLeft, -1);
    assert.equal(expiredYesterday.expiresOn, '2019-04-10');
});

test('records expiring today or within 90 days are marked soon', () => {
    // Expires 2019-04-11: today.
    const today = getRecordStatus(record('tetanus', '2009-04-11'), NOW);
    assert.deepEqual(today, {
        code: 'soon',
        label: 'Expires soon',
        daysLeft: 0,
        expiresOn: '2019-04-11',
        tone: 'amber'
    });
    // Expires 2019-04-12: tomorrow.
    const tomorrow = getRecordStatus(record('tetanus', '2009-04-12'), NOW);
    assert.equal(tomorrow.code, 'soon');
    assert.equal(tomorrow.daysLeft, 1);
    // Exactly 90 days left (2019-01-11 -> 2019-04-11 is 90 days).
    const boundary = getRecordStatus(record('tetanus', '2009-04-11'), '2019-01-11');
    assert.equal(boundary.daysLeft, 90);
    assert.equal(boundary.code, 'soon');
    assert.equal(boundary.label, 'Expires soon');
    assert.equal(boundary.tone, 'amber');
});

test('records with more than 90 days left are up to date', () => {
    const justOutside = getRecordStatus(record('tetanus', '2009-04-11'), '2019-01-10');
    assert.equal(justOutside.daysLeft, 91);
    assert.equal(justOutside.code, 'ok');
    assert.equal(justOutside.label, 'Up to date');
    assert.equal(justOutside.tone, 'green');
    assert.equal(justOutside.expiresOn, '2019-04-11');

    const typhoid = getRecordStatus(record('typhoid', '2018-06-01'), '2021-03-03');
    assert.equal(typhoid.daysLeft, 90);
    assert.equal(typhoid.code, 'soon');
    const typhoidOk = getRecordStatus(record('typhoid', '2018-06-01'), '2021-03-02');
    assert.equal(typhoidOk.daysLeft, 91);
    assert.equal(typhoidOk.code, 'ok');
});

test('the near-expiry window can be customised', () => {
    const ninetyOneDays = record('tetanus', '2009-04-11');
    assert.equal(getRecordStatus(ninetyOneDays, '2019-01-10', 90).code, 'ok');
    assert.equal(getRecordStatus(ninetyOneDays, '2019-01-10', 120).code, 'soon');
    const today = record('tetanus', '2009-04-11');
    assert.equal(getRecordStatus(today, NOW, 0).code, 'soon');
    const tomorrow = record('tetanus', '2009-04-12');
    assert.equal(getRecordStatus(tomorrow, NOW, 0).code, 'ok');
});

test('missing records, unknown vaccines and invalid dates produce unknown status', () => {
    const expected = {
        code: 'unknown',
        label: 'Unknown',
        daysLeft: null,
        expiresOn: null,
        tone: 'gray'
    };
    assert.deepEqual(getRecordStatus(null, NOW), expected);
    assert.deepEqual(getRecordStatus(undefined, NOW), expected);
    assert.deepEqual(getRecordStatus(record('notAVaccine', '2010-01-01'), NOW), expected);
    assert.deepEqual(getRecordStatus(record('tetanus', 'not-a-date'), NOW), expected);
    assert.deepEqual(getRecordStatus(record('tetanus', '2019-02-30'), NOW), expected);
    assert.deepEqual(getRecordStatus(record('polio', 'bad-date'), NOW), expected);
    assert.deepEqual(getRecordStatus(record('tetanus', '2010-01-01'), 'bad-now'), expected);
    assert.deepEqual(getRecordStatus(record('tetanus', '2010-01-01'), null), expected);
});

test('getRecordStatus falls back to the current date when nowISO is omitted', () => {
    const status = getRecordStatus(record('tetanus', '2010-01-01'));
    assert.ok(['expired', 'soon', 'ok'].includes(status.code));
    assert.equal(typeof status.daysLeft, 'number');
});

test('statusPriority orders expired, soon, ok and unknown', () => {
    assert.equal(statusPriority('expired'), 0);
    assert.equal(statusPriority('soon'), 1);
    assert.equal(statusPriority('ok'), 2);
    assert.equal(statusPriority('unknown'), 3);
    assert.equal(statusPriority('something-else'), 3);
    assert.equal(statusPriority(undefined), 3);
});

test('sortRecordsByUrgency returns a new array ordered by urgency then expiry then name', () => {
    const input = [
        record('polio', '2004-01-01', { id: 'ok-lifetime-polio' }),
        record('influenza', '2018-06-11', { id: 'soon-influenza' }),
        record('tetanus', '2007-04-11', { id: 'expired-tetanus-old' }),
        record('mmr', '2004-01-01', { id: 'ok-lifetime-mmr' }),
        record('tetanus', '2016-04-11', { id: 'ok-tetanus' }),
        record('typhoid', '2015-04-11', { id: 'expired-typhoid-same' }),
        record('notAVaccine', '2010-01-01', { id: 'unknown-vaccine' }),
        record('meningococcal', '2014-05-01', { id: 'soon-meningococcal' }),
        record('typhoid', '2018-06-01', { id: 'ok-typhoid' }),
        record('tetanus', '2008-04-11', { id: 'expired-tetanus-recent' }),
        record('tetanus', 'not-a-date', { id: 'unknown-date' }),
        record('influenza', '2018-08-11', { id: 'ok-influenza' }),
        record('tetanus', '2009-04-11', { id: 'soon-tetanus-today' })
    ];
    const snapshot = input.map((entry) => entry.id);
    const sorted = sortRecordsByUrgency(input, NOW);
    assert.notEqual(sorted, input, 'should return a new array');
    assert.deepEqual(input.map((entry) => entry.id), snapshot, 'input array should not be reordered');
    assert.deepEqual(sorted.map((entry) => entry.id), [
        'expired-tetanus-old',
        'expired-tetanus-recent',
        'expired-typhoid-same',
        'soon-tetanus-today',
        'soon-meningococcal',
        'soon-influenza',
        'ok-influenza',
        'ok-typhoid',
        'ok-tetanus',
        'ok-lifetime-mmr',
        'ok-lifetime-polio',
        'unknown-vaccine',
        'unknown-date'
    ]);
});

test('sortRecordsByUrgency tolerates empty and non-array input', () => {
    assert.deepEqual(sortRecordsByUrgency([], NOW), []);
    assert.deepEqual(sortRecordsByUrgency(null, NOW), []);
    assert.deepEqual(sortRecordsByUrgency(undefined, NOW), []);
});

test('summarizeRecords counts each status and reports the worst one', () => {
    const empty = summarizeRecords([], NOW);
    assert.deepEqual(empty, { total: 0, expired: 0, soon: 0, ok: 0, unknown: 0, worst: 'empty' });
    assert.deepEqual(summarizeRecords(null, NOW).worst, 'empty');

    const mixed = summarizeRecords([
        record('tetanus', '2008-04-11'),
        record('influenza', '2018-06-11'),
        record('polio', '2004-01-01'),
        record('mmr', '2004-01-01'),
        record('notAVaccine', '2010-01-01')
    ], NOW);
    assert.deepEqual(mixed, { total: 5, expired: 1, soon: 1, ok: 2, unknown: 1, worst: 'expired' });

    const withoutExpired = summarizeRecords([
        record('influenza', '2018-06-11'),
        record('polio', '2004-01-01'),
        record('notAVaccine', '2010-01-01')
    ], NOW);
    assert.equal(withoutExpired.worst, 'soon');
    assert.equal(withoutExpired.total, 3);

    const onlyOkAndUnknown = summarizeRecords([
        record('polio', '2004-01-01'),
        record('notAVaccine', '2010-01-01')
    ], NOW);
    assert.equal(onlyOkAndUnknown.worst, 'ok');

    const onlyUnknown = summarizeRecords([record('notAVaccine', '2010-01-01')], NOW);
    assert.equal(onlyUnknown.worst, 'unknown');
    assert.equal(onlyUnknown.unknown, 1);
});
