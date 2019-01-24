import test from 'node:test';
import assert from 'node:assert/strict';

import { DESTINATIONS } from '../js/data/destinations.js';
import { normalizeSearch, searchDestinations } from '../js/core/travel.js';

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
