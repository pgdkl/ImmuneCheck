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
import { getRecordStatus } from '../js/core/status.js';
import { addRecord, createMember } from '../js/core/records.js';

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

function buildMember(id, name, entries) {
    let member = { ...createMember({ name, relationship: 'Self' }), id };
    for (const [vaccineId, administeredOn] of entries) {
        member = addRecord(member, { vaccineId, administeredOn });
    }
    return member;
}

function makeOutbreak(overrides) {
    return {
        id: 'test-outbreak',
        disease: 'Test Disease',
        vaccineId: 'tetanus',
        country: 'Canada',
        countryCode: 'CA',
        region: 'North America',
        lat: 56.13,
        lon: -106.35,
        cases: 10,
        riskLevel: 'medium',
        status: 'active',
        reportedAt: '2019-01-01',
        updatedAt: '2019-01-10',
        summary: 'Demo summary.',
        source: 'Demo surveillance feed',
        ...overrides
    };
}

test('getOutbreakAlerts raises alerts for active outbreaks in the home country', () => {
    const alerts = getOutbreakAlerts({ homeCountry: 'Canada', nowISO: NOW });
    assert.equal(alerts.length, 1);
    const [alert] = alerts;
    assert.equal(alert.id, 'outbreak-canada-measles');
    assert.equal(alert.type, 'outbreak');
    assert.equal(alert.severity, 'medium');
    assert.equal(alert.title, 'Measles outbreak in Canada');
    assert.ok(alert.message.includes('Measles'));
    assert.ok(alert.message.includes('Canada'));
    assert.ok(alert.message.includes('42'));
    assert.equal(alert.country, 'Canada');
    assert.equal(alert.countryCode, 'CA');
    assert.equal(alert.disease, 'Measles');
    assert.equal(alert.vaccineId, 'mmr');
    assert.equal(alert.status, 'monitoring');
    assert.deepEqual(alert.memberWarnings, []);

    // Country names and codes match case-insensitively with surrounding whitespace.
    assert.equal(getOutbreakAlerts({ homeCountry: 'canada', nowISO: NOW }).length, 1);
    assert.equal(getOutbreakAlerts({ homeCountry: '  CANADA ', nowISO: NOW }).length, 1);
    assert.equal(getOutbreakAlerts({ homeCountry: 'CA', nowISO: NOW }).length, 1);
    assert.equal(getOutbreakAlerts({ homeCountry: 'ca', nowISO: NOW })[0].id, 'outbreak-canada-measles');
});

test('getOutbreakAlerts ignores resolved reports and unmatched countries', () => {
    // The United States only has a resolved measles report, which should not alert.
    assert.deepEqual(getOutbreakAlerts({ homeCountry: 'United States', nowISO: NOW }), []);
    assert.deepEqual(getOutbreakAlerts({ homeCountry: 'US', nowISO: NOW }), []);
    assert.deepEqual(getOutbreakAlerts({ homeCountry: 'Australia', nowISO: NOW }), []);
    assert.deepEqual(getOutbreakAlerts({ homeCountry: 'Atlantis', nowISO: NOW }), []);
    assert.deepEqual(getOutbreakAlerts({ homeCountry: '', nowISO: NOW }), []);
    assert.deepEqual(getOutbreakAlerts({ homeISO: NOW }), []);
    assert.deepEqual(getOutbreakAlerts(), []);
});

test('high-risk home-country outbreaks produce high severity alerts', () => {
    const alerts = getOutbreakAlerts({ homeCountry: 'Brazil', nowISO: NOW });
    assert.equal(alerts.length, 1);
    const [alert] = alerts;
    assert.equal(alert.id, 'outbreak-brazil-yellow-fever');
    assert.equal(alert.severity, 'high');
    assert.equal(alert.title, 'Yellow Fever outbreak in Brazil');
    assert.ok(alert.message.includes('Yellow Fever'));
    assert.ok(alert.message.includes('Brazil'));
    assert.ok(alert.message.includes('1240'));
    assert.ok(alert.message.includes('active'));
    assert.equal(alert.vaccineId, 'yellowFever');
    assert.equal(alert.status, 'active');
});

