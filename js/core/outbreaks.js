/**
 * Outbreak and vaccination-expiry alert logic for the ImmuneCheck prototype.
 * Outbreak reports come from demo data and alerts are informational, not medical advice.
 */

import { OUTBREAKS } from '../data/outbreaks.js';

export const RISK_ORDER = { high: 0, medium: 1, low: 2 };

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
