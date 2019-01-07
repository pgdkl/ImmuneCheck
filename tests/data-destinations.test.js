import test from 'node:test';
import assert from 'node:assert/strict';

import { DESTINATIONS, getDestination, HOME_COUNTRIES } from '../js/data/destinations.js';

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
