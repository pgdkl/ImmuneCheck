/**
 * Vaccination expiry status evaluation.
 * Validity periods come from the demo vaccine catalog and are simplified for this
 * prototype; they are not medical advice.
 */

import { getVaccine } from '../data/vaccines.js';
import { addMonths, daysBetween, isValidISODate, todayISO } from './dates.js';

export const NEAR_EXPIRY_DAYS = 90;

const STATUS_META = {
    expired: { label: 'Expired', tone: 'red' },
    soon: { label: 'Expires soon', tone: 'amber' },
    ok: { label: 'Up to date', tone: 'green' },
    unknown: { label: 'Unknown', tone: 'gray' }
};

const CODE_PRIORITY = { expired: 0, soon: 1, ok: 2, unknown: 3 };

function makeStatus(code, daysLeft = null, expiresOn = null) {
    return {
        code,
        label: STATUS_META[code].label,
        daysLeft,
        expiresOn,
        tone: STATUS_META[code].tone
    };
}

/**
 * Expiry date for a record based on its vaccine's validity period.
 * Returns null when the record is invalid, the vaccine is unknown, or validity is null.
 */
export function expiryDateFor(record) {
    if (!record || typeof record !== 'object') {
        return null;
    }
    const vaccine = getVaccine(record.vaccineId);
    if (!vaccine || vaccine.validityMonths === null || vaccine.validityMonths === undefined) {
        return null;
    }
    if (!isValidISODate(record.administeredOn)) {
        return null;
    }
    return addMonths(record.administeredOn, vaccine.validityMonths);
}

/**
 * Evaluate a record against the reference date.
 * Returns { code, label, daysLeft, expiresOn, tone }.
 */
export function getRecordStatus(record, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS) {
    if (!record || typeof record !== 'object') {
        return makeStatus('unknown');
    }
    if (!isValidISODate(nowISO) || !isValidISODate(record.administeredOn)) {
        return makeStatus('unknown');
    }
    const vaccine = getVaccine(record.vaccineId);
    if (!vaccine) {
        return makeStatus('unknown');
    }
    const expiresOn = expiryDateFor(record);
    if (!expiresOn) {
        // Vaccines without a modelled expiry (for example polio or MMR) count as up to date.
        return makeStatus('ok');
    }
    const threshold = Number.isFinite(nearDays) && nearDays >= 0 ? nearDays : NEAR_EXPIRY_DAYS;
    const daysLeft = daysBetween(nowISO, expiresOn);
    if (daysLeft < 0) {
        return makeStatus('expired', daysLeft, expiresOn);
    }
    if (daysLeft <= threshold) {
        return makeStatus('soon', daysLeft, expiresOn);
    }
    return makeStatus('ok', daysLeft, expiresOn);
}

/** Sort priority for a status code: expired 0, soon 1, ok 2, unknown 3. */
export function statusPriority(code) {
    return Object.prototype.hasOwnProperty.call(CODE_PRIORITY, code) ? CODE_PRIORITY[code] : 3;
}

function vaccineNameFor(record) {
    const vaccine = record ? getVaccine(record.vaccineId) : null;
    if (vaccine) {
        return vaccine.name;
    }
    return typeof record?.vaccineId === 'string' ? record.vaccineId : '';
}

/**
 * Return a new array of records ordered by urgency: expired first, then soon,
 * then ok (soonest expiry first), then unknown; ties broken by vaccine name.
 */
export function sortRecordsByUrgency(records, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS) {
    const list = Array.isArray(records) ? records : [];
    const decorated = list.map((record, index) => ({
        record,
        index,
        status: getRecordStatus(record, nowISO, nearDays),
        name: vaccineNameFor(record)
    }));
    decorated.sort((a, b) => {
        const priorityDiff = statusPriority(a.status.code) - statusPriority(b.status.code);
        if (priorityDiff !== 0) {
            return priorityDiff;
        }
        if (a.status.code === 'expired' || a.status.code === 'soon') {
            const daysA = a.status.daysLeft ?? 0;
            const daysB = b.status.daysLeft ?? 0;
            if (daysA !== daysB) {
                return daysA - daysB;
            }
        } else if (a.status.code === 'ok') {
            const expiryA = a.status.expiresOn ?? '9999-12-31';
            const expiryB = b.status.expiresOn ?? '9999-12-31';
            if (expiryA !== expiryB) {
                return expiryA < expiryB ? -1 : 1;
            }
        }
        const nameDiff = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
        if (nameDiff !== 0) {
            return nameDiff;
        }
        return a.index - b.index;
    });
    return decorated.map((entry) => entry.record);
}

/**
 * Count records by status and report the worst status present.
 * Returns { total, expired, soon, ok, unknown, worst } where worst is 'empty' for no records.
 */
export function summarizeRecords(records, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS) {
    const list = Array.isArray(records) ? records : [];
    const summary = { total: list.length, expired: 0, soon: 0, ok: 0, unknown: 0, worst: 'empty' };
    let worstPriority = Infinity;
    for (const record of list) {
        const { code } = getRecordStatus(record, nowISO, nearDays);
        summary[code] += 1;
        const priority = statusPriority(code);
        if (priority < worstPriority) {
            worstPriority = priority;
            summary.worst = code;
        }
    }
    return summary;
}
