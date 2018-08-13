/**
 * Outbreak and vaccination-expiry alert logic for the ImmuneCheck prototype.
 * Outbreak reports come from demo data and alerts are informational, not medical advice.
 */

import { OUTBREAKS } from '../data/outbreaks.js';
import { getVaccine } from '../data/vaccines.js';
import { formatDisplayDate, todayISO } from './dates.js';
import { latestRecordFor } from './records.js';
import { NEAR_EXPIRY_DAYS, getRecordStatus } from './status.js';

export const RISK_ORDER = { high: 0, medium: 1, low: 2 };

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

/** Rank a risk level for sorting; unknown levels rank last (3). */
export function riskRank(level) {
    const key = typeof level === 'string' ? level.trim().toLowerCase() : '';
    return Object.prototype.hasOwnProperty.call(RISK_ORDER, key) ? RISK_ORDER[key] : 3;
}

/** Outbreaks that are still active or being monitored (resolved reports are excluded). */
export function getActiveOutbreaks(outbreaks = OUTBREAKS) {
    if (!Array.isArray(outbreaks)) {
        return [];
    }
    return outbreaks.filter((outbreak) => outbreak && (outbreak.status === 'active' || outbreak.status === 'monitoring'));
}

/** Return a new array sorted by risk level, then cases descending, then country name. */
export function sortOutbreaksByRisk(outbreaks = OUTBREAKS) {
    if (!Array.isArray(outbreaks)) {
        return [];
    }
    return [...outbreaks].sort((a, b) => {
        const riskDiff = riskRank(a?.riskLevel) - riskRank(b?.riskLevel);
        if (riskDiff !== 0) {
            return riskDiff;
        }
        const casesDiff = (Number(b?.cases) || 0) - (Number(a?.cases) || 0);
        if (casesDiff !== 0) {
            return casesDiff;
        }
        const countryDiff = String(a?.country || '').localeCompare(String(b?.country || ''));
        if (countryDiff !== 0) {
            return countryDiff;
        }
        return String(a?.id || '').localeCompare(String(b?.id || ''));
    });
}

function normalizeCountry(value) {
    return String(value ?? '').trim().toLowerCase();
}

function matchesHomeCountry(outbreak, homeCountry) {
    const needle = normalizeCountry(homeCountry);
    if (!needle) {
        return false;
    }
    return normalizeCountry(outbreak.country) === needle || normalizeCountry(outbreak.countryCode) === needle;
}

/**
 * Alerts for active outbreaks in the user's home country (matched by country name or code,
 * case-insensitively). Outbreaks with a vaccine id also list members who are missing,
 * expired, soon or otherwise not confirmed up to date for that vaccine.
 */
export function getOutbreakAlerts({
    outbreaks = OUTBREAKS,
    homeCountry,
    members = [],
    nowISO = todayISO(),
    nearDays = NEAR_EXPIRY_DAYS
} = {}) {
    const memberList = Array.isArray(members) ? members.filter(Boolean) : [];
    const relevant = getActiveOutbreaks(outbreaks).filter((outbreak) => matchesHomeCountry(outbreak, homeCountry));

    return sortOutbreaksByRisk(relevant).map((outbreak) => {
        const alert = {
            id: `outbreak-${outbreak.id}`,
            type: 'outbreak',
            severity: outbreak.riskLevel === 'high' ? 'high' : 'medium',
            title: `${outbreak.disease} outbreak in ${outbreak.country}`,
            message: `${outbreak.disease}: ${outbreak.cases} cases reported in ${outbreak.country}. Status: ${outbreak.status}. Review vaccination records before travel.`,
            country: outbreak.country,
            countryCode: outbreak.countryCode,
            disease: outbreak.disease,
            vaccineId: outbreak.vaccineId ?? null,
            status: outbreak.status
        };

        if (outbreak.vaccineId) {
            alert.memberWarnings = [];
            for (const member of memberList) {
                const record = latestRecordFor(member, outbreak.vaccineId);
                const status = record ? getRecordStatus(record, nowISO, nearDays) : null;
                if (status && status.code === 'ok') {
                    continue;
                }
                alert.memberWarnings.push({
                    memberId: member.id,
                    memberName: member.name,
                    statusCode: status ? status.code : 'missing'
                });
            }
        }
        return alert;
    });
}

