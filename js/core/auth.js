/**
 * Local demo authentication helpers.
 * Passwords are salted and hashed with SHA-256 in the browser for this prototype;
 * this is not a substitute for server-side authentication in a real product.
 */

import { MEMBER_COLORS } from './records.js';

export const DEMO_EMAIL = 'demo@immunecheck.app';
export const DEMO_PASSWORD = 'demo1234';

const HEX_DIGITS = '0123456789abcdef';

const SHA256_CONSTANTS = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function toHex(bytes) {
    let output = '';
    for (let index = 0; index < bytes.length; index += 1) {
        output += HEX_DIGITS[bytes[index] >> 4] + HEX_DIGITS[bytes[index] & 15];
    }
    return output;
}

function rotateRight(value, bits) {
    return (value >>> bits) | (value << (32 - bits));
}

// Pure-JS SHA-256 used only when crypto.subtle is unavailable (for example on plain HTTP).
function sha256Fallback(text) {
    const bytes = new TextEncoder().encode(text);
    const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
    const data = new Uint8Array(paddedLength);
    data.set(bytes);
    data[bytes.length] = 0x80;

    const view = new DataView(data.buffer);
    const bitLength = bytes.length * 8;
    view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
    view.setUint32(paddedLength - 4, bitLength >>> 0, false);

    const hash = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    const schedule = new Uint32Array(64);

    for (let offset = 0; offset < paddedLength; offset += 64) {
        for (let index = 0; index < 16; index += 1) {
            schedule[index] = view.getUint32(offset + index * 4, false);
        }
        for (let index = 16; index < 64; index += 1) {
            const w15 = schedule[index - 15];
            const w2 = schedule[index - 2];
            const s0 = rotateRight(w15, 7) ^ rotateRight(w15, 18) ^ (w15 >>> 3);
            const s1 = rotateRight(w2, 17) ^ rotateRight(w2, 19) ^ (w2 >>> 10);
            schedule[index] = (schedule[index - 16] + s0 + schedule[index - 7] + s1) >>> 0;
        }

        let [a, b, c, d, e, f, g, h] = hash;
        for (let index = 0; index < 64; index += 1) {
            const sum1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
            const choose = (e & f) ^ (~e & g);
            const temp1 = (h + sum1 + choose + SHA256_CONSTANTS[index] + schedule[index]) >>> 0;
            const sum0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
            const majority = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (sum0 + majority) >>> 0;

            h = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }

        hash[0] = (hash[0] + a) >>> 0;
        hash[1] = (hash[1] + b) >>> 0;
        hash[2] = (hash[2] + c) >>> 0;
        hash[3] = (hash[3] + d) >>> 0;
        hash[4] = (hash[4] + e) >>> 0;
        hash[5] = (hash[5] + f) >>> 0;
        hash[6] = (hash[6] + g) >>> 0;
        hash[7] = (hash[7] + h) >>> 0;
    }

    const output = new Uint8Array(32);
    const outputView = new DataView(output.buffer);
    hash.forEach((value, index) => outputView.setUint32(index * 4, value, false));
    return toHex(output);
}

/** Trim and lowercase an email address. */
export function normalizeEmail(email) {
    return String(email ?? '').trim().toLowerCase();
}

/** SHA-256 hex digest of `${salt}:${password}`, using crypto.subtle when available. */
export async function hashPassword(password, salt) {
    const input = `${salt}:${password}`;
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (subtle && typeof subtle.digest === 'function') {
        const encoded = new TextEncoder().encode(input);
        const digest = await subtle.digest('SHA-256', encoded);
        return toHex(new Uint8Array(digest));
    }
    return sha256Fallback(input);
}

/** Constant-time-ish comparison of a password against a stored salt and hash. */
export async function verifyPassword(password, salt, expectedHash) {
    if (typeof password !== 'string' || typeof salt !== 'string' || typeof expectedHash !== 'string') {
        return false;
    }
    const actual = await hashPassword(password, salt);
    const expected = expectedHash.toLowerCase();
    if (actual.length !== expected.length) {
        return false;
    }
    let difference = 0;
    for (let index = 0; index < actual.length; index += 1) {
        difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
    }
    return difference === 0;
}

function randomToken() {
    const cryptoObj = globalThis.crypto;
    if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
        return cryptoObj.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Create a new user with a salted password hash, default notification settings,
 * and a first family member representing the user ("Self").
 */
export async function createUser({ name, email, password, homeCountry = 'Canada' } = {}) {
    const now = new Date().toISOString();
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = normalizeEmail(email);
    const cleanCountry = typeof homeCountry === 'string' && homeCountry.trim() ? homeCountry.trim() : 'Canada';
    const passwordSalt = randomToken();
    const passwordHash = await hashPassword(password, passwordSalt);
    const member = {
        id: `m_${randomToken()}`,
        name: cleanName,
        relationship: 'Self',
        color: MEMBER_COLORS[0],
        createdAt: now,
        updatedAt: now,
        records: []
    };
    return {
        id: `u_${randomToken()}`,
        name: cleanName,
        email: cleanEmail,
        passwordHash,
        passwordSalt,
        homeCountry: cleanCountry,
        createdAt: now,
        settings: { expiryAlerts: true, outbreakAlerts: true },
        members: [member]
    };
}

/** Return the user whose email matches (case-insensitively) and whose password verifies, or null. */
export async function authenticateUser(users, email, password) {
    if (!Array.isArray(users) || typeof password !== 'string' || password.length === 0) {
        return null;
    }
    const target = normalizeEmail(email);
    if (!target) {
        return null;
    }
    const user = users.find((candidate) => candidate && normalizeEmail(candidate.email) === target);
    if (!user) {
        return null;
    }
    const matches = await verifyPassword(password, user.passwordSalt, user.passwordHash);
    return matches ? user : null;
}

/** Shallow copy of a user without the password hash and salt fields. */
export function publicUser(user) {
    if (!user || typeof user !== 'object') {
        return null;
    }
    const safe = { ...user };
    delete safe.passwordHash;
    delete safe.passwordSalt;
    return safe;
}
