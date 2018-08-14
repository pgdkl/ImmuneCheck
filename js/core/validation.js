/**
 * Form and data validators.
 * Every validator returns { valid: boolean, errors: { field: message } }.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildResult(errors) {
    return { valid: Object.keys(errors).length === 0, errors };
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
