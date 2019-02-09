import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import {
    DEMO_EMAIL,
    DEMO_PASSWORD,
    authenticateUser,
    createUser,
    hashPassword,
    normalizeEmail,
    publicUser,
    verifyPassword
} from '../js/core/auth.js';
import { MEMBER_COLORS } from '../js/core/records.js';

function nodeSha256(text) {
    return createHash('sha256').update(text).digest('hex');
}

test('demo credentials constants match the documented values', () => {
    assert.equal(DEMO_EMAIL, 'demo@immunecheck.app');
    assert.equal(DEMO_PASSWORD, 'demo1234');
});

test('normalizeEmail trims and lowercases addresses', () => {
    assert.equal(normalizeEmail('  Demo@ImmuneCheck.App  '), 'demo@immunecheck.app');
    assert.equal(normalizeEmail('ADA@EXAMPLE.COM'), 'ada@example.com');
    assert.equal(normalizeEmail(''), '');
    assert.equal(normalizeEmail('   '), '');
    assert.equal(normalizeEmail(null), '');
    assert.equal(normalizeEmail(undefined), '');
});

test('hashPassword returns the SHA-256 hex digest of salt:password', async () => {
    const hash = await hashPassword('demo1234', 'salt-123');
    assert.match(hash, /^[0-9a-f]{64}$/);
    assert.equal(hash, nodeSha256('salt-123:demo1234'));
    assert.equal(hash, await hashPassword('demo1234', 'salt-123'), 'hashing should be deterministic');

    const otherSalt = await hashPassword('demo1234', 'salt-456');
    assert.notEqual(hash, otherSalt);
    const otherPassword = await hashPassword('demo1235', 'salt-123');
    assert.notEqual(hash, otherPassword);

    const unicode = await hashPassword('pässwörd🔒', 'sält');
    assert.equal(unicode, nodeSha256('sält:pässwörd🔒'));
    const long = await hashPassword('x'.repeat(300), 'y'.repeat(100));
    assert.equal(long, nodeSha256(`${'y'.repeat(100)}:${'x'.repeat(300)}`));
});

test('hashPassword falls back to the pure-JS digest when SubtleCrypto is unavailable', async () => {
    const expected = await hashPassword('demo1234', 'fallback-salt');
    const originalCrypto = globalThis.crypto;
    try {
        Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true });
        assert.equal(await hashPassword('demo1234', 'fallback-salt'), expected);
        assert.equal(await hashPassword('demo1234', 'fallback-salt'), nodeSha256('fallback-salt:demo1234'));
        assert.equal(await verifyPassword('demo1234', 'fallback-salt', expected), true);
        assert.equal(await verifyPassword('wrong', 'fallback-salt', expected), false);
    } finally {
        Object.defineProperty(globalThis, 'crypto', { value: originalCrypto, configurable: true });
    }
    assert.equal(await hashPassword('demo1234', 'fallback-salt'), expected);
});

test('verifyPassword accepts the matching password and rejects everything else', async () => {
    const salt = 'verify-salt';
    const hash = await hashPassword('correct horse 1', salt);
    assert.equal(await verifyPassword('correct horse 1', salt, hash), true);
    assert.equal(await verifyPassword('correct horse 1', salt, hash.toUpperCase()), true);
    assert.equal(await verifyPassword('wrong horse 1', salt, hash), false);
    assert.equal(await verifyPassword('correct horse 1', 'other-salt', hash), false);
    assert.equal(await verifyPassword('correct horse 1', salt, hash.slice(0, 32)), false);
    assert.equal(await verifyPassword('correct horse 1', salt, 'not-hex'), false);
    assert.equal(await verifyPassword(null, salt, hash), false);
    assert.equal(await verifyPassword('correct horse 1', null, hash), false);
    assert.equal(await verifyPassword('correct horse 1', salt, null), false);
    assert.equal(await verifyPassword('correct horse 1', salt, undefined), false);
});

