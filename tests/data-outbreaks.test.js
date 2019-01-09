import test from 'node:test';
import assert from 'node:assert/strict';

import { OUTBREAKS } from '../js/data/outbreaks.js';
import { DESTINATIONS, HOME_COUNTRIES } from '../js/data/destinations.js';
import { getVaccine } from '../js/data/vaccines.js';
import { isValidISODate } from '../js/core/dates.js';

const RISK_LEVELS = ['high', 'medium', 'low'];
const STATUSES = ['active', 'monitoring', 'resolved'];

test('outbreak feed contains 12 to 15 reports with unique ids', () => {
    assert.ok(OUTBREAKS.length >= 12 && OUTBREAKS.length <= 15, `unexpected count ${OUTBREAKS.length}`);
    const ids = OUTBREAKS.map((outbreak) => outbreak.id);
    assert.equal(new Set(ids).size, ids.length, 'outbreak ids must be unique');
});

test('every outbreak has the documented shape and valid field values', () => {
    for (const outbreak of OUTBREAKS) {
        const label = outbreak.id || 'unknown';
        for (const field of ['id', 'disease', 'country', 'countryCode', 'region', 'summary', 'source']) {
            assert.equal(typeof outbreak[field], 'string', `${label}.${field}`);
            assert.ok(outbreak[field].trim().length > 0, `${label}.${field} should not be empty`);
        }
        assert.equal(outbreak.source, 'Demo surveillance feed');
        assert.match(outbreak.countryCode, /^[A-Z]{2}$/, `${label} countryCode`);
        assert.ok(Number.isInteger(outbreak.cases) && outbreak.cases > 0, `${label} cases`);
        assert.ok(RISK_LEVELS.includes(outbreak.riskLevel), `${label} riskLevel`);
        assert.ok(STATUSES.includes(outbreak.status), `${label} status`);
        assert.equal(typeof outbreak.lat, 'number');
        assert.equal(typeof outbreak.lon, 'number');
        assert.ok(outbreak.lat >= -90 && outbreak.lat <= 90, `${label} lat range`);
        assert.ok(outbreak.lon >= -180 && outbreak.lon <= 180, `${label} lon range`);
    }
});

test('outbreak reports use real 2018-2019 dates in chronological order', () => {
    for (const outbreak of OUTBREAKS) {
        assert.ok(isValidISODate(outbreak.reportedAt), `${outbreak.id} reportedAt`);
        assert.ok(isValidISODate(outbreak.updatedAt), `${outbreak.id} updatedAt`);
        const reportedYear = Number(outbreak.reportedAt.slice(0, 4));
        const updatedYear = Number(outbreak.updatedAt.slice(0, 4));
        assert.ok(reportedYear === 2018 || reportedYear === 2019, `${outbreak.id} reportedAt year`);
        assert.ok(updatedYear === 2018 || updatedYear === 2019, `${outbreak.id} updatedAt year`);
        assert.ok(outbreak.reportedAt <= outbreak.updatedAt, `${outbreak.id} updated before reported`);
    }
});

test('outbreaks cover a mix of statuses, risk levels and countries', () => {
    for (const status of STATUSES) {
        assert.ok(OUTBREAKS.some((outbreak) => outbreak.status === status), `missing status ${status}`);
    }
    for (const level of RISK_LEVELS) {
        assert.ok(OUTBREAKS.some((outbreak) => outbreak.riskLevel === level), `missing risk level ${level}`);
    }
    const countries = new Set(OUTBREAKS.map((outbreak) => outbreak.country));
    assert.ok(countries.size >= 10, 'outbreaks should span many countries');
    for (const country of countries) {
        assert.ok(HOME_COUNTRIES.includes(country), `${country} should be selectable as a home country`);
    }
    assert.ok(countries.has('Brazil'));
    assert.ok(countries.has('Canada'));
});

test('every outbreak vaccine id exists and regions agree with the destination catalog', () => {
    const destinationByName = new Map(DESTINATIONS.map((destination) => [destination.name, destination]));
    for (const outbreak of OUTBREAKS) {
        if (outbreak.vaccineId !== null && outbreak.vaccineId !== undefined) {
            assert.ok(getVaccine(outbreak.vaccineId), `${outbreak.id} references unknown vaccine ${outbreak.vaccineId}`);
        }
        const destination = destinationByName.get(outbreak.country);
        if (destination) {
            assert.equal(outbreak.region, destination.region, `${outbreak.id} region should match destination`);
        }
    }
});

test('Brazil yellow fever report matches the documented example', () => {
    const brazil = OUTBREAKS.find((outbreak) => outbreak.id === 'brazil-yellow-fever');
    assert.ok(brazil);
    assert.equal(brazil.disease, 'Yellow Fever');
    assert.equal(brazil.vaccineId, 'yellowFever');
    assert.equal(brazil.country, 'Brazil');
    assert.equal(brazil.countryCode, 'BR');
    assert.equal(brazil.region, 'South America');
    assert.equal(brazil.lat, -14.2);
    assert.equal(brazil.lon, -51.9);
    assert.equal(brazil.cases, 1240);
    assert.equal(brazil.riskLevel, 'high');
    assert.equal(brazil.status, 'active');
    assert.equal(brazil.reportedAt, '2018-07-18');
    assert.equal(brazil.updatedAt, '2018-08-02');
});
