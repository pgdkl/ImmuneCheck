/**
 * UTC-safe helpers for calendar dates stored as 'YYYY-MM-DD' strings.
 * All arithmetic uses UTC so results never shift with the local timezone.
 */

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_NAMES = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];
const MS_PER_DAY = 86400000;

function pad2(value) {
    return String(value).padStart(2, '0');
}

function utcDate(year, monthIndex, day) {
    const date = new Date(0);
    date.setUTCFullYear(year, monthIndex, day);
    date.setUTCHours(0, 0, 0, 0);
    return date;
}

function daysInMonth(year, monthIndex) {
    return utcDate(year, monthIndex + 1, 0).getUTCDate();
}

/** Format a Date as 'YYYY-MM-DD' in UTC; returns '' for invalid dates. */
export function formatISODate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        return '';
    }
    const year = String(date.getUTCFullYear()).padStart(4, '0');
    return `${year}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/** Current calendar date in UTC as 'YYYY-MM-DD'. */
export function todayISO(now = new Date()) {
    const date = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(date.getTime())) {
        return formatISODate(new Date());
    }
    return formatISODate(date);
}

/** Parse a strict 'YYYY-MM-DD' string into a UTC Date at midnight, or null when invalid. */
export function parseISODate(value) {
    if (typeof value !== 'string') {
        return null;
    }
    const match = ISO_DATE_PATTERN.exec(value);
    if (!match) {
        return null;
    }
    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (year < 1 || monthIndex < 0 || monthIndex > 11 || day < 1 || day > daysInMonth(year, monthIndex)) {
        return null;
    }
    return utcDate(year, monthIndex, day);
}

/** True when value is a strict 'YYYY-MM-DD' string representing a real calendar date. */
export function isValidISODate(value) {
    return parseISODate(value) !== null;
}

/**
 * Add a number of months to an ISO date, clamping the day to the end of the target month.
 * Returns null when the input date is invalid or months is not finite.
 */
export function addMonths(isoDate, months) {
    const date = parseISODate(isoDate);
    if (!date || !Number.isFinite(months)) {
        return null;
    }
    const totalMonths = date.getUTCFullYear() * 12 + date.getUTCMonth() + Math.trunc(months);
    const year = Math.floor(totalMonths / 12);
    const monthIndex = totalMonths - year * 12;
    const day = Math.min(date.getUTCDate(), daysInMonth(year, monthIndex));
    return formatISODate(utcDate(year, monthIndex, day));
}

/** Whole days from fromISO to toISO (to - from); returns 0 when either date is invalid. */
export function daysBetween(fromISO, toISO) {
    const from = parseISODate(fromISO);
    const to = parseISODate(toISO);
    if (!from || !to) {
        return 0;
    }
    return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

/** Human readable date such as 'Apr 11, 2019'; returns '' when the date is invalid. */
export function formatDisplayDate(isoDate) {
    const date = parseISODate(isoDate);
    if (!date) {
        return '';
    }
    return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}
