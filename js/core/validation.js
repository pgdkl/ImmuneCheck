/**
 * Form and data validators.
 * Every validator returns { valid: boolean, errors: { field: message } }.
 */

import { getVaccine } from '../data/vaccines.js';
import { isValidISODate, todayISO } from './dates.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildResult(errors) {
    return { valid: Object.keys(errors).length === 0, errors };
}

function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Validate an email address format. */
export function validateEmail(email) {
    const errors = {};
    const value = typeof email === 'string' ? email.trim() : '';
    if (!value) {
        errors.email = 'Email is required.';
    } else if (value.length > 254 || !EMAIL_PATTERN.test(value)) {
        errors.email = 'Enter a valid email address.';
    }
    return buildResult(errors);
}

/** Passwords need at least 8 characters, including one letter and one number. */
export function validatePassword(password) {
    const errors = {};
    const value = typeof password === 'string' ? password : '';
    if (!value) {
        errors.password = 'Password is required.';
    } else if (value.length < 8) {
        errors.password = 'Password must be at least 8 characters.';
    } else if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
        errors.password = 'Password must include at least one letter and one number.';
    }
    return buildResult(errors);
}

/** Validate the sign-up form, including the repeated password. */
export function validateSignup({ name, email, password, confirmPassword } = {}) {
    const errors = {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) {
        errors.name = 'Name is required.';
    } else if (cleanName.length > 60) {
        errors.name = 'Name must be 60 characters or fewer.';
    }
    Object.assign(errors, validateEmail(email).errors);
    Object.assign(errors, validatePassword(password).errors);
    if (typeof confirmPassword !== 'string' || confirmPassword.length === 0) {
        errors.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match.';
    }
    return buildResult(errors);
}

/** Validate the sign-in form; password strength is not re-checked on login. */
export function validateLogin({ email, password } = {}) {
    const errors = {};
    Object.assign(errors, validateEmail(email).errors);
    if (typeof password !== 'string' || password.length === 0) {
        errors.password = 'Password is required.';
    }
    return buildResult(errors);
}

/** Validate a new family member: name is required (<= 60 chars), relationship is any non-empty string. */
export function validateMemberInput({ name, relationship } = {}) {
    const errors = {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) {
        errors.name = 'Name is required.';
    } else if (cleanName.length > 60) {
        errors.name = 'Name must be 60 characters or fewer.';
    }
    const cleanRelationship = typeof relationship === 'string' ? relationship.trim() : '';
    if (!cleanRelationship) {
        errors.relationship = 'Relationship is required.';
    }
    return buildResult(errors);
}

/** Validate a vaccination record: known vaccine, real date, and not in the future. */
export function validateVaccinationInput({ vaccineId, administeredOn } = {}, nowISO = todayISO()) {
    const errors = {};
    if (!getVaccine(vaccineId)) {
        errors.vaccineId = 'Select a valid vaccine.';
    }
    if (!isValidISODate(administeredOn)) {
        errors.administeredOn = 'Enter a valid date in YYYY-MM-DD format.';
    } else {
        const reference = isValidISODate(nowISO) ? nowISO : todayISO();
        if (administeredOn > reference) {
            errors.administeredOn = 'Date administered cannot be in the future.';
        }
    }
    return buildResult(errors);
}

/** Structure check for state JSON produced by exportData or the backup feature. */
export function validateImportData(data) {
    const errors = {};
    if (!isPlainObject(data)) {
        errors.data = 'Import data must be a JSON object.';
        return buildResult(errors);
    }
    if (data.version !== 1) {
        errors.version = 'Import data must use state version 1.';
    }
    if (!Array.isArray(data.users)) {
        errors.users = 'Import data must include a users list.';
    } else if (data.users.some((user) => !isPlainObject(user) || typeof user.id !== 'string' || user.id.trim() === '')) {
        errors.users = 'Every user in the import must have an id.';
    } else if (data.users.some((user) => user.members !== undefined && !Array.isArray(user.members))) {
        errors.users = 'Every user must have a members list.';
    }
    if (!Object.prototype.hasOwnProperty.call(data, 'session')) {
        errors.session = 'Import data must include a session field.';
    } else if (data.session !== null && (!isPlainObject(data.session) || typeof data.session.userId !== 'string')) {
        errors.session = 'Session must be null or contain a user id.';
    }
    return buildResult(errors);
}
