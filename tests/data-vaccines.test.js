import test from 'node:test';
import assert from 'node:assert/strict';

import { VACCINES, getVaccine } from '../js/data/vaccines.js';

const EXPECTED_IDS = [
    'tetanus', 'polio', 'mmr', 'varicella', 'hepatitisA', 'hepatitisB', 'hpv',
    'meningococcal', 'pneumococcal', 'influenza', 'rotavirus', 'hib', 'shingles',
    'typhoid', 'yellowFever', 'rabies', 'japaneseEncephalitis', 'cholera', 'tickEncephalitis'
];

test('catalog contains all 19 expected vaccines with unique ids', () => {
    assert.equal(VACCINES.length, 19);
    const ids = VACCINES.map((vaccine) => vaccine.id);
    assert.equal(new Set(ids).size, 19);
    assert.deepEqual([...ids].sort(), [...EXPECTED_IDS].sort());
});

test('every vaccine entry has the documented shape and non-empty text fields', () => {
    for (const vaccine of VACCINES) {
        assert.equal(typeof vaccine.id, 'string');
        assert.ok(vaccine.id.length > 0);
        assert.equal(typeof vaccine.name, 'string');
        assert.ok(vaccine.name.trim().length > 0);
        assert.ok(Array.isArray(vaccine.aliases), `${vaccine.id} aliases should be an array`);
        assert.ok(vaccine.aliases.every((alias) => typeof alias === 'string' && alias.trim().length > 0));
        assert.ok(['routine', 'travel', 'seasonal'].includes(vaccine.category), `${vaccine.id} category`);
        assert.ok(
            vaccine.validityMonths === null || (Number.isInteger(vaccine.validityMonths) && vaccine.validityMonths > 0),
            `${vaccine.id} validityMonths should be null or a positive integer`
        );
        assert.equal(typeof vaccine.description, 'string');
        assert.ok(vaccine.description.length > 10);
        assert.equal(typeof vaccine.notes, 'string');
        assert.ok(vaccine.notes.length > 5);
    }
});

test('getVaccine returns the matching entry and undefined for unknown ids', () => {
    const tetanus = getVaccine('tetanus');
    assert.equal(tetanus.id, 'tetanus');
    assert.equal(tetanus.name, 'Tetanus');
    assert.equal(getVaccine('yellowFever').category, 'travel');
    assert.equal(getVaccine('does-not-exist'), undefined);
    assert.equal(getVaccine(''), undefined);
    assert.equal(getVaccine(undefined), undefined);
    assert.equal(getVaccine(null), undefined);
});

test('validity periods match the simplified demo catalog', () => {
    const expectedValidity = {
        tetanus: 120,
        polio: null,
        mmr: null,
        varicella: null,
        hepatitisA: 240,
        hepatitisB: null,
        hpv: null,
        meningococcal: 60,
        pneumococcal: null,
        influenza: 12,
        rotavirus: null,
        hib: null,
        shingles: 60,
        typhoid: 36,
        yellowFever: null,
        rabies: 36,
        japaneseEncephalitis: 24,
        cholera: 24,
        tickEncephalitis: 36
    };
    for (const [id, months] of Object.entries(expectedValidity)) {
        assert.equal(getVaccine(id).validityMonths, months, `${id} validityMonths`);
    }
});

test('routine and travel categories contain the expected vaccines', () => {
    const routine = VACCINES.filter((vaccine) => vaccine.category === 'routine').map((vaccine) => vaccine.id);
    const travel = VACCINES.filter((vaccine) => vaccine.category === 'travel').map((vaccine) => vaccine.id);
    assert.equal(routine.length, 13);
    assert.equal(travel.length, 6);
    assert.ok(routine.includes('influenza'));
    assert.ok(routine.includes('shingles'));
    for (const id of ['typhoid', 'yellowFever', 'rabies', 'japaneseEncephalitis', 'cholera', 'tickEncephalitis']) {
        assert.ok(travel.includes(id), `${id} should be a travel vaccine`);
    }
});

test('aliases are unique within each vaccine entry and include well-known short names', () => {
    for (const vaccine of VACCINES) {
        const normalized = vaccine.aliases.map((alias) => alias.toLowerCase());
        assert.equal(new Set(normalized).size, normalized.length, `${vaccine.id} has duplicate aliases`);
    }
    assert.ok(getVaccine('tetanus').aliases.includes('Tdap'));
    assert.ok(getVaccine('mmr').aliases.includes('MMR'));
    assert.ok(getVaccine('hepatitisA').aliases.includes('HAV'));
    assert.ok(getVaccine('hepatitisB').aliases.includes('HBV'));
    assert.ok(getVaccine('japaneseEncephalitis').aliases.includes('JE'));
});
