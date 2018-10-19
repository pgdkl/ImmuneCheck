/**
 * Local storage state for the ImmuneCheck prototype.
 * The seed state is demo data with simplified validity periods; it is not medical advice.
 */

import { DEMO_EMAIL } from './auth.js';
import { addMonths, isValidISODate, todayISO } from './dates.js';
import { MEMBER_COLORS } from './records.js';
import { validateImportData } from './validation.js';

export const STORAGE_KEY = 'immunecheck.state.v1';

// SHA-256 of "<DEMO_SALT>:demo1234" (DEMO_PASSWORD), precomputed so seeding stays synchronous.
const DEMO_SALT = '6b3b41ea-5f0a-43fa-aa8e-4ddaa7959de4';
const DEMO_HASH = 'b6d8ca6e0773b37667443cf8f4b8479d3d57af68b26d6e873669edc3a74df307';

function seedRecord(id, vaccineId, administeredOn, stamp, notes = '') {
    return { id, vaccineId, administeredOn, notes, createdAt: stamp, updatedAt: stamp };
}

function seedMember(id, name, relationship, color, stamp, records) {
    return { id, name, relationship, color, createdAt: stamp, updatedAt: stamp, records };
}

/**
 * Build the demo state anchored on nowISO (a 'YYYY-MM-DD' date):
 * one demo user with three family members and a mix of expired, near-expiry and valid records.
 */
export function createSeedState(nowISO = todayISO()) {
    const base = isValidISODate(nowISO) ? nowISO : todayISO();
    const stamp = `${base}T12:00:00.000Z`;

    // Xiaodong (Self, red): tetanus expired; typhoid expires soon; everything else up to date.
    const xiaodong = seedMember('m1', 'Xiaodong Yan', 'Self', MEMBER_COLORS[0], stamp, [
        // About 11 years ago with a 10-year validity: expired roughly a year ago.
        seedRecord('r1', 'tetanus', addMonths(base, -132), stamp, 'Booster before university.'),
        // About 34 months ago with 36-month validity: always inside the 90-day near-expiry window.
        seedRecord('r2', 'typhoid', addMonths(base, -34), stamp, 'Travel clinic, trip to South America.'),
        seedRecord('r3', 'hepatitisA', addMonths(base, -36), stamp, 'Two-dose series completed.'),
        seedRecord('r4', 'hepatitisB', addMonths(base, -60), stamp),
        seedRecord('r5', 'polio', addMonths(base, -180), stamp),
        seedRecord('r6', 'varicella', addMonths(base, -300), stamp, 'Chickenpox as a child, documented.')
    ]);

    // Prasanga (Friend): all up to date; tetanus expires in about a year.
    const prasanga = seedMember('m2', 'Prasanga Dhakal', 'Friend', MEMBER_COLORS[1], stamp, [
        seedRecord('r7', 'tetanus', addMonths(base, -108), stamp),
        seedRecord('r8', 'mmr', addMonths(base, -180), stamp),
        seedRecord('r9', 'hepatitisB', addMonths(base, -48), stamp)
    ]);

    // Jeremy (Friend): tetanus expired; influenza and hepatitis A up to date.
    const jeremy = seedMember('m3', 'Jeremy Hetzel', 'Friend', MEMBER_COLORS[4], stamp, [
        seedRecord('r10', 'tetanus', addMonths(base, -144), stamp),
        // About 8 months ago with 12-month validity: expires in roughly 4 months, outside the 90-day window.
        seedRecord('r11', 'influenza', addMonths(base, -8), stamp, 'Annual flu shot.'),
        seedRecord('r12', 'hepatitisA', addMonths(base, -24), stamp)
    ]);

    return {
        version: 1,
        users: [
            {
                id: 'u1',
                name: 'Xiaodong Yan',
                email: DEMO_EMAIL,
                passwordHash: DEMO_HASH,
                passwordSalt: DEMO_SALT,
                homeCountry: 'Canada',
                createdAt: stamp,
                settings: { expiryAlerts: true, outbreakAlerts: true },
                members: [xiaodong, prasanga, jeremy]
            }
        ],
        session: { userId: 'u1' },
        activeMemberId: 'm1'
    };
}

/**
 * Create a storage adapter around a localStorage-like object.
 * options.nowISO pins the date used when seeding or resetting without an explicit date,
 * which keeps tests deterministic.
 */
export function createStore(storage = globalThis.localStorage, options = {}) {
    const configuredNow = isValidISODate(options.nowISO) ? options.nowISO : null;

    function referenceISO(explicit) {
        if (isValidISODate(explicit)) {
            return explicit;
        }
        return configuredNow || todayISO();
    }

    function getStorage() {
        if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
            return storage;
        }
        return null;
    }

    function seed() {
        return createSeedState(referenceISO());
    }

    function load() {
        const target = getStorage();
        if (!target) {
            return seed();
        }
        let raw;
        try {
            raw = target.getItem(STORAGE_KEY);
        } catch {
            return seed();
        }
        if (typeof raw !== 'string' || raw.trim() === '') {
            return seed();
        }
        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch {
            return seed();
        }
        const check = validateImportData(parsed);
        return check.valid ? parsed : seed();
    }

    function save(state) {
        const target = getStorage();
        if (!target) {
            return false;
        }
        try {
            target.setItem(STORAGE_KEY, JSON.stringify(state));
            return true;
        } catch {
            return false;
        }
    }

    function reset(nowISO) {
        const state = createSeedState(referenceISO(nowISO));
        save(state);
        return state;
    }

    function exportData(state) {
        return JSON.stringify(state, null, 2);
    }

    function importData(jsonText) {
        if (typeof jsonText !== 'string' || jsonText.trim() === '') {
            return { ok: false, error: 'Import data is empty.' };
        }
        let parsed;
        try {
            parsed = JSON.parse(jsonText);
        } catch {
            return { ok: false, error: 'Import data is not valid JSON.' };
        }
        const check = validateImportData(parsed);
        if (!check.valid) {
            const firstError = Object.values(check.errors)[0];
            return { ok: false, error: firstError || 'Import data is invalid.' };
        }
        return { ok: true, state: parsed };
    }

    function getCurrentUser(state) {
        if (!state || !state.session || typeof state.session.userId !== 'string' || !Array.isArray(state.users)) {
            return null;
        }
        return state.users.find((user) => user && user.id === state.session.userId) || null;
    }

    function getMemberById(user, memberId) {
        if (!user || !Array.isArray(user.members)) {
            return null;
        }
        return user.members.find((member) => member && member.id === memberId) || null;
    }

    return { load, save, reset, exportData, importData, getCurrentUser, getMemberById };
}