test('getOutbreakAlerts sorts matching outbreaks by risk and handles missing vaccine ids', () => {
    const outbreaks = [
        makeOutbreak({ id: 'low', riskLevel: 'low', cases: 50, vaccineId: 'influenza' }),
        makeOutbreak({ id: 'resolved', riskLevel: 'high', cases: 900, status: 'resolved' }),
        makeOutbreak({ id: 'high', riskLevel: 'high', cases: 500, vaccineId: null }),
        makeOutbreak({ id: 'monitoring', riskLevel: 'medium', cases: 300, status: 'monitoring', countryCode: 'CAN' })
    ];
    const alerts = getOutbreakAlerts({ outbreaks, homeCountry: 'Canada', nowISO: NOW });
    assert.deepEqual(alerts.map((alert) => alert.id), ['outbreak-high', 'outbreak-monitoring', 'outbreak-low']);
    assert.deepEqual(alerts.map((alert) => alert.severity), ['high', 'medium', 'medium']);
    assert.equal('memberWarnings' in alerts[0], false, 'no vaccine id means no member warnings');
    assert.deepEqual(alerts[1].memberWarnings, []);
    assert.deepEqual(alerts[2].memberWarnings, []);
});

test('getOutbreakAlerts lists members who are not up to date for the outbreak vaccine', () => {
    const covered = buildMember('m1', 'Covered Cara', [['tetanus', '2016-04-11']]);
    const expired = buildMember('m2', 'Expired Eli', [['tetanus', '2008-04-11']]);
    const soon = buildMember('m3', 'Soon Sam', [['tetanus', '2009-04-11']]);
    const missing = buildMember('m4', 'Missing Mia', [['polio', '2004-01-01']]);
    const unknown = buildMember('m5', 'Unknown Uma', [['tetanus', 'not-a-date']]);
    const outbreaks = [makeOutbreak({ id: 'ca-tetanus', disease: 'Tetanus', vaccineId: 'tetanus', riskLevel: 'high', cases: 12 })];

    const [alert] = getOutbreakAlerts({
        outbreaks,
        homeCountry: 'Canada',
        members: [covered, expired, soon, missing, unknown],
        nowISO: NOW
    });
    assert.equal(alert.severity, 'high');
    assert.deepEqual(alert.memberWarnings, [
        { memberId: 'm2', memberName: 'Expired Eli', statusCode: 'expired' },
        { memberId: 'm3', memberName: 'Soon Sam', statusCode: 'soon' },
        { memberId: 'm4', memberName: 'Missing Mia', statusCode: 'missing' },
        { memberId: 'm5', memberName: 'Unknown Uma', statusCode: 'unknown' }
    ]);
});

test('getExpiryAlerts lists expired and soon records sorted by severity then days left', () => {
    const alice = buildMember('mA', 'Alice', [
        ['tetanus', '2008-04-11'],
        ['influenza', '2018-06-11'],
        ['polio', '2004-01-01']
    ]);
    const bob = buildMember('mB', 'Bob', [
        ['tetanus', '2007-04-11'],
        ['typhoid', '2016-04-11'],
        ['notAVaccine', '2015-01-01']
    ]);
    const alerts = getExpiryAlerts([alice, bob], NOW);
    assert.equal(alerts.length, 4);
    assert.deepEqual(alerts.map((alert) => alert.id), [
        `expiry-mB-${bob.records[0].id}`,
        `expiry-mA-${alice.records[0].id}`,
        `expiry-mB-${bob.records[1].id}`,
        `expiry-mA-${alice.records[1].id}`
    ]);
    assert.deepEqual(alerts.map((alert) => alert.severity), ['high', 'high', 'medium', 'medium']);
    assert.deepEqual(alerts.map((alert) => alert.status.daysLeft), [-730, -365, 0, 61]);

    const [bobExpired, aliceExpired, bobToday, aliceSoon] = alerts;
    assert.equal(bobExpired.type, 'expiry');
    assert.equal(bobExpired.memberId, 'mB');
    assert.equal(bobExpired.memberName, 'Bob');
    assert.equal(bobExpired.vaccineId, 'tetanus');
    assert.equal(bobExpired.title, 'Tetanus vaccination expired');
    assert.equal(
        bobExpired.message,
        "Bob's Tetanus vaccination expired on Apr 11, 2017 (730 days ago)."
    );
    assert.deepEqual(bobExpired.status, getRecordStatus(bob.records[0], NOW));

    assert.equal(aliceExpired.message, "Alice's Tetanus vaccination expired on Apr 11, 2018 (365 days ago).");
    assert.equal(aliceExpired.title, 'Tetanus vaccination expired');

    assert.equal(bobToday.title, 'Typhoid vaccination expires soon');
    assert.equal(bobToday.message, "Bob's Typhoid vaccination expires today (Apr 11, 2019).");
    assert.equal(aliceSoon.title, 'Influenza vaccination expires soon');
    assert.equal(aliceSoon.message, "Alice's Influenza vaccination expires in 61 days on Jun 11, 2019.");
    assert.equal(aliceSoon.memberId, 'mA');
    assert.equal(aliceSoon.vaccineId, 'influenza');
});