function pluralDays(count) {
    const value = Math.abs(count);
    return `${value} ${value === 1 ? 'day' : 'days'}`;
}

/**
 * Alerts for every expired or near-expiry record across the given members,
 * sorted by severity (expired first) and then by days left ascending.
 */
export function getExpiryAlerts(members, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS) {
    const memberList = Array.isArray(members) ? members.filter(Boolean) : [];
    const alerts = [];

    for (const member of memberList) {
        const records = Array.isArray(member.records) ? member.records : [];
        for (const record of records) {
            const status = getRecordStatus(record, nowISO, nearDays);
            if (status.code !== 'expired' && status.code !== 'soon') {
                continue;
            }
            const vaccine = getVaccine(record.vaccineId);
            const vaccineName = vaccine ? vaccine.name : String(record.vaccineId);
            const memberName = String(member.name ?? 'Member');
            const expired = status.code === 'expired';
            let message;
            if (expired) {
                message = `${memberName}'s ${vaccineName} vaccination expired on ${formatDisplayDate(status.expiresOn)} (${pluralDays(status.daysLeft)} ago).`;
            } else if (status.daysLeft === 0) {
                message = `${memberName}'s ${vaccineName} vaccination expires today (${formatDisplayDate(status.expiresOn)}).`;
            } else {
                message = `${memberName}'s ${vaccineName} vaccination expires in ${pluralDays(status.daysLeft)} on ${formatDisplayDate(status.expiresOn)}.`;
            }
            alerts.push({
                id: `expiry-${member.id}-${record.id}`,
                type: 'expiry',
                severity: expired ? 'high' : 'medium',
                title: expired ? `${vaccineName} vaccination expired` : `${vaccineName} vaccination expires soon`,
                message,
                memberId: member.id,
                memberName: member.name,
                vaccineId: record.vaccineId,
                status
            });
        }
    }

    alerts.sort((a, b) => {
        const severityDiff = (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3);
        if (severityDiff !== 0) {
            return severityDiff;
        }
        const daysA = a.status.daysLeft ?? 0;
        const daysB = b.status.daysLeft ?? 0;
        if (daysA !== daysB) {
            return daysA - daysB;
        }
        const titleDiff = a.title.localeCompare(b.title);
        if (titleDiff !== 0) {
            return titleDiff;
        }
        return a.id.localeCompare(b.id);
    });
    return alerts;
}

/**
 * Combine home-country outbreak alerts and expiry reminders.
 * Pure helper: filtering by user notification settings is left to the caller.
 */
export function getAllAlerts({
    outbreaks = OUTBREAKS,
    homeCountry,
    members = [],
    nowISO = todayISO(),
    nearDays = NEAR_EXPIRY_DAYS
} = {}) {
    const outbreakAlerts = getOutbreakAlerts({ outbreaks, homeCountry, members, nowISO, nearDays });
    const expiryAlerts = getExpiryAlerts(members, nowISO, nearDays);
    return {
        outbreakAlerts,
        expiryAlerts,
        total: outbreakAlerts.length + expiryAlerts.length
    };
}

/** Count alerts by severity, returning { high, medium, low }. */
export function countAlertsBySeverity(alerts) {
    const counts = { high: 0, medium: 0, low: 0 };
    if (!Array.isArray(alerts)) {
        return counts;
    }
    for (const alert of alerts) {
        const severity = alert?.severity;
        if (severity === 'high' || severity === 'medium' || severity === 'low') {
            counts[severity] += 1;
        }
    }
    return counts;
}
