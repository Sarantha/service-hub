/**
 * Sri Lankan vehicle registration number format, shared by every model and
 * validator that stores one.
 *
 * Accepted (dash required, stored upper-case):
 *   CBH-8133  — 3-letter prefix (current series)
 *   KC-4127   — 2-letter prefix (older series)
 *   61-5344   — 2-digit numeric prefix (older series)
 *   253-1234  — 3-digit numeric prefix (older series)
 *
 * Mixed letter/digit prefixes (e.g. "K1-1234") are rejected.
 */
const VEHICLE_REG_REGEX = /^(?:[A-Z]{2,3}|\d{2,3})-\d{4}$/;

const VEHICLE_REG_MESSAGE =
  'Vehicle Registration Number must be a 2–3 letter or 2–3 digit prefix, a dash and 4 digits. Examples: CBH-8133, KC-4127, 61-5344';

module.exports = { VEHICLE_REG_REGEX, VEHICLE_REG_MESSAGE };
