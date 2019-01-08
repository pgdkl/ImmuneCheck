import test from 'node:test';
import assert from 'node:assert/strict';

import { DESTINATIONS, getDestination, HOME_COUNTRIES } from '../js/data/destinations.js';
import { getVaccine } from '../js/data/vaccines.js';

const EXPECTED_IDS = [
    'brazil', 'peru', 'colombia', 'mexico', 'kenya', 'nigeria', 'southAfrica', 'egypt',
    'india', 'thailand', 'vietnam', 'indonesia', 'philippines', 'china', 'japan', 'pakistan',
    'saudiArabia', 'australia', 'unitedKingdom', 'france', 'germany', 'italy', 'spain', 'unitedStates'
];

test('destination catalog has 24 entries with unique ids and unique names', () => {
    assert.equal(DESTINATIONS.length, 24);
    const ids = DESTINATIONS.map((destination) => destination.id);
    const names = DESTINATIONS.map((destination) => destination.name.toLowerCase());
    assert.equal(new Set(ids).size, ids.length, 'destination ids must be unique');
    assert.equal(new Set(names).size, names.length, 'destination names must be unique');
    assert.deepEqual([...ids].sort(), [...EXPECTED_IDS].sort());
});

test('every destination has the documented shape with non-empty notes', () => {
    for (const destination of DESTINATIONS) {
        assert.equal(typeof destination.id, 'string');
        assert.ok(destination.id.length > 0);
        assert.equal(typeof destination.name, 'string');
        assert.ok(destination.name.trim().length > 0);
        assert.equal(typeof destination.region, 'string');
        assert.ok(destination.region.trim().length > 0);
        assert.ok(Array.isArray(destination.required), `${destination.id} required`);
        assert.ok(Array.isArray(destination.recommended), `${destination.id} recommended`);
        assert.ok(destination.required.every((id) => typeof id === 'string'));
        assert.ok(destination.recommended.every((id) => typeof id === 'string'));
        assert.equal(typeof destination.notes, 'string');
        assert.ok(destination.notes.trim().length > 10, `${destination.id} notes should explain guidance`);
    }
});

test('destinations span several world regions', () => {
    const regions = new Set(DESTINATIONS.map((destination) => destination.region));
    for (const region of ['South America', 'Africa', 'Asia', 'Europe', 'North America', 'Oceania']) {
        assert.ok(regions.has(region), `missing region ${region}`);
    }
    assert.ok(regions.size >= 6);
});

test('no destination lists the same vaccine twice or in both required and recommended', () => {
    for (const destination of DESTINATIONS) {
        const required = destination.required;
        const recommended = destination.recommended;
        assert.equal(new Set(required).size, required.length, `${destination.id} duplicate required`);
        assert.equal(new Set(recommended).size, recommended.length, `${destination.id} duplicate recommended`);
        const overlap = required.filter((id) => recommended.includes(id));
        assert.deepEqual(overlap, [], `${destination.id} lists a vaccine in both groups`);
    }
});

test('every required and recommended vaccine id exists in the vaccine catalog', () => {
    for (const destination of DESTINATIONS) {
        for (const vaccineId of [...destination.required, ...destination.recommended]) {
            const vaccine = getVaccine(vaccineId);
            assert.ok(vaccine, `${destination.id} references unknown vaccine ${vaccineId}`);
        }
    }
});

test('Brazil matches the documented example entry', () => {
    const brazil = getDestination('brazil');
    assert.equal(brazil.name, 'Brazil');
    assert.equal(brazil.region, 'South America');
    assert.deepEqual(brazil.required, ['yellowFever']);
    assert.deepEqual(brazil.recommended, ['hepatitisA', 'typhoid']);
});

test('getDestination finds entries by id and returns undefined otherwise', () => {
    assert.equal(getDestination('japan').name, 'Japan');
    assert.equal(getDestination('unitedKingdom').region, 'Europe');
    assert.equal(getDestination('atlantis'), undefined);
    assert.equal(getDestination(''), undefined);
    assert.equal(getDestination(undefined), undefined);
});

test('HOME_COUNTRIES is a unique sorted list including Canada and every destination', () => {
    assert.ok(Array.isArray(HOME_COUNTRIES));
    assert.ok(HOME_COUNTRIES.includes('Canada'));
    assert.equal(new Set(HOME_COUNTRIES).size, HOME_COUNTRIES.length, 'home countries must be unique');
    for (const destination of DESTINATIONS) {
        assert.ok(HOME_COUNTRIES.includes(destination.name), `${destination.name} missing from home countries`);
    }
    assert.equal(HOME_COUNTRIES.length, DESTINATIONS.length + 1);
    assert.ok(HOME_COUNTRIES.every((country) => typeof country === 'string' && country.trim().length > 0));
    const sorted = [...HOME_COUNTRIES].sort((a, b) => a.localeCompare(b));
    assert.deepEqual(HOME_COUNTRIES, sorted);
});
