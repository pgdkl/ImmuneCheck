/**
 * Family member and vaccination record helpers.
 * All mutation helpers are pure: they return new objects instead of editing the input.
 */

export const MEMBER_COLORS = [
    '#ff5a57',
    '#5eb5df',
    '#58e06b',
    '#ffd23f',
    '#9b7ede',
    '#ff9f6b'
];

export const RELATIONSHIPS = ['Self', 'Partner', 'Child', 'Parent', 'Family', 'Friend'];

/** Generate a reasonably unique id, preferring crypto.randomUUID when available. */
function randomId(prefix = 'id') {
    const cryptoObj = globalThis.crypto;
    if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
        return `${prefix}_${cryptoObj.randomUUID()}`;
    }
    const time = Date.now().toString(36);
    const random = Math.random().toString(36).slice(2, 10);
    return `${prefix}_${time}${random}`;
}

function defaultColorFor(name) {
    let hash = 0;
    for (const character of String(name || '')) {
        hash = (hash * 31 + character.codePointAt(0)) >>> 0;
    }
    return MEMBER_COLORS[hash % MEMBER_COLORS.length];
}

/** Create a new family member with no vaccination records yet. */
export function createMember({ name, relationship, color } = {}) {
    const now = new Date().toISOString();
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanRelationship = typeof relationship === 'string' && relationship.trim()
        ? relationship.trim()
        : 'Family';
    const cleanColor = typeof color === 'string' && color.trim()
        ? color.trim()
        : defaultColorFor(cleanName);
    return {
        id: randomId('m'),
        name: cleanName,
        relationship: cleanRelationship,
        color: cleanColor,
        createdAt: now,
        updatedAt: now,
        records: []
    };
}

/** Return one or two uppercase initials for a member name. */
export function memberInitials(name) {
    const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
        return '';
    }
    if (words.length === 1) {
        return Array.from(words[0])[0].toUpperCase();
    }
    const first = Array.from(words[0])[0];
    const last = Array.from(words[words.length - 1])[0];
    return `${first}${last}`.toUpperCase();
}
