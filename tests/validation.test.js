import test from 'node:test';
import assert from 'node:assert/strict';

import {
    validateEmail,
    validateImportData,
    validateLogin,
    validateMemberInput,
    validatePassword,
    validateSignup,
    validateVaccinationInput
} from '../js/core/validation.js';

function assertValid(result) {
    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, {});
}

function assertInvalid(result, expectedFields) {
    assert.equal(result.valid, false);
    for (const field of expectedFields) {
        assert.equal(typeof result.errors[field], 'string', `expected an error for ${field}`);
        assert.ok(result.errors[field].length > 0);
    }
    assert.deepEqual(Object.keys(result.errors).sort(), [...expectedFields].sort());
}

test('validateEmail accepts common address formats', () => {
    assertValid(validateEmail('ada@example.com'));
    assertValid(validateEmail('  Ada.Lovelace+travel@sub.example.co.uk  '));
    assertValid(validateEmail('demo@immunecheck.app'));
});

test('validateEmail rejects missing and malformed addresses', () => {
    assertInvalid(validateEmail(''), ['email']);
    assertInvalid(validateEmail('   '), ['email']);
    assertInvalid(validateEmail('plainaddress'), ['email']);
    assertInvalid(validateEmail('missing@domain'), ['email']);
    assertInvalid(validateEmail('@example.com'), ['email']);
    assertInvalid(validateEmail('two@@example.com'), ['email']);
    assertInvalid(validateEmail('space in@example.com'), ['email']);
    assertInvalid(validateEmail(`${'a'.repeat(250)}@example.com`), ['email']);
    assertInvalid(validateEmail(null), ['email']);
    assertInvalid(validateEmail(undefined), ['email']);
    assertInvalid(validateEmail(12345), ['email']);
    assert.equal(validateEmail('').errors.email, 'Email is required.');
});

test('validatePassword enforces length, a letter and a number', () => {
    assertValid(validatePassword('demo1234'));
    assertValid(validatePassword('abcdefg1'));
    assertValid(validatePassword('12345678a'));
    assertValid(validatePassword('Passw0rd!'));
    assertValid(validatePassword('abcde12x'));

    assertInvalid(validatePassword(''), ['password']);
    assertInvalid(validatePassword('short1'), ['password']);
    assertInvalid(validatePassword('abcdefgh'), ['password']);
    assertInvalid(validatePassword('12345678'), ['password']);
    assertInvalid(validatePassword('!@#$%^&*1'), ['password']);
    assertInvalid(validatePassword(null), ['password']);
    assertInvalid(validatePassword(12345678), ['password']);

    assert.equal(validatePassword('').errors.password, 'Password is required.');
    assert.equal(validatePassword('short1').errors.password, 'Password must be at least 8 characters.');
    assert.equal(validatePassword('abcdefgh').errors.password, 'Password must include at least one letter and one number.');
    assert.equal(validatePassword('12345678').errors.password, 'Password must include at least one letter and one number.');
});

test('validateSignup validates every field and checks the confirmation', () => {
    assertValid(validateSignup({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'demo1234',
        confirmPassword: 'demo1234'
    }));
    assertValid(validateSignup({
        name: '  A  ',
        email: ' a@b.co ',
        password: 'abcde12x',
        confirmPassword: 'abcde12x'
    }));

    assertInvalid(validateSignup({}), ['name', 'email', 'password', 'confirmPassword']);
    assertInvalid(validateSignup({
        name: '   ',
        email: 'bad',
        password: 'short',
        confirmPassword: 'other'
    }), ['name', 'email', 'password', 'confirmPassword']);

    const mismatch = validateSignup({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'demo1234',
        confirmPassword: 'demo12345'
    });
    assertInvalid(mismatch, ['confirmPassword']);
    assert.equal(mismatch.errors.confirmPassword, 'Passwords do not match.');

    const missingConfirm = validateSignup({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'demo1234',
        confirmPassword: ''
    });
    assertInvalid(missingConfirm, ['confirmPassword']);
    assert.equal(missingConfirm.errors.confirmPassword, 'Please confirm your password.');

    const longName = validateSignup({
        name: 'a'.repeat(61),
        email: 'ada@example.com',
        password: 'demo1234',
        confirmPassword: 'demo1234'
    });
    assertInvalid(longName, ['name']);

    assertValid(validateSignup({
        name: 'a'.repeat(60),
        email: 'ada@example.com',
        password: 'demo1234',
        confirmPassword: 'demo1234'
    }));
});

