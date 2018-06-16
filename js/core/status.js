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
