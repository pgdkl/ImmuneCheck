import test from 'node:test';
import assert from 'node:assert/strict';

import { ROUTINE_SCHEDULE } from '../js/data/schedules.js';
import { getVaccine } from '../js/data/vaccines.js';

test('routine schedule entries have unique ids and the documented shape', () => {
    assert.ok(Array.isArray(ROUTINE_SCHEDULE));
    assert.ok(ROUTINE_SCHEDULE.length >= 8, 'schedule should cover infancy through older adulthood');
    const ids = ROUTINE_SCHEDULE.map((entry) => entry.id);
    assert.equal(new Set(ids).size, ids.length, 'schedule ids must be unique');
    for (const entry of ROUTINE_SCHEDULE) {
        assert.equal(typeof entry.id, 'string');
        assert.ok(entry.id.length > 0);
        assert.equal(typeof entry.age, 'string');
        assert.ok(entry.age.trim().length > 0, `${entry.id} age`);
        assert.ok(Array.isArray(entry.vaccines), `${entry.id} vaccines`);
        assert.ok(entry.vaccines.length > 0, `${entry.id} should list at least one vaccine`);
        assert.equal(new Set(entry.vaccines).size, entry.vaccines.length, `${entry.id} duplicate vaccines`);
        assert.equal(typeof entry.notes, 'string');
        assert.ok(entry.notes.trim().length > 5, `${entry.id} notes`);
    }
});

test('every vaccine referenced by the schedule exists and is a routine vaccine', () => {
    for (const entry of ROUTINE_SCHEDULE) {
        for (const vaccineId of entry.vaccines) {
            const vaccine = getVaccine(vaccineId);
            assert.ok(vaccine, `${entry.id} references unknown vaccine ${vaccineId}`);
            assert.equal(vaccine.category, 'routine', `${entry.id} should not schedule travel vaccine ${vaccineId}`);
        }
    }
});

test('key milestones are represented in the schedule', () => {
    const byId = new Map(ROUTINE_SCHEDULE.map((entry) => [entry.id, entry]));
    const twoMonths = byId.get('2-months');
    assert.ok(twoMonths);
    assert.ok(twoMonths.vaccines.includes('tetanus'));
    assert.ok(twoMonths.vaccines.includes('polio'));
    assert.ok(byId.get('birth').vaccines.includes('hepatitisB'));
    assert.ok(byId.get('12-months').vaccines.includes('mmr'));
    assert.ok(byId.get('12-months').vaccines.includes('varicella'));
    assert.ok(byId.get('4-6-years').vaccines.includes('tetanus'));
    assert.ok(byId.get('9-13-years').vaccines.includes('hpv'));
    assert.ok(byId.get('14-16-years').vaccines.includes('meningococcal'));
    assert.ok(byId.get('annual').vaccines.includes('influenza'));
    assert.ok(byId.get('65-plus').vaccines.includes('shingles'));
    assert.equal(ROUTINE_SCHEDULE[0].id, 'birth');
    assert.equal(ROUTINE_SCHEDULE[ROUTINE_SCHEDULE.length - 1].id, '65-plus');
});