test('createUser hashes the password and creates a default Self member', async () => {
    const user = await createUser({
        name: '  Ada Lovelace  ',
        email: '  Ada@Example.COM ',
        password: 'secret123',
        homeCountry: 'Canada'
    });
    assert.equal(typeof user.id, 'string');
    assert.ok(user.id.length > 0);
    assert.equal(user.name, 'Ada Lovelace');
    assert.equal(user.email, 'ada@example.com');
    assert.match(user.passwordHash, /^[0-9a-f]{64}$/);
    assert.equal(user.passwordHash, nodeSha256(`${user.passwordSalt}:secret123`));
    assert.equal(typeof user.passwordSalt, 'string');
    assert.ok(user.passwordSalt.length >= 8);
    assert.notEqual(user.passwordSalt, 'secret123');
    assert.equal(user.homeCountry, 'Canada');
    assert.ok(!Number.isNaN(new Date(user.createdAt).getTime()));
    assert.deepEqual(user.settings, { expiryAlerts: true, outbreakAlerts: true });

    assert.equal(user.members.length, 1);
    const [member] = user.members;
    assert.equal(typeof member.id, 'string');
    assert.ok(member.id.length > 0);
    assert.notEqual(member.id, user.id);
    assert.equal(member.name, 'Ada Lovelace');
    assert.equal(member.relationship, 'Self');
    assert.equal(member.color, MEMBER_COLORS[0]);
    assert.deepEqual(member.records, []);
    assert.equal(member.createdAt, user.createdAt);
    assert.equal(member.updatedAt, user.createdAt);
    assert.equal(await verifyPassword('secret123', user.passwordSalt, user.passwordHash), true);
    assert.equal(await verifyPassword('secret124', user.passwordSalt, user.passwordHash), false);
});

test('createUser generates unique ids and salts and applies defaults', async () => {
    const first = await createUser({ name: 'First', email: 'first@example.com', password: 'secret123' });
    const second = await createUser({ name: 'First', email: 'first@example.com', password: 'secret123' });
    assert.notEqual(first.id, second.id);
    assert.notEqual(first.passwordSalt, second.passwordSalt);
    assert.notEqual(first.passwordHash, second.passwordHash);
    assert.notEqual(first.members[0].id, second.members[0].id);
    assert.equal(first.homeCountry, 'Canada');

    const custom = await createUser({
        name: 'Grace',
        email: 'grace@example.com',
        password: 'secret123',
        homeCountry: '  United Kingdom  '
    });
    assert.equal(custom.homeCountry, 'United Kingdom');

    const blankCountry = await createUser({
        name: 'Grace',
        email: 'grace@example.com',
        password: 'secret123',
        homeCountry: '   '
    });
    assert.equal(blankCountry.homeCountry, 'Canada');
});

test('authenticateUser accepts matching credentials with case-insensitive email', async () => {
    const ada = await createUser({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });
    const grace = await createUser({ name: 'Grace', email: 'grace@example.com', password: 'another456' });
    const users = [ada, grace];

    const found = await authenticateUser(users, 'ada@example.com', 'secret123');
    assert.equal(found, ada);
    assert.equal(await authenticateUser(users, '  ADA@Example.com ', 'secret123'), ada);
    assert.equal(await authenticateUser(users, 'grace@example.com', 'another456'), grace);
});

test('authenticateUser returns null for bad credentials or malformed user lists', async () => {
    const ada = await createUser({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });
    const users = [ada];

    assert.equal(await authenticateUser(users, 'ada@example.com', 'wrong-password'), null);
    assert.equal(await authenticateUser(users, 'nobody@example.com', 'secret123'), null);
    assert.equal(await authenticateUser(users, 'ada@example.com', ''), null);
    assert.equal(await authenticateUser(users, '', 'secret123'), null);
    assert.equal(await authenticateUser(users, null, 'secret123'), null);
    assert.equal(await authenticateUser(users, 'ada@example.com', null), null);
    assert.equal(await authenticateUser(null, 'ada@example.com', 'secret123'), null);
    assert.equal(await authenticateUser(undefined, 'ada@example.com', 'secret123'), null);
    assert.equal(await authenticateUser([null, {}, ada], 'ada@example.com', 'secret123'), ada);
});

test('publicUser strips password fields from a copy', async () => {
    const user = await createUser({ name: 'Ada', email: 'ada@example.com', password: 'secret123' });
    const safe = publicUser(user);
    assert.notEqual(safe, user);
    assert.equal('passwordHash' in safe, false);
    assert.equal('passwordSalt' in safe, false);
    assert.equal(safe.id, user.id);
    assert.equal(safe.name, 'Ada');
    assert.equal(safe.email, 'ada@example.com');
    assert.deepEqual(safe.settings, user.settings);
    assert.deepEqual(safe.members, user.members);
    assert.equal(typeof user.passwordHash, 'string', 'original user should keep its hash');
    assert.equal(typeof user.passwordSalt, 'string');
    assert.equal(publicUser(null), null);
    assert.equal(publicUser(undefined), null);
});