test('validateLogin checks the email format and that a password was entered', () => {
    assertValid(validateLogin({ email: 'demo@immunecheck.app', password: 'demo1234' }));
    // Login does not re-apply password strength rules.
    assertValid(validateLogin({ email: 'demo@immunecheck.app', password: '123' }));

    assertInvalid(validateLogin({}), ['email', 'password']);
    assertInvalid(validateLogin({ email: 'not-an-email', password: 'demo1234' }), ['email']);
    assertInvalid(validateLogin({ email: 'demo@immunecheck.app', password: '' }), ['password']);
    assertInvalid(validateLogin({ email: 'demo@immunecheck.app' }), ['password']);
    assertInvalid(validateLogin({ email: 'demo@immunecheck.app', password: null }), ['password']);
    assert.equal(validateLogin({ email: 'demo@immunecheck.app', password: '' }).errors.password, 'Password is required.');
});

test('validateMemberInput checks name length and accepts preset or custom relationships', () => {
    assertValid(validateMemberInput({ name: 'Ada Lovelace', relationship: 'Partner' }));
    assertValid(validateMemberInput({ name: '  Grace Hopper  ', relationship: 'Friend' }));
    assertValid(validateMemberInput({ name: 'Ada', relationship: 'Caregiver' }));
    assertValid(validateMemberInput({ name: 'a'.repeat(60), relationship: 'Child' }));

    assertInvalid(validateMemberInput({}), ['name', 'relationship']);
    assertInvalid(validateMemberInput({ name: '', relationship: '' }), ['name', 'relationship']);
    assertInvalid(validateMemberInput({ name: '   ', relationship: '   ' }), ['name', 'relationship']);
    assertInvalid(validateMemberInput({ name: 'a'.repeat(61), relationship: 'Friend' }), ['name']);
    assertInvalid(validateMemberInput({ name: 'Ada', relationship: null }), ['relationship']);
    assertInvalid(validateMemberInput({ name: 'Ada' }), ['relationship']);
    assertInvalid(validateMemberInput({ name: null, relationship: 'Self' }), ['name']);
});

test('validateVaccinationInput accepts valid past and present dates', () => {
    assertValid(validateVaccinationInput({ vaccineId: 'tetanus', administeredOn: '2019-04-11' }, '2019-04-11'));
    assertValid(validateVaccinationInput({ vaccineId: 'mmr', administeredOn: '2004-01-01' }, '2019-04-11'));
    assertValid(validateVaccinationInput({ vaccineId: 'yellowFever', administeredOn: '2018-12-31' }, '2019-01-01'));
    assertValid(validateVaccinationInput({ vaccineId: 'polio', administeredOn: '2000-01-01' }));
    // An unreadable reference date falls back to the real current date.
    assertValid(validateVaccinationInput({ vaccineId: 'polio', administeredOn: '2000-01-01' }, 'not-a-date'));
});

