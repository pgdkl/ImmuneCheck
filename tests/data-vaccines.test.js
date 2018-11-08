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
