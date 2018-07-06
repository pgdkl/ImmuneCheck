/**
 * Family member and vaccination record helpers.
 * All mutation helpers are pure: they return new objects instead of editing the input.
 */

import { getVaccine } from '../data/vaccines.js';
import { todayISO } from './dates.js';
import {
    NEAR_EXPIRY_DAYS,
    getRecordStatus,
    sortRecordsByUrgency,
    summarizeRecords
} from './status.js';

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

/** Append a vaccination record to a member, returning a new member object. */
export function addRecord(member, { vaccineId, administeredOn, notes = '' } = {}) {
    if (!member) {
        return null;
    }
    const now = new Date().toISOString();
    const record = {
        id: randomId('r'),
        vaccineId,
        administeredOn,
        notes: typeof notes === 'string' ? notes : '',
        createdAt: now,
        updatedAt: now
    };
    const existing = Array.isArray(member.records) ? member.records : [];
    return {
        ...member,
        records: [...existing, record],
        updatedAt: now
    };
}

/**
 * Patch a record on a member and return a new member object.
 * Unknown record ids leave the member unchanged (a shallow copy is returned).
 */
export function updateRecord(member, recordId, patch = {}) {
    if (!member) {
        return null;
    }
    const existing = Array.isArray(member.records) ? member.records : [];
    const index = existing.findIndex((record) => record && record.id === recordId);
    if (index === -1) {
        return { ...member, records: [...existing] };
    }
    const changes = patch || {};
    const now = new Date().toISOString();
    const current = existing[index];
    const updated = {
        ...current,
        vaccineId: changes.vaccineId !== undefined ? changes.vaccineId : current.vaccineId,
        administeredOn: changes.administeredOn !== undefined ? changes.administeredOn : current.administeredOn,
        notes: changes.notes !== undefined ? String(changes.notes ?? '') : current.notes,
        updatedAt: now
    };
    const records = [...existing];
    records[index] = updated;
    return { ...member, records, updatedAt: now };
}

/** Remove a record from a member, returning a new member object. */
export function removeRecord(member, recordId) {
    if (!member) {
        return null;
    }
    const existing = Array.isArray(member.records) ? member.records : [];
    const records = existing.filter((record) => !record || record.id !== recordId);
    if (records.length === existing.length) {
        return { ...member, records };
    }
    return { ...member, records, updatedAt: new Date().toISOString() };
}

function recordsOf(memberOrRecords) {
    if (Array.isArray(memberOrRecords)) {
        return memberOrRecords;
    }
    if (memberOrRecords && Array.isArray(memberOrRecords.records)) {
        return memberOrRecords.records;
    }
    return [];
}

/**
 * Find the most recent record for a vaccine id.
 * Accepts either a member object or a plain array of records; returns null when none match.
 */
export function latestRecordFor(memberOrRecords, vaccineId) {
    let latest = null;
    let latestKey = '';
    for (const record of recordsOf(memberOrRecords)) {
        if (!record || record.vaccineId !== vaccineId) {
            continue;
        }
        const key = `${record.administeredOn || ''}|${record.updatedAt || record.createdAt || ''}`;
        if (latest === null || key > latestKey) {
            latest = record;
            latestKey = key;
        }
    }
    return latest;
}

function toDatePart(value) {
    if (typeof value !== 'string' || value === '') {
        return null;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }
    return parsed.toISOString().slice(0, 10);
}

function computeLastUpdated(member, records) {
    if (records.length === 0) {
        return null;
    }
    const stamps = [];
    for (const record of records) {
        const stamp = toDatePart(record?.updatedAt) || toDatePart(record?.createdAt);
        if (stamp) {
            stamps.push(stamp);
        }
    }
    const memberStamp = toDatePart(member?.updatedAt);
    if (memberStamp) {
        stamps.push(memberStamp);
    }
    if (stamps.length === 0) {
        return null;
    }
    stamps.sort();
    return stamps[stamps.length - 1];
}

/**
 * Summarise a member's records: status counts, worst status, last updated date,
 * and records sorted by urgency with their vaccine and status attached.
 */
export function getMemberSummary(member, nowISO = todayISO(), nearDays = NEAR_EXPIRY_DAYS) {
    const records = Array.isArray(member?.records) ? member.records : [];
    const counts = summarizeRecords(records, nowISO, nearDays);
    const sorted = sortRecordsByUrgency(records, nowISO, nearDays);
    const entries = sorted.map((record) => ({
        record,
        vaccine: getVaccine(record.vaccineId) ?? null,
        status: getRecordStatus(record, nowISO, nearDays)
    }));
    return {
        ...counts,
        lastUpdated: computeLastUpdated(member, records),
        records: entries
    };
}
