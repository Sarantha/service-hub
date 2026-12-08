/**
 * inputFormatters.js
 * ServiceHub — Shared Input Masking & Normalization Utilities
 *
 * Pure formatter functions to enforce consistent data formats across all
 * form inputs before values reach the API layer.
 *
 * Usage:
 *   import { formatPhone, formatRegNo } from '../utils/inputFormatters'
 *
 *   onChange={(e) => setPhone(formatPhone(e.target.value))}
 *   onChange={(e) => setRegNo(formatRegNo(e.target.value))}
 */

/**
 * Phone Number Formatter
 * Target format: `0771234567` (exactly 10 numeric digits, starting with 0)
 *
 * Rules:
 * - Strips all non-numeric characters immediately
 * - Caps input length at 10 digits
 *
 * @param {string} raw - Raw string from input event
 * @returns {string} Formatted phone string (max 10 digits)
 *
 * @example
 * formatPhone('077-491 81a2')  // → '077491812'
 * formatPhone('0771234567890') // → '0771234567'
 */
export const formatPhone = (raw = '') => {
  const digitsOnly = raw.replace(/\D/g, '')
  return digitsOnly.slice(0, 10)
}

/**
 * Vehicle Registration Number Formatter
 * Target formats (must match server/utils/vehicleReg.js):
 *   `CBH-8133` / `KC-4127`  — 2–3 letter prefix + dash + 4 digits
 *   `61-5344`  / `253-1234` — 2–3 digit prefix + dash + 4 digits
 *
 * Rules:
 * 1. Auto-capitalizes and strips anything but letters, digits and one dash
 * 2. A letter prefix ends at the first digit, so a dash is injected there
 *    (`kc4127` → `KC-4127`)
 * 3. A numeric prefix is ambiguous without a dash (`615344` could be 61 or
 *    615), so the user types the dash themselves
 * 4. Prefix max 3 chars, number max 4 digits
 *
 * @example
 * formatRegNo('cbs8154')   // → 'CBS-8154'
 * formatRegNo('kc4127')    // → 'KC-4127'
 * formatRegNo('61-5344')   // → '61-5344'
 * formatRegNo('CBS--8154') // → 'CBS-8154'
 */
export const formatRegNo = (raw = '') => {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '')
  const dash = clean.indexOf('-')
  const head = (dash >= 0 ? clean.slice(0, dash) : clean).replace(/-/g, '')
  const tail = dash >= 0 ? clean.slice(dash + 1) : ''

  if (/^[A-Z]/.test(head)) {
    const prefix = head.match(/^[A-Z]{1,3}/)[0]
    const digits = (head.slice(prefix.length) + tail).replace(/\D/g, '').slice(0, 4)
    return digits || dash >= 0 ? `${prefix}-${digits}` : prefix
  }

  if (dash < 0) return head.replace(/\D/g, '').slice(0, 7)
  const prefix = head.replace(/\D/g, '').slice(0, 3)
  return `${prefix}-${tail.replace(/\D/g, '').slice(0, 4)}`
}
