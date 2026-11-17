/**
 * src/validation.js
 * ---------------------------------------------------------------
 * Tiny helpers for basic server-side input validation.
 * Every form is validated on the server (never trust the browser),
 * and the errors are shown back to the user on the same form.
 */

/** Trim a form value and return '' for missing values. */
export function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Very simple email format check. */
export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** Check a 'YYYY-MM-DD' date string (what <input type="date"> sends). */
export function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value + 'T00:00:00').getTime());
}

/** Convert a form value to a number (NaN when it is not a valid number). */
export function toNumber(value) {
  const text = clean(value).replace(/,/g, ''); // allow "1,500,000"
  return text === '' ? NaN : Number(text);
}

/** Convert a form value to a whole number (NaN when invalid). */
export function toInt(value) {
  const n = toNumber(value);
  return Number.isInteger(n) ? n : NaN;
}

/** Is the value one of the allowed options? (used for dropdown values) */
export function oneOf(value, options) {
  return options.includes(value);
}

/**
 * A validation error that belongs to one form field, e.g. fieldError('email', 'A valid email address is required.').
 * The form shows every message in a summary at the top AND under the field itself.
 * toString() returns the message, so it can still be used like a plain string.
 */
export function fieldError(field, message) {
  return { field, message, toString: () => message };
}

/** Send a standard "404 Not Found" page (also used when a user does not own a record). */
export function notFound(res) {
  return res.status(404).render('error', {
    title: 'Not found',
    status: 404,
    message: 'The page or record you are looking for does not exist.',
  });
}

/* Allowed values for dropdowns (must match the CHECK constraints in db.js). */
export const ROLES = ['admin', 'landlord', 'tenant'];
export const PROPERTY_TYPES = ['apartment', 'house', 'duplex', 'hostel', 'commercial'];
export const UNIT_STATUSES = ['vacant', 'occupied', 'maintenance'];
export const RENT_FREQUENCIES = ['monthly', 'yearly'];
export const PAYMENT_METHODS = ['cash', 'transfer', 'pos', 'cheque'];
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const MAINTENANCE_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
export const INVOICE_STATUSES = ['unpaid', 'partial', 'paid', 'overdue'];
