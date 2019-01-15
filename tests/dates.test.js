import test from 'node:test';
import assert from 'node:assert/strict';

import {
    addMonths,
    daysBetween,
    formatDisplayDate,
    formatISODate,
    isValidISODate,
    parseISODate,
    todayISO
} from '../js/core/dates.js';

test('todayISO returns the UTC calendar date', () => {
    assert.equal(todayISO(new Date('2019-04-11T15:30:00Z')), '2019-04-11');
    assert.equal(todayISO(new Date('2019-04-11T23:59:59Z')), '2019-04-11');
    assert.equal(todayISO(new Date('2019-04-12T00:00:00Z')), '2019-04-12');
    // 22:30 at UTC-3 is already the next day in UTC.
    assert.equal(todayISO(new Date('2019-04-11T22:30:00-03:00')), '2019-04-12');
    // 01:00 at UTC+9 is still the previous day in UTC.
    assert.equal(todayISO(new Date('2019-04-12T01:00:00+09:00')), '2019-04-11');
});

test('todayISO defaults to the current UTC date', () => {
    const result = todayISO();
    assert.match(result, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(result, formatISODate(new Date()));
});

test('formatISODate formats UTC dates with zero padding', () => {
    assert.equal(formatISODate(new Date(Date.UTC(2019, 3, 11))), '2019-04-11');
    assert.equal(formatISODate(new Date(Date.UTC(2019, 0, 5))), '2019-01-05');
    assert.equal(formatISODate(new Date(Date.UTC(2020, 11, 31, 23, 59, 59))), '2020-12-31');
    assert.equal(formatISODate(new Date('2019-04-11T23:30:00-03:00')), '2019-04-12');
    assert.equal(formatISODate(new Date('not a date')), '');
    assert.equal(formatISODate(null), '');
    assert.equal(formatISODate('2019-04-11'), '');
});

test('parseISODate returns UTC midnight dates for valid strings only', () => {
    const parsed = parseISODate('2019-04-11');
    assert.ok(parsed instanceof Date);
    assert.equal(parsed.getTime(), Date.UTC(2019, 3, 11));
    assert.equal(parsed.getUTCFullYear(), 2019);
    assert.equal(parsed.getUTCMonth(), 3);
    assert.equal(parsed.getUTCDate(), 11);
    assert.equal(parsed.getUTCHours(), 0);
    assert.equal(parsed.getUTCMinutes(), 0);
    assert.equal(parseISODate('2020-02-29').getUTCDate(), 29);
});

test('parseISODate rejects malformed and impossible dates', () => {
    const invalidValues = [
        '2019-02-29', '2019-02-30', '2019-04-31', '2019-13-01', '2019-00-10', '2019-01-00',
        '2019-1-01', '2019-01-1', '19-01-01', '11/04/2019', '2019-04-11T00:00:00Z',
        ' 2019-04-11', '2019-04-11 ', '2019-04-11\n', 'abcd-ef-gh', '', '0000-01-01',
        null, undefined, 20190411, {}, new Date()
    ];
    for (const value of invalidValues) {
        assert.equal(parseISODate(value), null, `expected null for ${JSON.stringify(value)}`);
    }
});

test('isValidISODate is strict about format and real calendar dates', () => {
    assert.equal(isValidISODate('2019-04-11'), true);
    assert.equal(isValidISODate('2020-02-29'), true);
    assert.equal(isValidISODate('2019-02-29'), false);
    assert.equal(isValidISODate('2019-4-11'), false);
    assert.equal(isValidISODate('2019-04-11T00:00:00Z'), false);
    assert.equal(isValidISODate(''), false);
    assert.equal(isValidISODate(null), false);
    assert.equal(isValidISODate(undefined), false);
    assert.equal(isValidISODate(20190411), false);
});
