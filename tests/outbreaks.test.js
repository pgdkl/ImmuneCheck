import test from 'node:test';
import assert from 'node:assert/strict';

import { OUTBREAKS } from '../js/data/outbreaks.js';
import {
    RISK_ORDER,
    countAlertsBySeverity,
    getAllAlerts,
    getActiveOutbreaks,
    getExpiryAlerts,
    getOutbreakAlerts,
    riskRank,
    sortOutbreaksByRisk
} from '../js/core/outbreaks.js';

const NOW = '2019-04-11';

test('RISK_ORDER and riskRank map risk levels to sortable ranks', () => {
    assert.deepEqual(RISK_ORDER, { high: 0, medium: 1, low: 2 });
    assert.equal(riskRank('high'), 0);
    assert.equal(riskRank('medium'), 1);
    assert.equal(riskRank('low'), 2);
    assert.equal(riskRank('HIGH'), 0);
    assert.equal(riskRank(' Medium '), 1);
    assert.equal(riskRank('unknown'), 3);
    assert.equal(riskRank(''), 3);
    assert.equal(riskRank(null), 3);
    assert.equal(riskRank(undefined), 3);
    assert.equal(riskRank(2), 3);
});

test('getActiveOutbreaks keeps active and monitoring reports and drops resolved ones', () => {
    const active = getActiveOutbreaks();
    assert.equal(active.length, 12);
    assert.ok(active.every((outbreak) => outbreak.status === 'active' || outbreak.status === 'monitoring'));
    assert.ok(active.some((outbreak) => outbreak.id === 'brazil-yellow-fever'));
    assert.ok(active.some((outbreak) => outbreak.id === 'canada-measles'));
    assert.ok(active.every((outbreak) => outbreak.status !== 'resolved'));
    assert.equal(active.some((outbreak) => outbreak.id === 'united-states-measles'), false);
    assert.equal(active.some((outbreak) => outbreak.id === 'united-kingdom-influenza'), false);
    assert.equal(active.some((outbreak) => outbreak.id === 'germany-measles'), false);

    const activeCount = OUTBREAKS.filter((outbreak) => outbreak.status === 'active').length;
    const monitoringCount = OUTBREAKS.filter((outbreak) => outbreak.status === 'monitoring').length;
    assert.equal(active.filter((outbreak) => outbreak.status === 'active').length, activeCount);
    assert.equal(active.filter((outbreak) => outbreak.status === 'monitoring').length, monitoringCount);
});

test('getActiveOutbreaks accepts custom lists and tolerates bad input', () => {
    const custom = [
        { id: 'a', status: 'active' },
        { id: 'b', status: 'resolved' },
        { id: 'c', status: 'monitoring' },
        { id: 'd', status: 'pending' },
        null
    ];
    assert.deepEqual(getActiveOutbreaks(custom).map((item) => item.id), ['a', 'c']);
    assert.deepEqual(getActiveOutbreaks([]), []);
    assert.deepEqual(getActiveOutbreaks(null), []);
    assert.deepEqual(getActiveOutbreaks(undefined).length, 12);
});

test('sortOutbreaksByRisk orders by risk, cases descending and country name', () => {
    const sorted = sortOutbreaksByRisk();
    assert.equal(sorted.length, OUTBREAKS.length);
    assert.deepEqual(sorted.map((outbreak) => outbreak.id), [
        'brazil-yellow-fever',
        'nigeria-measles',
        'united-states-measles',
        'kenya-cholera',
        'pakistan-polio',
        'united-kingdom-influenza',
        'india-japanese-encephalitis',
        'mexico-hepatitis-a',
        'peru-yellow-fever',
        'indonesia-rabies',
        'canada-measles',
        'saudi-arabia-meningococcal',
        'philippines-polio',
        'thailand-typhoid',
        'germany-measles'
    ]);
    for (let index = 1; index < sorted.length; index += 1) {
        const previous = sorted[index - 1];
        const current = sorted[index];
        assert.ok(riskRank(previous.riskLevel) <= riskRank(current.riskLevel));
        if (previous.riskLevel === current.riskLevel) {
            assert.ok(previous.cases >= current.cases);
        }
    }
});

test('sortOutbreaksByRisk breaks ties by country name then id without mutating input', () => {
    const input = [
        { id: 'z', riskLevel: 'high', cases: 100, country: 'Brazil' },
        { id: 'a', riskLevel: 'high', cases: 100, country: 'Argentina' },
        { id: 'c', riskLevel: 'high', cases: 200, country: 'Chile' },
        { id: 'm', riskLevel: 'medium', cases: 999, country: 'Peru' },
        { id: 'u', riskLevel: 'unusual', cases: 5000, country: 'Atlantis' },
        { id: 'b2', riskLevel: 'high', cases: 100, country: 'Brazil' }
    ];
    const snapshot = input.map((item) => item.id);
    const sorted = sortOutbreaksByRisk(input);
    assert.notEqual(sorted, input);
    assert.deepEqual(input.map((item) => item.id), snapshot);
    // Same country and cases fall back to id order: 'b2' sorts before 'z'.
    assert.deepEqual(sorted.map((item) => item.id), ['c', 'a', 'b2', 'z', 'm', 'u']);
    assert.deepEqual(sortOutbreaksByRisk(null), []);
    assert.deepEqual(sortOutbreaksByRisk([]), []);
});
