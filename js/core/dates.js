/**
 * UTC-safe helpers for calendar dates stored as 'YYYY-MM-DD' strings.
 * All arithmetic uses UTC so results never shift with the local timezone.
 */

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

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
