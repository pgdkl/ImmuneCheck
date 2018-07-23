/**
 * Travel destination search and personalised vaccination planning.
 * Plans are simplified for the prototype and are not medical advice.
 */

import { DESTINATIONS } from '../data/destinations.js';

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