test('getExpiryAlerts uses singular day wording and skips healthy records', () => {
    const member = buildMember('m1', 'Casey', [
        ['tetanus', '2009-04-10'],
        ['influenza', '2018-04-12'],
        ['polio', '2004-01-01'],
        ['notAVaccine', '2015-01-01'],
        ['mmr', 'bad-date']
    ]);
    const alerts = getExpiryAlerts([member], NOW);
    assert.equal(alerts.length, 2);
    assert.equal(alerts[0].message, "Casey's Tetanus vaccination expired on Apr 10, 2019 (1 day ago).");
    assert.equal(alerts[1].message, "Casey's Influenza vaccination expires in 1 day on Apr 12, 2019.");
    assert.deepEqual(getExpiryAlerts([], NOW), []);
    assert.deepEqual(getExpiryAlerts(null, NOW), []);
    assert.deepEqual(getExpiryAlerts(undefined, NOW), []);
});

test('getAllAlerts combines outbreak alerts and expiry reminders', () => {
    const xiaodong = buildMember('m1', 'Xiaodong Yan', [
        ['tetanus', '2008-04-11'],
        ['influenza', '2018-06-11'],
        ['polio', '2004-01-01']
    ]);
    const combined = getAllAlerts({
        homeCountry: 'Canada',
        members: [xiaodong],
        nowISO: NOW
    });
    assert.deepEqual(Object.keys(combined), ['outbreakAlerts', 'expiryAlerts', 'total']);
    assert.equal(combined.outbreakAlerts.length, 1);
    assert.equal(combined.expiryAlerts.length, 2);
    assert.equal(combined.total, 3);
    // Xiaodong has no MMR record, so the measles alert warns about them.
    assert.deepEqual(combined.outbreakAlerts[0].memberWarnings, [
        { memberId: 'm1', memberName: 'Xiaodong Yan', statusCode: 'missing' }
    ]);
    assert.deepEqual(combined.expiryAlerts.map((alert) => alert.severity), ['high', 'medium']);
});

test('countAlertsBySeverity tallies alert severities safely', () => {
    const counts = countAlertsBySeverity([
        { severity: 'high' },
        { severity: 'high' },
        { severity: 'medium' },
        { severity: 'low' },
        { severity: 'unknown' },
        null
    ]);
    assert.deepEqual(counts, { high: 2, medium: 1, low: 1 });
    assert.deepEqual(countAlertsBySeverity([]), { high: 0, medium: 0, low: 0 });
    assert.deepEqual(countAlertsBySeverity(null), { high: 0, medium: 0, low: 0 });

    const combined = getAllAlerts({ homeCountry: 'Brazil', nowISO: NOW });
    assert.equal(combined.total, 1);
    assert.deepEqual(countAlertsBySeverity([...combined.outbreakAlerts, ...combined.expiryAlerts]), { high: 1, medium: 0, low: 0 });
});