test('validateVaccinationInput rejects unknown vaccines, bad dates and future dates', () => {
    assertInvalid(validateVaccinationInput({}, '2019-04-11'), ['vaccineId', 'administeredOn']);
    assertInvalid(validateVaccinationInput({ vaccineId: 'notAVaccine', administeredOn: '2019-01-01' }, '2019-04-11'), ['vaccineId']);
    assertInvalid(validateVaccinationInput({ vaccineId: '', administeredOn: '2019-01-01' }, '2019-04-11'), ['vaccineId']);
    assertInvalid(validateVaccinationInput({ vaccineId: 'tetanus', administeredOn: '2019-02-30' }, '2019-04-11'), ['administeredOn']);
    assertInvalid(validateVaccinationInput({ vaccineId: 'tetanus', administeredOn: '11/04/2019' }, '2019-04-11'), ['administeredOn']);
    assertInvalid(validateVaccinationInput({ vaccineId: 'tetanus', administeredOn: '' }, '2019-04-11'), ['administeredOn']);

    const tomorrow = validateVaccinationInput({ vaccineId: 'tetanus', administeredOn: '2019-04-12' }, '2019-04-11');
    assertInvalid(tomorrow, ['administeredOn']);
    assert.equal(tomorrow.errors.administeredOn, 'Date administered cannot be in the future.');

    const farFuture = validateVaccinationInput({ vaccineId: 'tetanus', administeredOn: '2999-01-01' }, '2019-04-11');
    assertInvalid(farFuture, ['administeredOn']);

    const both = validateVaccinationInput({ vaccineId: 'nope', administeredOn: '2019-04-12' }, '2019-04-11');
    assertInvalid(both, ['vaccineId', 'administeredOn']);
    assert.equal(validateVaccinationInput().valid, false);
});

test('validateImportData accepts well-formed state objects', () => {
    assertValid(validateImportData({ version: 1, users: [], session: null }));
    assertValid(validateImportData({
        version: 1,
        users: [{
            id: 'u1',
            name: 'Demo User',
            email: 'demo@immunecheck.app',
            homeCountry: 'Canada',
            settings: { expiryAlerts: true, outbreakAlerts: true },
            members: []
        }],
        session: { userId: 'u1' },
        activeMemberId: null
    }));
    assertValid(validateImportData({
        version: 1,
        users: [{ id: 'u1' }],
        session: null
    }));
});

test('validateImportData rejects malformed state objects with field errors', () => {
    assertInvalid(validateImportData(null), ['data']);
    assertInvalid(validateImportData(undefined), ['data']);
    assertInvalid(validateImportData([]), ['data']);
    assertInvalid(validateImportData('state'), ['data']);
    assertInvalid(validateImportData(42), ['data']);

    assertInvalid(validateImportData({}), ['version', 'users', 'session']);
    assertInvalid(validateImportData({ version: 2, users: [], session: null }), ['version']);
    assertInvalid(validateImportData({ version: '1', users: [], session: null }), ['version']);
    assertInvalid(validateImportData({ version: 1, users: {}, session: null }), ['users']);
    assertInvalid(validateImportData({ version: 1, users: 'none', session: null }), ['users']);
    assertInvalid(validateImportData({ version: 1, users: [null], session: null }), ['users']);
    assertInvalid(validateImportData({ version: 1, users: [{}], session: null }), ['users']);
    assertInvalid(validateImportData({ version: 1, users: [{ id: '' }], session: null }), ['users']);
    assertInvalid(validateImportData({ version: 1, users: [{ id: 7 }], session: null }), ['users']);
    assertInvalid(validateImportData({ version: 1, users: [{ id: 'u1', members: 'none' }], session: null }), ['users']);

    assertInvalid(validateImportData({ version: 1, users: [] }), ['session']);
    assertInvalid(validateImportData({ version: 1, users: [], session: 'u1' }), ['session']);
    assertInvalid(validateImportData({ version: 1, users: [], session: {} }), ['session']);
    assertInvalid(validateImportData({ version: 1, users: [], session: { userId: 5 } }), ['session']);

    const bad = validateImportData({ version: 3, users: 'nope', session: 'nope' });
    assert.equal(bad.valid, false);
    assert.equal(Object.keys(bad.errors).length, 3);
});
