/**
 * Travel destination search and personalised vaccination planning.
 * Plans are simplified for the prototype and are not medical advice.
 */

import { DESTINATIONS } from '../data/destinations.js';
import { getVaccine } from '../data/vaccines.js';
import { todayISO } from './dates.js';
import { latestRecordFor } from './records.js';
import { NEAR_EXPIRY_DAYS, getRecordStatus } from './status.js';

/** Trim and lowercase a search query. */
export function normalizeSearch(value) {
    return String(value ?? '').trim().toLowerCase();
}

/**
 * Filter destinations by query and sort by match quality:
 * name prefix matches first, then name substring matches, then region matches.
 * An empty query returns every destination sorted by name.
 */
export function searchDestinations(destinations = DESTINATIONS, query = '') {
    const list = Array.isArray(destinations) ? destinations.filter(Boolean) : [];
    const needle = normalizeSearch(query);
    const byName = (a, b) => String(a.name).localeCompare(String(b.name));

    if (!needle) {
        return [...list].sort(byName);
    }

    const matches = [];
    for (const destination of list) {
        const name = normalizeSearch(destination.name);
        const region = normalizeSearch(destination.region);
        let rank = -1;
        if (name.startsWith(needle)) {
            rank = 0;
        } else if (name.includes(needle)) {
            rank = 1;
        } else if (region.includes(needle)) {
            rank = 2;
        }
        if (rank !== -1) {
            matches.push({ destination, rank });
        }
    }

    matches.sort((a, b) => a.rank - b.rank || byName(a.destination, b.destination));
    return matches.map((match) => match.destination);
}

function buildNeeds(member, vaccineIds, nowISO, nearDays, covered, seen) {
    const needs = [];
    for (const vaccineId of vaccineIds || []) {
        if (seen.has(vaccineId)) {
            continue;
        }
        const vaccine = getVaccine(vaccineId);
        if (!vaccine) {
            continue;
        }
        seen.add(vaccineId);

        const record = latestRecordFor(member, vaccineId);
        const status = record ? getRecordStatus(record, nowISO, nearDays) : null;

        if (status && status.code === 'ok') {
            covered.push({ vaccine, status });
            continue;
        }

        let state = 'missing';
        if (status && (status.code === 'expired' || status.code === 'soon')) {
            state = status.code;
        }
        // Records with an unreadable date keep their 'unknown' status but count as missing.
        needs.push({ vaccine, status, state });
    }
    return needs;
}

/**
 * Build a personalised vaccination plan for a member travelling to a destination.
 * Vaccines the member already has with an 'ok' status move to `covered`; the rest are
 * returned as required/recommended needs with state 'missing', 'expired' or 'soon'.
 */
export function getTravelPlan(member, destination, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS) {
    if (!destination) {
        return { destination: null, required: [], recommended: [], covered: [], neededCount: 0 };
    }
    const seen = new Set();
    const covered = [];
    const required = buildNeeds(member, destination.required, nowISO, nearDays, covered, seen);
    const recommended = buildNeeds(member, destination.recommended, nowISO, nearDays, covered, seen);
    return {
        destination,
        required,
        recommended,
        covered,
        neededCount: required.length + recommended.length
    };
}

/**
 * Compact counts for a trip plan.
 * `isComplete` is true when no required or recommended vaccine is outstanding.
 */
export function getTripSummary(member, destination, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS) {
    const plan = getTravelPlan(member, destination, nowISO, nearDays);
    return {
        requiredNeeded: plan.required.length,
        recommendedNeeded: plan.recommended.length,
        covered: plan.covered.length,
        totalNeeded: plan.neededCount,
        isComplete: plan.neededCount === 0
    };
}
